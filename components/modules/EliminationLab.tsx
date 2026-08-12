"use client";

import { useEffect, useMemo, useState } from "react";
import { Braces, StepForward } from "lucide-react";
import { CoordinatePlane } from "@/components/visualizations/CoordinatePlane";
import { LessonFrame } from "@/components/lesson/LessonFrame";
import { PracticeCheck } from "@/components/lesson/PracticeCheck";
import { StoryboardCaption } from "@/components/lesson/StoryboardCaption";
import { TimelineControls } from "@/components/lesson/TimelineControls";
import { useTimelinePlayback } from "@/components/lesson/useTimelinePlayback";
import { ApproximationDetails } from "@/components/math-input/ApproximationDetails";
import { MatrixEditor } from "@/components/matrices/MatrixEditor";
import { MatrixDisplay } from "@/components/matrices/MatrixDisplay";
import { MathText } from "@/components/math/MathText";
import {
  buildStoryboardTimeline,
  sampleStoryboardFrame,
} from "@/lib/animation";
import {
  multiplyMatrixVector,
  numericToNumber,
  numericToString,
  solveLinearSystem,
  type ArithmeticMode,
  type LinearSystemSolution,
  type MathMatrix,
  type MathVector,
  type Numeric,
  type PivotPosition,
} from "@/lib/math";
import {
  ELIMINATION_PRESETS,
  ELIMINATION_QUICK_CHECKS,
  ELIMINATION_STORYBOARDS,
  type EliminationPreset,
} from "@/lib/content";
import { decodeExample, encodeExample } from "@/lib/share/examples";
import {
  aggregateApproximationDetails,
  locateMatrixResults,
  type AggregatedApproximationDetails,
} from "@/lib/ui/approximation-details";
import { parseMatrixInput } from "@/lib/ui/math-input";

function augmentedValues(preset: EliminationPreset): string[][] {
  return preset.coefficientMatrix.map((row, rowIndex) => [
    ...row,
    preset.rightHandSide[rowIndex] ?? "0",
  ]);
}

const defaultPreset = ELIMINATION_PRESETS[0];
const defaultStoryboard = ELIMINATION_STORYBOARDS[0];

function sharedEliminationValuesFromLocation(): string[][] | null {
  if (typeof window === "undefined") return null;
  const encoded = new URLSearchParams(window.location.search).get("example");
  if (!encoded) return null;
  const decoded = decodeExample<unknown>(encoded, "elimination");
  if (!decoded || typeof decoded !== "object" || !("values" in decoded)) {
    return null;
  }
  const values = (decoded as { values?: unknown }).values;
  if (
    !Array.isArray(values) ||
    values.length < 1 ||
    values.length > 6 ||
    !Array.isArray(values[0]) ||
    values[0].length < 2 ||
    values[0].length > 7
  ) {
    return null;
  }
  const width = values[0].length;
  return values.every(
    (row) =>
      Array.isArray(row) &&
      row.length === width &&
      row.every((entry) => typeof entry === "string" && entry.length <= 96),
  )
    ? (values as string[][])
    : null;
}

function splitAugmented(values: string[][]): {
  coefficients: MathMatrix | null;
  right: MathVector | null;
  mode: string;
  message: string;
  approximationDetails: AggregatedApproximationDetails;
} {
  const parsed = parseMatrixInput(values);
  const approximationDetails = aggregateApproximationDetails(
    locateMatrixResults(parsed.entries, "Augmented matrix"),
  );
  if (!parsed.matrix) {
    return {
      coefficients: null,
      right: null,
      mode: parsed.mode,
      message: parsed.message,
      approximationDetails,
    };
  }
  return {
    coefficients: parsed.matrix.map((row) => row.slice(0, -1)),
    right: parsed.matrix.map((row) => row.at(-1)!),
    mode: parsed.mode,
    message: parsed.message,
    approximationDetails,
  };
}

function solutionText(solution: LinearSystemSolution | null) {
  if (!solution) return "Fix the highlighted input before reducing.";
  if (solution.classification === "inconsistent")
    return "No solution: a contradictory row says 0 equals a nonzero number.";
  if (solution.classification === "unique")
    return `Unique solution: x = (${solution.particularSolution?.map(numericToString).join(", ")}).`;
  const directions = solution.directionVectors
    .map((vector) => `(${vector.map(numericToString).join(", ")})`)
    .join(", ");
  return `Infinitely many solutions: one particular solution plus ${solution.directionVectors.length} free direction${solution.directionVectors.length === 1 ? "" : "s"} ${directions}.`;
}

function vectorText(vector: readonly Numeric[]): string {
  return `(${vector.map(numericToString).join(", ")})`;
}

function matrixLatex(matrix: MathMatrix): string {
  return `\\begin{bmatrix}${matrix.map((row) => row.map(numericToString).join("&")).join("\\\\")}\\end{bmatrix}`;
}

function augmentedLatex(coefficients: MathMatrix, right: MathVector): string {
  const columns = coefficients[0]?.length ?? 0;
  const rows = coefficients
    .map(
      (row, index) =>
        `${row.map(numericToString).join("&")}&${numericToString(right[index])}`,
    )
    .join("\\\\");
  return `\\left[\\begin{array}{${"c".repeat(columns)}|c}${rows}\\end{array}\\right]`;
}

function joinAugmented(
  coefficients: MathMatrix,
  right: MathVector,
): MathMatrix {
  return coefficients.map((row, index) => [...row, right[index]]);
}

function isZeroAtCurrentScale(
  value: Numeric,
  mode: ArithmeticMode,
  tolerance: number,
): boolean {
  return mode === "exact"
    ? numericToString(value) === "0"
    : Math.abs(numericToNumber(value)) <= tolerance;
}

function contradictionRowsForMatrix(
  matrix: MathMatrix,
  variableCount: number,
  mode: ArithmeticMode,
  tolerance: number,
): number[] {
  return matrix.flatMap((row, rowIndex) => {
    const zeroLeftSide = row
      .slice(0, variableCount)
      .every((value) => isZeroAtCurrentScale(value, mode, tolerance));
    const nonzeroRightSide = !isZeroAtCurrentScale(
      row[variableCount],
      mode,
      tolerance,
    );
    return zeroLeftSide && nonzeroRightSide ? [rowIndex] : [];
  });
}

function uniquePivots(pivots: readonly PivotPosition[]): PivotPosition[] {
  const seen = new Set<string>();
  return pivots.filter((pivot) => {
    const key = `${pivot.row}:${pivot.column}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function equationsLatex(augmented: MathMatrix, variableCount: number): string {
  const equations = augmented.map((row) => {
    const terms: string[] = [];
    row.slice(0, variableCount).forEach((value, column) => {
      const raw = numericToString(value);
      if (raw === "0") return;
      const negative = raw.startsWith("-");
      const magnitude = negative ? raw.slice(1) : raw;
      const coefficient = magnitude === "1" ? "" : `${magnitude}\\,`;
      const variable = `${coefficient}x_{${column + 1}}`;
      if (terms.length === 0) {
        terms.push(negative ? `-${variable}` : variable);
      } else {
        terms.push(`${negative ? "-" : "+"} ${variable}`);
      }
    });
    return `${terms.join(" ") || "0"} &= ${numericToString(row[variableCount])}`;
  });
  return `\\begin{aligned}${equations.join("\\\\")}\\end{aligned}`;
}

export function EliminationLab() {
  const [values, setValues] = useState(() => augmentedValues(defaultPreset));
  const [mode, setMode] = useState<"explain" | "explore">("explain");
  const [storyboardId, setStoryboardId] = useState<string>(
    defaultStoryboard.id,
  );
  const [shareStatus, setShareStatus] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const shared = sharedEliminationValuesFromLocation();
      if (!shared) return;
      setValues(shared);
      setShareStatus("Loaded the shared example.");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const parsed = useMemo(() => splitAugmented(values), [values]);
  const solution = useMemo(() => {
    if (!parsed.coefficients || !parsed.right) return null;
    try {
      return solveLinearSystem(parsed.coefficients, parsed.right);
    } catch {
      return null;
    }
  }, [parsed.coefficients, parsed.right]);
  const originalAugmented = useMemo(
    () =>
      parsed.coefficients && parsed.right
        ? joinAugmented(parsed.coefficients, parsed.right)
        : null,
    [parsed.coefficients, parsed.right],
  );
  const steps = solution?.reduction.steps ?? [];
  const duration = Math.max(1, steps.length);
  const timeline = useTimelinePlayback(duration);
  const stepIndex = steps.length
    ? Math.min(steps.length - 1, Math.max(-1, Math.floor(timeline.time) - 1))
    : -1;
  const activeStep = stepIndex >= 0 ? steps[stepIndex] : null;
  const currentNumericMatrix = originalAugmented
    ? (activeStep?.after ?? originalAugmented)
    : null;
  const currentMatrix = currentNumericMatrix ?? values;
  const atFinalStep = steps.length === 0 || stepIndex === steps.length - 1;
  const completedPivots = uniquePivots(
    steps.slice(0, stepIndex + 1).map((step) => step.pivot),
  );
  const currentPivots = atFinalStep
    ? (solution?.reduction.pivotPositions ?? [])
    : completedPivots;
  const checkpoints = [
    { id: "start", label: "Original system", time: 0 },
    ...steps.map((step, index) => ({
      id: `step-${index}`,
      label: step.operation.notation,
      time: index + 1,
    })),
  ];
  const variables = values[0].length - 1;
  const currentTolerance = solution
    ? activeStep
      ? Math.min(solution.reduction.tolerance, 1e-10)
      : solution.reduction.tolerance
    : 0;
  const currentContradictionRows =
    currentNumericMatrix && solution
      ? contradictionRowsForMatrix(
          currentNumericMatrix,
          variables,
          solution.mode,
          currentTolerance,
        )
      : [];
  const currentVariablePivots = currentPivots.filter(
    (pivot) => pivot.column < variables,
  );
  const activeLineData =
    variables === 2 && currentNumericMatrix
      ? currentNumericMatrix
          .map((row) => row.map(numericToString).join(","))
          .join(";")
      : "";
  const lines =
    variables === 2 && currentNumericMatrix && solution
      ? currentNumericMatrix.flatMap((row, index) => {
          const a = numericToNumber(row[0]);
          const b = numericToNumber(row[1]);
          const c = numericToNumber(row[2]);
          if (![a, b, c].every(Number.isFinite)) return [];
          if (
            isZeroAtCurrentScale(row[0], solution.mode, currentTolerance) &&
            isZeroAtCurrentScale(row[1], solution.mode, currentTolerance)
          ) {
            return [];
          }
          const coefficientScale = Math.max(Math.abs(a), Math.abs(b));
          return [
            {
              a: a / coefficientScale,
              b: b / coefficientScale,
              c: c / coefficientScale,
              label: `active row ${index + 1}`,
              role:
                index === 0 ? ("original" as const) : ("secondary" as const),
            },
          ];
        })
      : [];
  const directionChecks = useMemo(
    () =>
      solution && parsed.coefficients
        ? solution.directionVectors.map((direction) =>
            multiplyMatrixVector(parsed.coefficients!, direction),
          )
        : [],
    [parsed.coefficients, solution],
  );

  const activeStoryboard =
    ELIMINATION_STORYBOARDS.find(({ id }) => id === storyboardId) ??
    defaultStoryboard;
  const builtStoryboardTimeline = useMemo(
    () => buildStoryboardTimeline(activeStoryboard),
    [activeStoryboard],
  );
  const classificationCheckpointIndex =
    activeStoryboard.id === "elimination-three-solution-types" && solution
      ? solution.classification === "unique"
        ? 0
        : solution.classification === "inconsistent"
          ? 1
          : 2
      : null;
  const storyboardTimeMs =
    classificationCheckpointIndex === null
      ? (timeline.time / duration) * builtStoryboardTimeline.timeline.durationMs
      : builtStoryboardTimeline.checkpointTimesMs[
          classificationCheckpointIndex
        ];
  const storyboardSample = sampleStoryboardFrame(
    activeStoryboard,
    storyboardTimeMs,
    timeline.reducedMotion,
  );
  const storyboardCheckpointIndex = storyboardSample.checkpointIndex;
  const storyboardCheckpoint = storyboardSample.checkpoint;
  const equationStoryboardExpressions =
    parsed.coefficients && parsed.right && originalAugmented
      ? [
          equationsLatex(originalAugmented, variables),
          equationsLatex(originalAugmented, variables),
          `A=${matrixLatex(parsed.coefficients)}`,
          `b=${matrixLatex(parsed.right.map((value) => [value]))}`,
          `[A\\mid b]=${augmentedLatex(parsed.coefficients, parsed.right)}`,
        ]
      : [];
  const checkpointEquation =
    activeStoryboard.id === "elimination-equations-become-a-matrix"
      ? equationStoryboardExpressions[storyboardCheckpointIndex]
      : storyboardCheckpoint.equation;
  const activeEquations = currentNumericMatrix
    ? equationsLatex(currentNumericMatrix, variables)
    : null;

  const applyPreset = (preset: EliminationPreset) => {
    setValues(augmentedValues(preset));
    setShareStatus("");
    timeline.setTime(0);
    timeline.setPlaying(false);
  };
  const updateValues = (nextValues: string[][]) => {
    setValues(nextValues);
    setShareStatus("");
    timeline.setTime(0);
    timeline.setPlaying(false);
  };
  const selectStoryboard = (nextStoryboardId: string) => {
    setStoryboardId(nextStoryboardId);
    const presetId =
      nextStoryboardId === "elimination-row-swap"
        ? "required-row-swap"
        : nextStoryboardId === "elimination-reaching-rref"
          ? "free-variables"
          : "unique-solution";
    const preset = ELIMINATION_PRESETS.find(({ id }) => id === presetId);
    if (preset) applyPreset(preset);
  };
  const seekStoryboardCheckpoint = (index: number) => {
    if (activeStoryboard.id === "elimination-three-solution-types") {
      const presetId = ["unique-solution", "no-solution", "infinite-solutions"][
        index
      ];
      const preset = ELIMINATION_PRESETS.find(({ id }) => id === presetId);
      if (preset) applyPreset(preset);
      return;
    }
    const storyboardDuration = builtStoryboardTimeline.timeline.durationMs;
    timeline.setTime(
      storyboardDuration === 0
        ? 0
        : (builtStoryboardTimeline.checkpointTimesMs[index] /
            storyboardDuration) *
            duration,
    );
    timeline.setPlaying(false);
  };
  const reset = () => {
    applyPreset(defaultPreset);
    setStoryboardId(defaultStoryboard.id);
    setMode("explain");
    setShareStatus("");
  };
  const share = async () => {
    const url = new URL(window.location.href);
    try {
      url.searchParams.set("example", encodeExample("elimination", { values }));
    } catch {
      setShareStatus(
        "This system is too large for a share link. Shorten its entries or use a smaller matrix.",
      );
      return;
    }
    try {
      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(url.toString());
      setShareStatus("Share link copied to the clipboard.");
    } catch {
      setShareStatus(`Copy unavailable. Copy this link: ${url.toString()}`);
    }
  };
  const resize = (rows: number, columns: number) => {
    setValues((current) => {
      const oldVariableCount = Math.max(0, (current[0]?.length ?? 1) - 1);
      return Array.from({ length: rows }, (_, rowIndex) => {
        const oldRow = current[rowIndex];
        const rightHandSide = oldRow?.[oldVariableCount] ?? "0";
        const coefficients = Array.from(
          { length: columns },
          (_, columnIndex) =>
            (columnIndex < oldVariableCount
              ? oldRow?.[columnIndex]
              : undefined) ?? "0",
        );
        return [...coefficients, rightHandSide];
      });
    });
    timeline.setTime(0);
    timeline.setPlaying(false);
  };
  const caption = activeStep
    ? `${activeStep.operation.notation}. This one elementary operation preserves the solution set. ${storyboardCheckpoint.caption}`
    : storyboardCheckpoint.caption;
  const pivotSummary = currentVariablePivots.length
    ? currentVariablePivots.map((pivot) => `x${pivot.column + 1}`).join(", ")
    : "none";
  const freeSummary = atFinalStep
    ? solution?.freeVariables.map((column) => `x${column + 1}`).join(", ") ||
      "none"
    : "pending until RREF";
  const contradictionSummary = currentContradictionRows.length
    ? currentContradictionRows.map((row) => `row ${row + 1}`).join(", ")
    : "none";

  return (
    <LessonFrame
      eyebrow="Module 03 · Systems"
      title="Gaussian elimination stepper"
      concept="Row operations change the description of a system without changing which vectors solve it."
      mode={mode}
      onModeChange={setMode}
      onReset={reset}
      onShare={share}
      controls={
        <>
          <section className="control-section">
            <h2>System size</h2>
            <div className="control-row">
              <label className="control-field">
                Equations
                <select
                  value={values.length}
                  onChange={(event) =>
                    resize(Number(event.target.value), variables)
                  }
                >
                  {[1, 2, 3, 4, 5, 6].map((size) => (
                    <option key={size}>{size}</option>
                  ))}
                </select>
              </label>
              <label className="control-field">
                Variables
                <select
                  value={variables}
                  onChange={(event) =>
                    resize(values.length, Number(event.target.value))
                  }
                >
                  {[1, 2, 3, 4, 5, 6].map((size) => (
                    <option key={size}>{size}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>
          <section className="control-section">
            <h2>Augmented matrix [A | b]</h2>
            <MatrixEditor
              values={values}
              onChange={updateValues}
              label="Augmented matrix"
              augmentedColumn={variables}
              invalid={parsed.mode === "invalid"}
            />
            <span
              role={parsed.mode === "invalid" ? "alert" : "status"}
              className={`input-status input-status--${
                parsed.mode === "invalid"
                  ? "error"
                  : parsed.mode === "approximate"
                    ? "approx"
                    : "exact"
              }`}
            >
              {parsed.mode === "exact"
                ? "Exact"
                : parsed.mode === "approximate"
                  ? "Approximate"
                  : "Invalid"}{" "}
              · {parsed.message}
            </span>
            {parsed.mode === "approximate" ? (
              <ApproximationDetails details={parsed.approximationDetails} />
            ) : null}
          </section>
          <section className="control-section">
            <h2>Explain scene</h2>
            <label className="control-field">
              Storyboard
              <select
                value={storyboardId}
                onChange={(event) => selectStoryboard(event.target.value)}
              >
                {ELIMINATION_STORYBOARDS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <div
              className="checkpoint-list"
              aria-label="Storyboard checkpoints"
            >
              {activeStoryboard.checkpoints.map((checkpoint, index) => (
                <button
                  key={checkpoint.id}
                  type="button"
                  className={
                    index === storyboardCheckpointIndex ? "active" : ""
                  }
                  onClick={() => seekStoryboardCheckpoint(index)}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {checkpoint.label}
                </button>
              ))}
            </div>
          </section>
          <section className="control-section">
            <h2>Presets</h2>
            <div className="preset-grid">
              {ELIMINATION_PRESETS.map((preset) => (
                <button
                  type="button"
                  key={preset.id}
                  onClick={() => applyPreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>
          {shareStatus ? (
            <p className="input-status" role="status">
              {shareStatus}
            </p>
          ) : null}
        </>
      }
      visualization={
        <div className="elimination-visual">
          <div
            className="matrix-stage"
            data-transition="endpoint"
            data-visual-cue={storyboardSample.visualCue}
            data-target-visual-cue={storyboardSample.targetVisualCue}
            data-transition-progress={storyboardSample.transitionProgress.toFixed(
              3,
            )}
          >
            <span className="eyebrow">
              <StepForward size={14} aria-hidden="true" />{" "}
              {activeStep
                ? `Step ${activeStep.index + 1} · ${activeStep.phase}`
                : "Original augmented matrix"}
            </span>
            <MatrixDisplay
              matrix={currentMatrix}
              label="Active atomic row-operation matrix"
              pivots={currentPivots}
              augmentedColumn={variables}
              activeRow={activeStep?.pivot.row}
              activeColumn={activeStep?.pivot.column}
              contradictionRows={currentContradictionRows}
            />
            {activeEquations ? (
              <MathText
                block
                expression={activeEquations}
                label="Active row-equivalent equations"
              />
            ) : null}
            <p data-testid="active-overlay-summary">
              Confirmed variable pivots: {pivotSummary}. Free variables:{" "}
              {freeSummary}. Current contradictions: {contradictionSummary}.
            </p>
            {checkpointEquation ? (
              <MathText
                block
                expression={checkpointEquation}
                label="Storyboard equation"
              />
            ) : null}
            <p>{caption}</p>
            <p>
              Matrices commit at operation endpoints, so a row scale never
              passes through an invalid zero-scaled equation.
            </p>
          </div>
          {variables === 2 && currentNumericMatrix ? (
            <div
              className="system-geometry"
              data-testid="active-line-geometry"
              data-active-lines={activeLineData}
              aria-label={`Line geometry from active matrix: ${activeLineData}`}
            >
              <CoordinatePlane
                vectors={[]}
                lines={lines}
                showComponents={false}
              />
            </div>
          ) : (
            <div className="dimension-note">
              <Braces aria-hidden="true" />
              <strong>{variables} variables</strong>
              <span>
                {currentNumericMatrix
                  ? "Use the exact matrix and equation views for systems outside two variables."
                  : "Fix the invalid entry to restore the synchronized views."}
              </span>
            </div>
          )}
        </div>
      }
      timeline={
        mode === "explain" ? (
          <>
            <StoryboardCaption sample={storyboardSample} />
            <TimelineControls
              value={timeline.time}
              duration={duration}
              checkpoints={checkpoints}
              playing={timeline.playing}
              speed={timeline.speed}
              reducedMotion={timeline.reducedMotion}
              onValueChange={timeline.setTime}
              onPlayingChange={timeline.setPlaying}
              onSpeedChange={timeline.setSpeed}
              onReducedMotionChange={timeline.setReducedMotion}
            />
          </>
        ) : undefined
      }
      algebra={
        <>
          <h2>
            {solution
              ? solution.classification === "inconsistent"
                ? "No solution"
                : solution.classification === "unique"
                  ? "One solution"
                  : "A family of solutions"
              : "Input needs attention"}
          </h2>
          <p>{solutionText(solution)}</p>
          {solution &&
          parsed.coefficients &&
          parsed.right &&
          originalAugmented ? (
            <>
              <h3>Original equations</h3>
              <MathText
                block
                expression={equationsLatex(originalAugmented, variables)}
                label="Original equations"
              />
              <h3>Original A, b, and [A | b]</h3>
              <MatrixDisplay
                matrix={parsed.coefficients}
                label="Original coefficient matrix A"
              />
              <MatrixDisplay
                matrix={parsed.right.map((value) => [value])}
                label="Original right-hand-side vector b"
              />
              <MatrixDisplay
                matrix={originalAugmented}
                label="Original augmented matrix [A | b]"
                augmentedColumn={variables}
              />
              <h3>Row echelon form (REF)</h3>
              <MatrixDisplay
                matrix={solution.reduction.ref}
                label="Row echelon form (REF)"
                pivots={solution.reduction.pivotPositions}
                augmentedColumn={variables}
                contradictionRows={contradictionRowsForMatrix(
                  solution.reduction.ref,
                  variables,
                  solution.mode,
                  Math.min(solution.reduction.tolerance, 1e-10),
                )}
              />
              <h3>Reduced row echelon form (RREF)</h3>
              <MatrixDisplay
                matrix={solution.rref}
                label="Reduced row echelon form (RREF)"
                pivots={solution.reduction.pivotPositions}
                augmentedColumn={variables}
                contradictionRows={solution.contradictionRows}
              />
              <p>
                rank(A) = {solution.coefficientRank}; rank([A|b]) ={" "}
                {solution.augmentedRank}. Pivot variables:{" "}
                {solution.pivotVariables
                  .map((item) => `x${item + 1}`)
                  .join(", ") || "none"}
                . Free variables:{" "}
                {solution.freeVariables
                  .map((item) => `x${item + 1}`)
                  .join(", ") || "none"}
                .
              </p>
              {solution.classification === "infinite" &&
              solution.particularSolution ? (
                <p>
                  <strong>Parametric form:</strong> x ={" "}
                  {vectorText(solution.particularSolution)}
                  {solution.directionVectors
                    .map(
                      (direction, index) =>
                        ` + t${index + 1}${vectorText(direction)}`,
                    )
                    .join("")}
                  .
                </p>
              ) : null}
              {solution.residual ? (
                <p>
                  <strong>Verification:</strong> Axₚ − b ={" "}
                  {vectorText(solution.residual)}
                  {directionChecks
                    .map(
                      (check, index) =>
                        `; Av${index + 1} = ${vectorText(check)}`,
                    )
                    .join("")}
                  .
                </p>
              ) : null}
              {solution.toleranceSensitive ? (
                <p className="input-status input-status--approx">
                  This classification is close to the numerical pivot tolerance;
                  small input changes may change it.
                </p>
              ) : null}
            </>
          ) : null}
        </>
      }
      notice={
        <>
          <h3>Each line is one operation</h3>
          <p>
            No step hides a swap, scale, or replacement. The equations, matrix,
            and 2D line geometry all read the same committed endpoint.
          </p>
        </>
      }
      mistake={
        <>
          <h3>Row operations do not change the solution set.</h3>
          <p>
            They change equations into equivalent equations. Multiplying a row
            by zero would destroy information, so the engine rejects it.
          </p>
        </>
      }
      workedExample={
        <>
          <h3>Read a contradiction</h3>
          <MathText
            block
            expression={String.raw`\begin{bmatrix}0&0&|&1\end{bmatrix}\Longleftrightarrow 0=1`}
          />
          <p>
            That row proves the original equations cannot all be true at once.
          </p>
        </>
      }
      quickCheck={
        <PracticeCheck
          questions={ELIMINATION_QUICK_CHECKS}
          selectionSalt="lavl:elimination:v1"
          seed={4}
        />
      }
      description={`${solutionText(solution)} ${
        activeStep
          ? `The committed operation is ${activeStep.operation.notation}.`
          : "The original augmented matrix is shown."
      } Confirmed variable pivots: ${pivotSummary}. Free variables: ${freeSummary}. Current contradictions: ${contradictionSummary}.${
        variables === 2 && currentNumericMatrix
          ? " The line view is derived from this active row-equivalent matrix."
          : ""
      }`}
    />
  );
}
