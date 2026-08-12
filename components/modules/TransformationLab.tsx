"use client";

import { useEffect, useMemo, useState } from "react";

import { LessonFrame } from "@/components/lesson/LessonFrame";
import { PracticeCheck } from "@/components/lesson/PracticeCheck";
import { StoryboardCaption } from "@/components/lesson/StoryboardCaption";
import { TimelineControls } from "@/components/lesson/TimelineControls";
import { useTimelinePlayback } from "@/components/lesson/useTimelinePlayback";
import { MathText } from "@/components/math/MathText";
import { ApproximationDetails } from "@/components/math-input/ApproximationDetails";
import { MatrixEditor } from "@/components/matrices/MatrixEditor";
import {
  CoordinatePlane,
  type Vector2D,
} from "@/components/visualizations/CoordinatePlane";
import { LazyVectorScene3D } from "@/components/visualizations/LazyVectorScene3D";
import {
  buildStoryboardTimeline,
  clamp,
  sampleStoryboardFrame,
} from "@/lib/animation";
import { MODULE_BY_ID } from "@/lib/content/modules";
import { TRANSFORMATION_PRESETS } from "@/lib/content/presets";
import { TRANSFORMATION_QUICK_CHECKS } from "@/lib/content/quick-checks";
import { TRANSFORMATION_STORYBOARDS } from "@/lib/content/storyboards";
import type {
  SpatialDimension,
  TransformationPreset,
} from "@/lib/content/types";
import {
  determinant,
  inverseMatrix,
  matrixColumn,
  multiplyMatrixVector,
  numericToNumber,
  numericToString,
  rowEchelonForm,
  type Numeric,
} from "@/lib/math";
import { parseScalar } from "@/lib/parsing";
import { decodeExample, encodeExample } from "@/lib/share/examples";
import {
  aggregateApproximationDetails,
  type AggregatedApproximationDetails,
  type LocatedScalarResult,
} from "@/lib/ui/approximation-details";
import { buildTransformationSceneState } from "@/lib/visual/transformation-scene";

type LearningMode = "explain" | "explore";

interface TransformationExample {
  readonly dimension: SpatialDimension;
  readonly matrix: readonly (readonly string[])[];
  readonly vector: readonly string[];
}

interface ParsedValues {
  readonly values: readonly Numeric[];
  readonly exact: boolean;
  readonly entries: readonly LocatedScalarResult[];
}

interface TransformationCalculation {
  readonly ok: true;
  readonly exact: boolean;
  readonly matrix: readonly (readonly Numeric[])[];
  readonly matrixNumbers: readonly (readonly number[])[];
  readonly vector: readonly Numeric[];
  readonly vectorNumbers: readonly number[];
  readonly output: readonly Numeric[];
  readonly outputNumbers: readonly number[];
  readonly columns: readonly (readonly Numeric[])[];
  readonly columnNumbers: readonly (readonly number[])[];
  readonly determinant: Numeric;
  readonly determinantNumber: number;
  readonly rank: number;
  readonly nullity: number;
  readonly singular: boolean;
  readonly inverse: readonly (readonly Numeric[])[] | null;
  readonly inverseUnavailableReason: string | null;
  readonly toleranceSensitive: boolean;
  readonly tolerance: number;
  readonly approximationDetails: AggregatedApproximationDetails;
}

interface InvalidTransformationCalculation {
  readonly ok: false;
  readonly error: string;
}

/** Keep 3D collapse cues on the same rank policy as the algebra panel. */
export function isTransformationMatrixSingular(
  matrix: readonly (readonly number[])[],
): boolean {
  return rowEchelonForm(matrix).rank < matrix.length;
}

const moduleCopy = MODULE_BY_ID.transformations;
const areaStoryboard = TRANSFORMATION_STORYBOARDS.find(
  ({ id }) => id === "transform-determinant-as-area",
)!;
const columnsStoryboard = TRANSFORMATION_STORYBOARDS.find(
  ({ id }) => id === "transform-columns-tell-the-story",
)!;
const gridStoryboard = TRANSFORMATION_STORYBOARDS.find(
  ({ id }) => id === "transform-transforming-the-grid",
)!;
const inverseStoryboard = TRANSFORMATION_STORYBOARDS.find(
  ({ id }) => id === "transform-inverse-transformation",
)!;
const volumeStoryboard = TRANSFORMATION_STORYBOARDS.find(
  ({ id }) => id === "transform-determinant-as-volume",
)!;
const defaultPreset = TRANSFORMATION_PRESETS.find(
  ({ id }) => id === "horizontal-shear",
)!;

function exampleFromPreset(
  preset: TransformationPreset,
): TransformationExample {
  const matrix: string[][] = Array.from({ length: 3 }, (_, row) =>
    Array.from({ length: 3 }, (_, column) => (row === column ? "1" : "0")),
  );
  preset.matrix.forEach((row, rowIndex) => {
    row.forEach((entry, columnIndex) => {
      matrix[rowIndex][columnIndex] = entry;
    });
  });
  return {
    dimension: preset.dimension,
    matrix,
    vector: ["2", "1", "1"],
  };
}

function isTransformationExample(
  value: unknown,
): value is TransformationExample {
  if (value === null || typeof value !== "object") return false;
  const candidate = value as Partial<TransformationExample>;
  return (
    (candidate.dimension === 2 || candidate.dimension === 3) &&
    Array.isArray(candidate.matrix) &&
    candidate.matrix.length === 3 &&
    candidate.matrix.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 3 &&
        row.every((entry: unknown) => typeof entry === "string"),
    ) &&
    Array.isArray(candidate.vector) &&
    candidate.vector.length === 3 &&
    candidate.vector.every((entry) => typeof entry === "string")
  );
}

function parseValues(
  values: readonly string[],
  label: string,
  locationForIndex: (index: number) => string,
): ParsedValues {
  const parsed: Numeric[] = [];
  const entries: LocatedScalarResult[] = [];
  let exact = true;
  for (let index = 0; index < values.length; index += 1) {
    const result = parseScalar(values[index]);
    if (result.kind === "invalid") {
      throw new Error(`${label} ${index + 1}: ${result.message}`);
    }
    parsed.push(result.value);
    entries.push({ location: locationForIndex(index), result });
    exact &&= result.kind === "exact";
  }
  return { values: parsed, exact, entries };
}

function calculateTransformation(
  example: TransformationExample,
): TransformationCalculation | InvalidTransformationCalculation {
  try {
    let exact = true;
    const approximationEntries: LocatedScalarResult[] = [];
    const matrix = example.matrix
      .slice(0, example.dimension)
      .map((row, rowIndex) => {
        const parsed = parseValues(
          row.slice(0, example.dimension),
          `Matrix row ${rowIndex + 1}, entry`,
          (columnIndex) =>
            `Matrix A row ${rowIndex + 1}, column ${columnIndex + 1}`,
        );
        exact &&= parsed.exact;
        approximationEntries.push(...parsed.entries);
        return parsed.values;
      });
    const vector = parseValues(
      example.vector.slice(0, example.dimension),
      "Input vector entry",
      (index) => `Input vector ${["x", "y", "z"][index]} component`,
    );
    exact &&= vector.exact;
    approximationEntries.push(...vector.entries);
    const output = multiplyMatrixVector(matrix, vector.values);
    const determinantValue = determinant(matrix);
    const determinantNumber = numericToNumber(determinantValue);
    const reduction = rowEchelonForm(matrix);
    const singular = reduction.rank < example.dimension;
    let inverse: readonly (readonly Numeric[])[] | null = null;
    let inverseUnavailableReason: string | null = singular
      ? "det(A) = 0, so the transformation loses information."
      : null;
    if (!singular) {
      try {
        inverse = inverseMatrix(matrix);
      } catch (error) {
        inverseUnavailableReason =
          error instanceof Error
            ? error.message
            : "The inverse is numerically unavailable.";
      }
    }

    return {
      ok: true,
      exact,
      matrix,
      matrixNumbers: matrix.map((row) => row.map(numericToNumber)),
      vector: vector.values,
      vectorNumbers: vector.values.map(numericToNumber),
      output,
      outputNumbers: output.map(numericToNumber),
      columns: Array.from({ length: example.dimension }, (_, column) =>
        matrixColumn(matrix, column),
      ),
      columnNumbers: Array.from({ length: example.dimension }, (_, column) =>
        matrixColumn(matrix, column).map(numericToNumber),
      ),
      determinant: determinantValue,
      determinantNumber,
      rank: reduction.rank,
      nullity: example.dimension - reduction.rank,
      singular,
      inverse,
      inverseUnavailableReason,
      toleranceSensitive: reduction.toleranceSensitive,
      tolerance: reduction.tolerance,
      approximationDetails: aggregateApproximationDetails(approximationEntries),
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Check the matrix entries.",
    };
  }
}

function matrixLatex(matrix: readonly (readonly Numeric[])[]): string {
  return `\\begin{bmatrix}${matrix
    .map((row) => row.map(numericToString).join("&"))
    .join("\\\\")}\\end{bmatrix}`;
}

function vectorLatex(vector: readonly Numeric[]): string {
  return `\\begin{bmatrix}${vector.map(numericToString).join("\\\\")}\\end{bmatrix}`;
}

function formatCoordinate(value: number): string {
  if (Object.is(value, -0) || value === 0) return "0";
  const magnitude = Math.abs(value);
  if (magnitude < 0.001 || magnitude >= 10_000) {
    return value
      .toExponential(3)
      .replace(/\.0+(?=e)/u, "")
      .replace(/(\.\d*?)0+(?=e)/u, "$1");
  }
  return String(Number(value.toFixed(3)));
}

function presetForStoryboard(storyboardId: string): TransformationPreset {
  const presetId =
    storyboardId === areaStoryboard.id
      ? "horizontal-shear"
      : storyboardId === volumeStoryboard.id
        ? "scaling-3d"
        : "horizontal-shear";
  return TRANSFORMATION_PRESETS.find(({ id }) => id === presetId)!;
}

interface TransformationGridProps {
  readonly matrix: readonly (readonly number[])[];
  readonly checkpointIndex: number;
  readonly input: readonly number[];
  readonly output: readonly number[];
}

function TransformationGrid2D({
  matrix,
  checkpointIndex,
  input,
  output,
}: TransformationGridProps) {
  const size = 560;
  const center = size / 2;
  const unit = size / 12;
  const gridBound = 5;
  const point = (x: number, y: number) => ({
    x: center + x * unit,
    y: center - y * unit,
  });
  const transform = (x: number, y: number) => ({
    x: matrix[0][0] * x + matrix[0][1] * y,
    y: matrix[1][0] * x + matrix[1][1] * y,
  });
  const showTransformedGrid = checkpointIndex >= 2;
  const showOriginalGrid = checkpointIndex === 0 || checkpointIndex >= 5;
  const transformedLines = Array.from(
    { length: gridBound * 2 + 1 },
    (_, index) => index - gridBound,
  ).flatMap((offset) => [
    [transform(offset, -gridBound), transform(offset, gridBound)],
    [transform(-gridBound, offset), transform(gridBound, offset)],
  ]);
  const firstColumn = transform(1, 0);
  const secondColumn = transform(0, 1);
  const corner = transform(1, 1);
  const origin = point(0, 0);

  return (
    <svg
      className="coordinate-plane"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Original and matrix-transformed coordinate grid"
    >
      <rect width={size} height={size} rx="22" fill="var(--canvas)" />
      {showOriginalGrid
        ? Array.from(
            { length: gridBound * 2 + 1 },
            (_, index) => index - gridBound,
          ).flatMap((offset) => {
            const verticalStart = point(offset, -gridBound);
            const verticalEnd = point(offset, gridBound);
            const horizontalStart = point(-gridBound, offset);
            const horizontalEnd = point(gridBound, offset);
            return [
              <line
                key={`original-v-${offset}`}
                x1={verticalStart.x}
                y1={verticalStart.y}
                x2={verticalEnd.x}
                y2={verticalEnd.y}
                stroke="var(--grid)"
              />,
              <line
                key={`original-h-${offset}`}
                x1={horizontalStart.x}
                y1={horizontalStart.y}
                x2={horizontalEnd.x}
                y2={horizontalEnd.y}
                stroke="var(--grid)"
              />,
            ];
          })
        : null}
      {showTransformedGrid
        ? transformedLines.map(([start, end], index) => {
            const from = point(start.x, start.y);
            const to = point(end.x, end.y);
            return (
              <line
                key={`transformed-${index}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="var(--vector)"
                opacity="0.48"
                strokeWidth="1.5"
              />
            );
          })
        : null}
      <line x1="0" y1={center} x2={size} y2={center} stroke="var(--axis)" />
      <line x1={center} y1="0" x2={center} y2={size} stroke="var(--axis)" />
      {checkpointIndex >= 3 ? (
        <polygon
          points={[
            origin,
            point(firstColumn.x, firstColumn.y),
            point(corner.x, corner.y),
            point(secondColumn.x, secondColumn.y),
          ]
            .map(({ x, y }) => `${x},${y}`)
            .join(" ")}
          fill="var(--vector-soft)"
          stroke="var(--vector)"
          strokeWidth="2"
        />
      ) : null}
      {checkpointIndex >= 6 ? (
        <>
          <line
            x1={origin.x}
            y1={origin.y}
            x2={point(input[0], input[1]).x}
            y2={point(input[0], input[1]).y}
            stroke="var(--target)"
            strokeWidth="4"
            strokeDasharray="7 6"
          />
          <line
            x1={origin.x}
            y1={origin.y}
            x2={point(output[0], output[1]).x}
            y2={point(output[0], output[1]).y}
            stroke="var(--transformed)"
            strokeWidth="5"
          />
          <text
            x={point(input[0], input[1]).x + 10}
            y={point(input[0], input[1]).y - 8}
            fill="var(--target)"
          >
            x
          </text>
          <text
            x={point(output[0], output[1]).x + 10}
            y={point(output[0], output[1]).y - 8}
            fill="var(--transformed)"
          >
            Ax
          </text>
        </>
      ) : null}
      <circle cx={center} cy={center} r="4" fill="var(--paper)" />
    </svg>
  );
}

export function TransformationLab() {
  const [mode, setMode] = useState<LearningMode>("explain");
  const [storyboardId, setStoryboardId] = useState(areaStoryboard.id);
  const [example, setExample] = useState<TransformationExample>(() =>
    exampleFromPreset(defaultPreset),
  );
  const [presetId, setPresetId] = useState<string | null>(defaultPreset.id);
  const [shareStatus, setShareStatus] = useState("");
  const storyboard =
    TRANSFORMATION_STORYBOARDS.find(({ id }) => id === storyboardId) ??
    areaStoryboard;
  const timeline = useMemo(() => {
    const built = buildStoryboardTimeline(storyboard);
    return {
      ...built,
      duration: built.timeline.durationMs / 1_000,
      checkpoints: built.timeline.checkpoints.map((checkpoint) => ({
        id: checkpoint.id,
        label: checkpoint.label,
        time: checkpoint.timeMs / 1_000,
      })),
    };
  }, [storyboard]);
  const playback = useTimelinePlayback(timeline.duration);
  const calculation = useMemo(
    () => calculateTransformation(example),
    [example],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const encoded = new URLSearchParams(window.location.search).get(
        "example",
      );
      if (!encoded) return;
      const shared = decodeExample<unknown>(encoded, "transformations");
      if (isTransformationExample(shared)) {
        setExample(shared);
        setPresetId(null);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const storyboardSample = useMemo(
    () =>
      sampleStoryboardFrame(
        storyboard,
        playback.time * 1_000,
        playback.reducedMotion,
      ),
    [playback.reducedMotion, playback.time, storyboard],
  );
  const activeCheckpointIndex = storyboardSample.checkpointIndex;
  const activeCheckpoint = storyboardSample.checkpoint;

  const selectStoryboard = (nextStoryboardId: string) => {
    const nextStoryboard = TRANSFORMATION_STORYBOARDS.find(
      ({ id }) => id === nextStoryboardId,
    );
    if (!nextStoryboard) return;
    const preset = presetForStoryboard(nextStoryboard.id);
    setStoryboardId(nextStoryboard.id);
    setExample(exampleFromPreset(preset));
    setPresetId(preset.id);
    setMode("explain");
    playback.setTime(0);
    playback.setPlaying(false);
    setShareStatus("");
  };

  const applyPreset = (preset: TransformationPreset) => {
    setExample(exampleFromPreset(preset));
    setPresetId(preset.id);
    if (preset.dimension === 3 && storyboard.id !== volumeStoryboard.id) {
      setStoryboardId(volumeStoryboard.id);
    } else if (
      preset.dimension === 2 &&
      storyboard.id === volumeStoryboard.id
    ) {
      setStoryboardId(areaStoryboard.id);
    }
    playback.setTime(0);
    playback.setPlaying(false);
    setShareStatus("");
  };

  const setDimension = (dimension: SpatialDimension) => {
    setExample((current) => ({ ...current, dimension }));
    setPresetId(null);
    setStoryboardId(dimension === 3 ? volumeStoryboard.id : areaStoryboard.id);
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const updateMatrixValues = (values: string[][]) => {
    setExample((current) => ({
      ...current,
      matrix: current.matrix.map((matrixRow, rowIndex) =>
        matrixRow.map(
          (entry, columnIndex) => values[rowIndex]?.[columnIndex] ?? entry,
        ),
      ),
    }));
    setPresetId(null);
  };

  const updateVectorEntry = (index: number, value: string) => {
    setExample((current) => ({
      ...current,
      vector: current.vector.map((entry, entryIndex) =>
        entryIndex === index ? value : entry,
      ),
    }));
    setPresetId(null);
  };

  const dragInput = (index: number, vector: { x: number; y: number }) => {
    if (mode !== "explore" || index !== 2) return;
    updateVectorEntry(0, formatCoordinate(vector.x));
    updateVectorEntry(1, formatCoordinate(vector.y));
  };

  const reset = () => {
    applyPreset(defaultPreset);
    setStoryboardId(areaStoryboard.id);
    setMode("explain");
  };

  const share = async () => {
    let payload: string;
    try {
      payload = encodeExample("transformations", example);
    } catch {
      setShareStatus(
        "This example is too large for a share link. Shorten its entries or use a smaller matrix.",
      );
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.set("example", payload);
    try {
      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(url.toString());
      setShareStatus("Share link copied to the clipboard.");
    } catch {
      window.history.replaceState(null, "", url);
      setShareStatus("Share link added to this page's address.");
    }
  };

  const sceneProgress =
    mode === "explore"
      ? 1
      : clamp(
          storyboardSample.frame.objects.scene?.checkpointPosition ?? 0,
          0,
          1,
        );
  const sceneState = calculation.ok
    ? buildTransformationSceneState({
        dimension: example.dimension,
        matrix: calculation.matrixNumbers,
        vector: calculation.vectorNumbers,
        progress: sceneProgress,
        reducedMotion: playback.reducedMotion,
        storyboardId: mode === "explain" ? storyboard.id : undefined,
        checkpointId: mode === "explain" ? activeCheckpoint.id : undefined,
      })
    : null;
  const displayedColumns = sceneState?.columns ?? [];
  const atIdentity = sceneState?.progress === 0;
  const atCanonicalMatrix = sceneState?.progress === 1;
  const basisLabel = atIdentity ? "e" : atCanonicalMatrix ? "Ae" : "Aₜe";
  const showInputOutput =
    mode === "explore" ||
    storyboard.id === inverseStoryboard.id ||
    ((storyboard.id === columnsStoryboard.id ||
      storyboard.id === gridStoryboard.id) &&
      activeCheckpoint.id === "custom-vector") ||
    (storyboard.id === gridStoryboard.id && activeCheckpoint.id === "output");

  const planeVectors: Vector2D[] = calculation.ok
    ? [
        {
          x: displayedColumns[0][0],
          y: displayedColumns[0][1],
          label: `${basisLabel}₁`,
          role: "result",
        },
        {
          x: displayedColumns[1][0],
          y: displayedColumns[1][1],
          label: `${basisLabel}₂`,
          role: "result",
        },
        ...(showInputOutput
          ? [
              {
                x: calculation.vectorNumbers[0],
                y: calculation.vectorNumbers[1],
                label: "x",
                role: "original" as const,
              },
              {
                x: sceneState!.output[0],
                y: sceneState!.output[1],
                label: atCanonicalMatrix ? "Ax" : "Aₜx",
                role: "result" as const,
              },
            ]
          : []),
        ...(sceneState?.comparison
          ? sceneState.comparison.columns.map((column, index) => ({
              x: column[0],
              y: column[1],
              label: `B e${index === 0 ? "₁" : "₂"}`,
              role: index === 0 ? ("target" as const) : ("redundant" as const),
              dashed: true,
              labelOffset: { y: index === 0 ? 24 : 40 },
            }))
          : []),
      ]
    : [];

  const sceneVectors = calculation.ok
    ? [
        ...displayedColumns.map((column, index) => ({
          value: [column[0], column[1], column[2] ?? 0] as [
            number,
            number,
            number,
          ],
          label: `${basisLabel}${["₁", "₂", "₃"][index]}`,
          color: ["#44d6bf", "#a991ff", "#f3c759"][index],
        })),
        ...(showInputOutput
          ? [
              {
                value: [
                  calculation.vectorNumbers[0],
                  calculation.vectorNumbers[1],
                  calculation.vectorNumbers[2],
                ] as [number, number, number],
                label: "x",
                color: "#fff6d6",
              },
              {
                value: [
                  sceneState!.output[0],
                  sceneState!.output[1],
                  sceneState!.output[2] ?? 0,
                ] as [number, number, number],
                label: atCanonicalMatrix ? "Ax" : "Aₜx",
                color: "#ff7d61",
              },
            ]
          : []),
      ]
    : [];

  const determinantSummary = calculation.ok
    ? calculation.singular
      ? `Singular: rank ${calculation.rank}, nullity ${calculation.nullity}; ${example.dimension}D space collapses to a lower dimension.`
      : `${calculation.determinantNumber > 0 ? "Orientation preserved" : "Orientation reversed"}; ${
          example.dimension === 2 ? "area" : "volume"
        } scale ${formatCoordinate(Math.abs(calculation.determinantNumber))}. Rank ${calculation.rank}, nullity ${calculation.nullity}.`
    : calculation.error;

  const inputStatus = calculation.ok
    ? calculation.exact
      ? "Exact rational state"
      : calculation.toleranceSensitive
        ? `Approximate state near the rank tolerance (${calculation.tolerance.toExponential(2)}); classification may be sensitive.`
        : "Approximate expression state"
    : calculation.error;

  const inverseUnavailable =
    mode === "explain" &&
    storyboard.id === inverseStoryboard.id &&
    calculation.ok &&
    calculation.singular &&
    activeCheckpointIndex >= 2;
  const authoredCheckpointCaption = inverseUnavailable
    ? "This current matrix is singular, so no inverse can undo the dimension collapse. Choose an invertible preset to continue the inverse path."
    : playback.reducedMotion
      ? activeCheckpoint.reducedMotion
      : activeCheckpoint.caption;
  const checkpointCaption = sceneState?.comparison
    ? `${authoredCheckpointCaption} The labeled ${sceneState.comparison.label} is a comparison overlay; the editable matrix A is unchanged.`
    : authoredCheckpointCaption;
  const checkpointEquation = inverseUnavailable
    ? "\\det(A)=0\\Rightarrow A^{-1}\\text{ does not exist}"
    : sceneState?.comparison
      ? `B=${matrixLatex(sceneState.comparison.matrix)},\\quad\\det(B)=${formatCoordinate(sceneState.comparison.determinant)}`
      : activeCheckpoint.equation;
  const visualSummary = sceneState?.comparison
    ? `${determinantSummary} The ${sceneState.comparison.label} has determinant ${formatCoordinate(sceneState.comparison.determinant)} without replacing A.`
    : determinantSummary;

  const sceneDescription = calculation.ok
    ? `${checkpointCaption} The visual frame samples A_t at t=${formatCoordinate(sceneState!.progress)} and sends x to (${sceneState!.output
        .map(formatCoordinate)
        .join(", ")}). The canonical current input (${calculation.vectorNumbers
        .map(formatCoordinate)
        .join(", ")}) maps to (${calculation.outputNumbers
        .map(formatCoordinate)
        .join(", ")}) under A. ${visualSummary}`
    : `The scene is waiting for valid entries. ${calculation.error}`;
  const algebraMatrix = calculation.ok ? calculation.matrix : [];
  const algebraOutput = calculation.ok ? calculation.output : [];

  return (
    <LessonFrame
      eyebrow={moduleCopy.eyebrow}
      title={moduleCopy.title}
      concept={moduleCopy.copy.conceptSentence}
      mode={mode}
      onModeChange={(nextMode) => {
        setMode(nextMode);
        if (nextMode === "explore") playback.setPlaying(false);
      }}
      onReset={reset}
      onShare={() => void share()}
      controls={
        <>
          <section className="control-section">
            <h2>Transformation space</h2>
            <div
              className="segmented"
              role="group"
              aria-label="Transformation dimension"
            >
              {[2, 3].map((dimension) => (
                <button
                  key={dimension}
                  type="button"
                  className={example.dimension === dimension ? "active" : ""}
                  aria-pressed={example.dimension === dimension}
                  onClick={() => setDimension(dimension as SpatialDimension)}
                >
                  {dimension}D
                </button>
              ))}
            </div>
            <p>
              {mode === "explain"
                ? "The checkpoint sequence reveals basis images and determinant geometry."
                : "Edit the matrix and input vector; in 2D, drag x directly."}
            </p>
          </section>

          <section className="control-section">
            <h2>Guided story</h2>
            <div className="preset-grid">
              {TRANSFORMATION_STORYBOARDS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={storyboard.id === option.id ? "active" : ""}
                  aria-pressed={storyboard.id === option.id}
                  onClick={() => selectStoryboard(option.id)}
                >
                  {option.title}
                </button>
              ))}
            </div>
            <p>{storyboard.learningObjective}</p>
          </section>

          <section className="control-section">
            <h2>Matrix A</h2>
            <MatrixEditor
              values={example.matrix
                .slice(0, example.dimension)
                .map((row) => row.slice(0, example.dimension))}
              onChange={updateMatrixValues}
              label={`${example.dimension} by ${example.dimension} matrix editor`}
              cellAriaLabel={(rowIndex, columnIndex) =>
                `Matrix row ${rowIndex + 1} column ${columnIndex + 1}`
              }
              invalid={!calculation.ok}
              disabled={mode === "explain"}
            />
            <h3>Input vector x</h3>
            <div
              className={`control-row ${example.dimension === 3 ? "control-row--three" : ""}`}
            >
              {example.vector
                .slice(0, example.dimension)
                .map((entry, index) => (
                  <label className="control-field" key={index}>
                    {["x", "y", "z"][index]}
                    <input
                      aria-label={`Input vector ${["x", "y", "z"][index]}`}
                      data-math-context="vector"
                      maxLength={96}
                      value={entry}
                      aria-invalid={!calculation.ok || undefined}
                      disabled={mode === "explain"}
                      onChange={(event) =>
                        updateVectorEntry(index, event.target.value)
                      }
                    />
                  </label>
                ))}
            </div>
            <span
              className={`input-status ${
                calculation.ok
                  ? calculation.exact
                    ? ""
                    : "input-status--approx"
                  : "input-status--error"
              }`}
              role={calculation.ok ? "status" : "alert"}
            >
              {inputStatus}
            </span>
            {calculation.ok && !calculation.exact ? (
              <ApproximationDetails
                details={calculation.approximationDetails}
              />
            ) : null}
            <p role="status">{determinantSummary}</p>
            {sceneState?.comparison ? (
              <p role="status">
                Overlay: {sceneState.comparison.label}. The editable matrix A
                stays unchanged; the overlay uses matrix B only for this
                comparison.
              </p>
            ) : null}
            {shareStatus ? <p role="status">{shareStatus}</p> : null}
          </section>

          <section className="control-section">
            <h2>Useful presets</h2>
            <div className="preset-grid">
              {TRANSFORMATION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={presetId === preset.id ? "active" : ""}
                  title={preset.summary}
                  onClick={() => applyPreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>
        </>
      }
      visualization={
        <div
          className="sampled-scene"
          data-visual-cue={storyboardSample.visualCue}
          data-target-visual-cue={storyboardSample.targetVisualCue}
          data-camera-cue={storyboardSample.cameraCue}
          data-transition-progress={storyboardSample.transitionProgress.toFixed(
            3,
          )}
        >
          {example.dimension === 2 ? (
            mode === "explain" &&
            storyboard.id === gridStoryboard.id &&
            calculation.ok ? (
              <TransformationGrid2D
                matrix={sceneState!.matrix}
                checkpointIndex={activeCheckpointIndex}
                input={calculation.vectorNumbers}
                output={sceneState!.output}
              />
            ) : (
              <CoordinatePlane
                vectors={planeVectors}
                showParallelogram={
                  mode === "explore" ||
                  (storyboard.id === areaStoryboard.id &&
                    activeCheckpointIndex >= 2)
                }
                onVectorChange={
                  mode === "explore" && calculation.ok ? dragInput : undefined
                }
              />
            )
          ) : (
            <LazyVectorScene3D
              vectors={sceneVectors}
              parallelepiped={
                sceneState &&
                displayedColumns.length === 3 &&
                (mode === "explore" ||
                  (storyboard.id === volumeStoryboard.id &&
                    activeCheckpointIndex >= 2))
                  ? {
                      basis: [
                        displayedColumns[0] as [number, number, number],
                        displayedColumns[1] as [number, number, number],
                        displayedColumns[2] as [number, number, number],
                      ],
                      determinant: sceneState.determinant,
                      singular: isTransformationMatrixSingular(
                        sceneState.matrix,
                      ),
                    }
                  : undefined
              }
              planePatches={
                sceneState?.comparison && example.dimension === 3
                  ? [
                      {
                        basis: [
                          sceneState.comparison.columns[0] as [
                            number,
                            number,
                            number,
                          ],
                          sceneState.comparison.columns[1] as [
                            number,
                            number,
                            number,
                          ],
                        ],
                        extent: 3.25,
                        color: "#ff7d61",
                        opacity: 0.14,
                        label: sceneState.comparison.label,
                      },
                    ]
                  : undefined
              }
              description={sceneDescription}
              resetKey={`${example.dimension}-${presetId ?? "custom"}-${storyboardSample.cameraCue}`}
            />
          )}
        </div>
      }
      timeline={
        <>
          <StoryboardCaption
            sample={storyboardSample}
            caption={checkpointCaption}
            equation={checkpointEquation ?? null}
          />
          <TimelineControls
            value={playback.time}
            duration={timeline.duration}
            checkpoints={timeline.checkpoints}
            playing={playback.playing}
            speed={playback.speed}
            reducedMotion={playback.reducedMotion}
            onValueChange={playback.setTime}
            onPlayingChange={playback.setPlaying}
            onSpeedChange={playback.setSpeed}
            onReducedMotionChange={playback.setReducedMotion}
          />
        </>
      }
      algebra={
        <>
          <h2>Columns move the basis</h2>
          <p>{moduleCopy.copy.algebraSummary}</p>
          {calculation.ok ? (
            <>
              <MathText
                block
                expression={`${matrixLatex(algebraMatrix)}${vectorLatex(
                  calculation.vector,
                )}=${vectorLatex(algebraOutput)}`}
                label="Current matrix times input vector equals output vector"
              />
              <MathText
                block
                expression={`\\det(A)=${numericToString(calculation.determinant)},\\quad |\\det(A)|=${formatCoordinate(Math.abs(calculation.determinantNumber))}`}
              />
              <MathText
                block
                expression={`\\operatorname{rank}(A)=${calculation.rank},\\quad\\operatorname{nullity}(A)=${calculation.nullity}`}
              />
              {calculation.inverse ? (
                <>
                  <p>{calculation.exact ? "Exact" : "Approximate"} inverse:</p>
                  <MathText
                    block
                    expression={`A^{-1}=${matrixLatex(calculation.inverse)}`}
                    label={`${calculation.exact ? "Exact" : "Approximate"} inverse matrix`}
                  />
                </>
              ) : (
                <p role="status">
                  A⁻¹ unavailable: {calculation.inverseUnavailableReason}
                </p>
              )}
            </>
          ) : (
            <p role="alert">Enter valid values to calculate Ax and det(A).</p>
          )}
        </>
      }
      notice={
        <>
          <h2>{moduleCopy.copy.notice.title}</h2>
          <p>{moduleCopy.copy.notice.body}</p>
          <p>{determinantSummary}</p>
        </>
      }
      mistake={
        <>
          <h2>{moduleCopy.copy.commonMistake.title}</h2>
          <p>{moduleCopy.copy.commonMistake.body}</p>
          {calculation.ok && calculation.determinantNumber < 0 ? (
            <p>
              Here the sign is negative, but physical{" "}
              {example.dimension === 2 ? "area" : "volume"} scales by{" "}
              {formatCoordinate(Math.abs(calculation.determinantNumber))}.
            </p>
          ) : null}
        </>
      }
      workedExample={
        <>
          <h2>{moduleCopy.copy.workedExample.title}</h2>
          <p>{moduleCopy.copy.workedExample.setup}</p>
          <ol>
            {moduleCopy.copy.workedExample.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p>{moduleCopy.copy.workedExample.conclusion}</p>
        </>
      }
      quickCheck={
        <PracticeCheck
          questions={TRANSFORMATION_QUICK_CHECKS}
          selectionSalt="lavl:transformations:v1"
          seed={18}
        />
      }
      description={sceneDescription}
    />
  );
}
