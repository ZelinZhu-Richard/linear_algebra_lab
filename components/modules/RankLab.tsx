"use client";

import { useEffect, useMemo, useState } from "react";

import { LessonFrame } from "@/components/lesson/LessonFrame";
import { PracticeCheck } from "@/components/lesson/PracticeCheck";
import { StoryboardCaption } from "@/components/lesson/StoryboardCaption";
import { TimelineControls } from "@/components/lesson/TimelineControls";
import { useTimelinePlayback } from "@/components/lesson/useTimelinePlayback";
import { MathText } from "@/components/math/MathText";
import { ApproximationDetails } from "@/components/math-input/ApproximationDetails";
import { MatrixDisplay } from "@/components/matrices/MatrixDisplay";
import { MatrixEditor } from "@/components/matrices/MatrixEditor";
import {
  CoordinatePlane,
  type Vector2D,
} from "@/components/visualizations/CoordinatePlane";
import { LazyVectorScene3D } from "@/components/visualizations/LazyVectorScene3D";
import {
  buildStoryboardTimeline,
  sampleStoryboardFrame,
} from "@/lib/animation";
import { MODULE_BY_ID } from "@/lib/content/modules";
import { RANK_PRESETS } from "@/lib/content/presets";
import { RANK_QUICK_CHECKS } from "@/lib/content/quick-checks";
import { RANK_STORYBOARDS } from "@/lib/content/storyboards";
import type { RankPreset } from "@/lib/content/types";
import {
  analyzeFundamentalSpaces,
  multiplyMatrixVector,
  normalizeVector,
  numericToNumber,
  numericToString,
  type FundamentalSpaces,
  type MathMatrix,
  type Numeric,
} from "@/lib/math";
import { decodeExample, encodeExample } from "@/lib/share/examples";
import {
  aggregateApproximationDetails,
  locateMatrixResults,
  type AggregatedApproximationDetails,
} from "@/lib/ui/approximation-details";
import { parseMatrixInput, resizeMatrix } from "@/lib/ui/math-input";

type LearningMode = "explain" | "explore";

interface RankExample {
  readonly values: string[][];
  readonly seed: number;
}

interface ValidRankCalculation {
  readonly ok: true;
  readonly matrix: MathMatrix;
  readonly analysis: FundamentalSpaces;
  readonly mode: "exact" | "approximate";
  readonly message: string;
  readonly approximationDetails: AggregatedApproximationDetails;
}

interface InvalidRankCalculation {
  readonly ok: false;
  readonly mode: "invalid";
  readonly message: string;
}

type RankCalculation = ValidRankCalculation | InvalidRankCalculation;

const moduleCopy = MODULE_BY_ID["rank-and-pivots"];
const defaultPreset = RANK_PRESETS.find(
  ({ id }) => id === "wide-full-row-rank",
)!;
const defaultStoryboard = RANK_STORYBOARDS[0];
const sizes = [1, 2, 3, 4, 5, 6] as const;

function clonePresetMatrix(preset: RankPreset): string[][] {
  return preset.matrix.map((row) => [...row]);
}

function normalizeSeed(seed: number): number {
  return Number.isFinite(seed) ? Math.trunc(seed) : 347;
}

/** A tiny deterministic generator keeps random examples reproducible and local. */
export function generateSeededRankMatrix(
  seed: number,
  rows: number,
  columns: number,
): string[][] {
  let state = (normalizeSeed(seed) ^ 0x9e3779b9) >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
  const matrix = Array.from({ length: rows }, () =>
    Array.from({ length: columns }, () => String(Math.floor(next() * 7) - 3)),
  );
  if (matrix.flat().every((entry) => entry === "0")) matrix[0][0] = "1";
  return matrix;
}

function isRankExample(value: unknown): value is RankExample {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<RankExample>;
  if (!Array.isArray(candidate.values) || candidate.values.length < 1) {
    return false;
  }
  const columns = candidate.values[0]?.length ?? 0;
  return (
    candidate.values.length <= 6 &&
    columns >= 1 &&
    columns <= 6 &&
    candidate.values.every(
      (row) =>
        Array.isArray(row) &&
        row.length === columns &&
        row.every((entry) => typeof entry === "string"),
    ) &&
    typeof candidate.seed === "number" &&
    Number.isFinite(candidate.seed)
  );
}

function sharedRankExampleFromLocation(): RankExample | null {
  if (typeof window === "undefined") return null;
  const encoded = new URLSearchParams(window.location.search).get("example");
  if (!encoded) return null;
  const shared = decodeExample<unknown>(encoded, "rank");
  return isRankExample(shared) ? shared : null;
}

function calculateRank(values: string[][]): RankCalculation {
  const parsed = parseMatrixInput(values);
  if (!parsed.matrix) {
    return { ok: false, mode: "invalid", message: parsed.message };
  }
  try {
    return {
      ok: true,
      matrix: parsed.matrix,
      analysis: analyzeFundamentalSpaces(parsed.matrix),
      mode: parsed.mode === "approximate" ? "approximate" : "exact",
      message: parsed.message,
      approximationDetails: aggregateApproximationDetails(
        locateMatrixResults(parsed.entries, "Matrix A"),
      ),
    };
  } catch (error) {
    return {
      ok: false,
      mode: "invalid",
      message:
        error instanceof Error ? error.message : "Check the matrix entries.",
    };
  }
}

function vectorLatex(vector: readonly Numeric[]): string {
  return `\\begin{bmatrix}${vector.map(numericToString).join("\\\\")}\\end{bmatrix}`;
}

function basisLatex(vectors: readonly (readonly Numeric[])[]): string {
  return vectors.length
    ? `\\left\\{${vectors.map(vectorLatex).join(",\\;")}\\right\\}`
    : "\\varnothing";
}

function formatNumber(value: number): string {
  if (Object.is(value, -0) || value === 0) return "0";
  const magnitude = Math.abs(value);
  return magnitude < 0.0001 || magnitude >= 10_000
    ? value.toExponential(2)
    : String(Number(value.toFixed(4)));
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

function unitNumericTuple3(
  vector: readonly Numeric[],
): [number, number, number] {
  const normalized = normalizeVector(vector);
  return [normalized[0], normalized[1], normalized[2]];
}

export function RankLab() {
  const [mode, setMode] = useState<LearningMode>("explain");
  const [example, setExample] = useState<RankExample>(() => ({
    values: clonePresetMatrix(defaultPreset),
    seed: 347,
  }));
  const [presetId, setPresetId] = useState<string | null>(defaultPreset.id);
  const [storyboardId, setStoryboardId] = useState<string>(
    defaultStoryboard.id,
  );
  const [shareStatus, setShareStatus] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const shared = sharedRankExampleFromLocation();
      if (!shared) return;
      setExample(shared);
      setPresetId(null);
      setShareStatus("Loaded the shared example.");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const storyboard =
    RANK_STORYBOARDS.find(({ id }) => id === storyboardId) ?? defaultStoryboard;
  const builtTimeline = useMemo(
    () => buildStoryboardTimeline(storyboard),
    [storyboard],
  );
  const timelineCheckpoints = useMemo(
    () =>
      builtTimeline.timeline.checkpoints.map((checkpoint) => ({
        id: checkpoint.id,
        label: checkpoint.label,
        time: checkpoint.timeMs / 1_000,
      })),
    [builtTimeline],
  );
  const timelineDuration = Math.max(
    0.001,
    builtTimeline.timeline.durationMs / 1_000,
  );
  const playback = useTimelinePlayback(timelineDuration);
  const calculation = useMemo(
    () => calculateRank(example.values),
    [example.values],
  );

  const storyboardSample = useMemo(
    () =>
      sampleStoryboardFrame(
        storyboard,
        playback.time * 1_000,
        playback.reducedMotion,
      ),
    [playback.reducedMotion, playback.time, storyboard],
  );
  const sampledCheckpointPosition =
    storyboardSample.frame.objects.scene?.checkpointPosition ?? 0;
  const rowCount = example.values.length;
  const columnCount = example.values[0]?.length ?? 1;

  const applyPreset = (preset: RankPreset) => {
    setExample((current) => ({
      ...current,
      values: clonePresetMatrix(preset),
    }));
    setPresetId(preset.id);
    setShareStatus("");
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const setShape = (rows: number, columns: number) => {
    setExample((current) => ({
      ...current,
      values: resizeMatrix(current.values, rows, columns),
    }));
    setPresetId(null);
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const setValues = (values: string[][]) => {
    setExample((current) => ({ ...current, values }));
    setPresetId(null);
  };

  const generateRandom = () => {
    setExample((current) => ({
      ...current,
      values: generateSeededRankMatrix(
        current.seed,
        current.values.length,
        current.values[0]?.length ?? 1,
      ),
    }));
    setPresetId(null);
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const reset = () => {
    setMode("explain");
    setStoryboardId(defaultStoryboard.id);
    setExample({ values: clonePresetMatrix(defaultPreset), seed: 347 });
    setPresetId(defaultPreset.id);
    setShareStatus("");
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const share = async () => {
    const url = new URL(window.location.href);
    try {
      url.searchParams.set("example", encodeExample("rank", example));
    } catch {
      setShareStatus(
        "This example is too large for a share link. Shorten its entries or use a smaller matrix.",
      );
      return;
    }
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(url.toString());
      setShareStatus("Share link copied to the clipboard.");
    } catch {
      window.history.replaceState(null, "", url);
      setShareStatus("Share link added to this page's address.");
    }
  };

  const pivotRevealCount =
    mode === "explore" ||
    storyboard.id !== "rank-pivots-as-independent-directions"
      ? calculation.ok
        ? calculation.analysis.rank
        : 0
      : sampledCheckpointPosition < 0.5
        ? 0
        : sampledCheckpointPosition < 2.5
          ? 1
          : calculation.ok
            ? calculation.analysis.rank
            : 0;
  const redundancyRevealed =
    mode === "explore" ||
    storyboard.id !== "rank-pivots-as-independent-directions" ||
    sampledCheckpointPosition >= 3.5;
  const subspaceRevealProgress =
    mode === "explore"
      ? 1
      : storyboard.id === "rank-dimension-collapse"
        ? clamp01((sampledCheckpointPosition - 1) / 3)
        : clamp01(storyboardSample.frame.progress * 2);

  const rankVectors2D: Vector2D[] =
    calculation.ok && rowCount === 2
      ? Array.from({ length: columnCount }, (_, column) => ({
          x: numericToNumber(calculation.matrix[0][column]),
          y: numericToNumber(calculation.matrix[1][column]),
          label: `a${column + 1}`,
          role: calculation.analysis.pivotColumns.includes(column)
            ? calculation.analysis.pivotColumns.indexOf(column) >=
              pivotRevealCount
              ? "redundant"
              : column === calculation.analysis.pivotColumns[0]
                ? "original"
                : "secondary"
            : redundancyRevealed
              ? "redundant"
              : "secondary",
        }))
      : [];

  const rankVectors3D =
    calculation.ok && rowCount === 3
      ? Array.from({ length: columnCount }, (_, column) => ({
          value: [
            numericToNumber(calculation.matrix[0][column]),
            numericToNumber(calculation.matrix[1][column]),
            numericToNumber(calculation.matrix[2][column]),
          ] as [number, number, number],
          label: `a${column + 1}`,
          color: calculation.analysis.pivotColumns.includes(column)
            ? calculation.analysis.pivotColumns.indexOf(column) <
              pivotRevealCount
              ? (["#44d6bf", "#a991ff", "#f3c759"][
                  calculation.analysis.pivotColumns.indexOf(column)
                ] ?? "#44d6bf")
              : "#91a0a4"
            : redundancyRevealed
              ? "#ff7d61"
              : "#91a0a4",
        }))
      : [];

  const rankPlanePatches =
    calculation.ok &&
    rowCount === 3 &&
    calculation.analysis.rank === 2 &&
    calculation.analysis.columnSpaceBasis.length >= 2
      ? [
          {
            basis: [
              unitNumericTuple3(calculation.analysis.columnSpaceBasis[0]),
              unitNumericTuple3(calculation.analysis.columnSpaceBasis[1]),
            ] as const,
            extent: 2.25 + subspaceRevealProgress * 1.25,
            color: "#44d6bf",
            opacity: 0.06 + subspaceRevealProgress * 0.14,
            label: "Column-space plane · rank 2",
          },
        ]
      : [];
  const rankLineSubspaces =
    calculation.ok &&
    rowCount === 3 &&
    calculation.analysis.rank === 1 &&
    calculation.analysis.columnSpaceBasis[0]
      ? [
          {
            direction: unitNumericTuple3(
              calculation.analysis.columnSpaceBasis[0],
            ),
            extent: 2.25 + subspaceRevealProgress * 1.75,
            color: "#a991ff",
            opacity: 0.2 + subspaceRevealProgress * 0.65,
            label: "Column-space line · rank 1",
          },
        ]
      : [];

  const currentMatrix = calculation.ok
    ? storyboard.id === "rank-original-matrix-to-rref" &&
      sampledCheckpointPosition >= 2
      ? calculation.analysis.rref
      : calculation.matrix
    : example.values;
  const currentPivots =
    calculation.ok &&
    storyboard.id === "rank-original-matrix-to-rref" &&
    sampledCheckpointPosition >= 2
      ? calculation.analysis.pivotPositions
      : [];

  const geometry = calculation.ok ? (
    rowCount === 2 ? (
      <CoordinatePlane
        vectors={rankVectors2D}
        showComponents={false}
        spanDimension={Math.min(2, calculation.analysis.rank) as 0 | 1 | 2}
      />
    ) : rowCount === 3 ? (
      <LazyVectorScene3D
        vectors={rankVectors3D}
        planePatches={rankPlanePatches}
        lineSubspaces={rankLineSubspaces}
        description={`Three-dimensional column-space scene. ${rankPlanePatches[0]?.label ?? rankLineSubspaces[0]?.label ?? `Rank ${calculation.analysis.rank} output.`}`}
        resetKey={`${presetId ?? "custom"}-${storyboardSample.cameraCue}`}
      />
    ) : (
      <div className="dimension-note">
        <strong>{calculation.analysis.rank} output directions</strong>
        <span>
          This {rowCount}-component output is shown algebraically. Rank is the
          dimension of its column space.
        </span>
      </div>
    )
  ) : (
    <div className="webgl-fallback">
      <strong>Matrix input needs attention.</strong>
      <p>{calculation.message}</p>
    </div>
  );

  const nullChecks = calculation.ok
    ? calculation.analysis.nullSpaceBasis.map((vector) =>
        multiplyMatrixVector(calculation.matrix, vector),
      )
    : [];

  const statusClass = calculation.ok
    ? calculation.mode === "approximate"
      ? "input-status input-status--approx"
      : "input-status"
    : "input-status input-status--error";

  const description = calculation.ok
    ? `The ${rowCount} by ${columnCount} matrix has rank ${calculation.analysis.rank} and nullity ${calculation.analysis.nullity}. Storyboard position ${sampledCheckpointPosition.toFixed(2)} uses visual cue ${storyboardSample.targetVisualCue} and camera cue ${storyboardSample.cameraCue}. ${storyboardSample.frame.reducedMotion ? storyboardSample.checkpoint.reducedMotion : (storyboardSample.frame.caption?.text ?? storyboardSample.checkpoint.caption)}`
    : `The rank scene is waiting for valid entries. ${calculation.message}`;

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
            <h2>Matrix shape</h2>
            <div className="control-row">
              <label className="control-field">
                Rows
                <select
                  aria-label="Rows"
                  value={rowCount}
                  onChange={(event) =>
                    setShape(Number(event.target.value), columnCount)
                  }
                >
                  {sizes.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
              <label className="control-field">
                Columns
                <select
                  aria-label="Columns"
                  value={columnCount}
                  onChange={(event) =>
                    setShape(rowCount, Number(event.target.value))
                  }
                >
                  {sizes.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p>
              A maps R^{columnCount} into R^{rowCount}. The same matrix remains
              active when you switch learning modes.
            </p>
          </section>

          <section className="control-section">
            <h2>Matrix A</h2>
            <MatrixEditor
              values={example.values}
              onChange={setValues}
              label="Matrix A"
              invalid={!calculation.ok}
            />
            <span
              className={statusClass}
              role={calculation.ok ? "status" : "alert"}
            >
              {calculation.ok
                ? `${calculation.mode === "exact" ? "Exact" : "Approximate"} · ${calculation.message}`
                : `Invalid · ${calculation.message}`}
            </span>
            {calculation.ok && calculation.mode === "approximate" ? (
              <ApproximationDetails
                details={calculation.approximationDetails}
              />
            ) : null}
          </section>

          <section className="control-section">
            <h2>Reproducible random matrix</h2>
            <label className="control-field">
              Seed
              <input
                aria-label="Random seed"
                data-math-context="numeric-cell"
                type="number"
                value={example.seed}
                onChange={(event) =>
                  setExample((current) => ({
                    ...current,
                    seed: normalizeSeed(Number(event.target.value)),
                  }))
                }
              />
            </label>
            <button
              type="button"
              className="secondary-button"
              onClick={generateRandom}
            >
              Generate matrix
            </button>
          </section>

          <section className="control-section">
            <h2>Explain scene</h2>
            <label className="control-field">
              Storyboard
              <select
                aria-label="Rank storyboard"
                value={storyboard.id}
                onChange={(event) => {
                  setStoryboardId(event.target.value);
                  playback.setTime(0);
                  playback.setPlaying(false);
                }}
              >
                {RANK_STORYBOARDS.map((scene) => (
                  <option key={scene.id} value={scene.id}>
                    {scene.title}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="control-section">
            <h2>Presets</h2>
            <div className="preset-grid">
              {RANK_PRESETS.map((preset) => (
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
            {shareStatus ? <p role="status">{shareStatus}</p> : null}
          </section>
        </>
      }
      visualization={
        <div
          className="elimination-visual"
          data-storyboard-position={sampledCheckpointPosition.toFixed(3)}
          data-transition-progress={storyboardSample.transitionProgress.toFixed(
            3,
          )}
          data-visual-cue={storyboardSample.targetVisualCue}
          data-camera-cue={storyboardSample.cameraCue}
        >
          <div className="matrix-stage">
            <span className="eyebrow">
              {currentPivots.length ? "RREF pivot map" : "Original matrix"}
            </span>
            <MatrixDisplay
              matrix={currentMatrix}
              label={
                currentPivots.length ? "RREF pivot map" : "Original matrix A"
              }
              pivots={currentPivots}
            />
            {calculation.ok ? (
              <p>
                Rank {calculation.analysis.rank}; nullity{" "}
                {calculation.analysis.nullity}; pivot columns{" "}
                {calculation.analysis.pivotColumns.length
                  ? calculation.analysis.pivotColumns
                      .map((index) => index + 1)
                      .join(", ")
                  : "none"}
                .
              </p>
            ) : null}
          </div>
          <div className="system-geometry">{geometry}</div>
        </div>
      }
      timeline={
        <>
          <StoryboardCaption sample={storyboardSample} />
          <TimelineControls
            value={playback.time}
            duration={timelineDuration}
            checkpoints={timelineCheckpoints}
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
          <h2>Rank, pivots, and the fundamental spaces</h2>
          <p>{moduleCopy.copy.algebraSummary}</p>
          {calculation.ok ? (
            <>
              <p>
                <strong>Shape:</strong> {rowCount} × {columnCount}.{" "}
                <strong>Rank:</strong> {calculation.analysis.rank}.{" "}
                <strong>Nullity:</strong> {calculation.analysis.nullity}.{" "}
                <strong>Pivot-variable count:</strong>{" "}
                {calculation.analysis.rank}.{" "}
                <strong>Free-variable count:</strong>{" "}
                {calculation.analysis.nullity}.
              </p>
              <p>
                <strong>Pivot positions:</strong>{" "}
                {calculation.analysis.pivotPositions.length
                  ? calculation.analysis.pivotPositions
                      .map(({ row, column }) => `(${row + 1}, ${column + 1})`)
                      .join(", ")
                  : "none"}
                . <strong>Free columns:</strong>{" "}
                {calculation.analysis.freeColumns.length
                  ? calculation.analysis.freeColumns
                      .map((column) => column + 1)
                      .join(", ")
                  : "none"}
                .
              </p>
              <MatrixDisplay
                matrix={calculation.analysis.rref}
                label="Reduced row echelon form of A"
                pivots={calculation.analysis.pivotPositions}
              />
              <MathText
                block
                expression={`\\operatorname{rank}(A)+\\operatorname{nullity}(A)=${calculation.analysis.rank}+${calculation.analysis.nullity}=${columnCount}`}
                label={`Rank ${calculation.analysis.rank} plus nullity ${calculation.analysis.nullity} equals ${columnCount}`}
              />
              <h3>Column-space basis · original columns</h3>
              <p>
                Original indices:{" "}
                {calculation.analysis.pivotColumns.length
                  ? calculation.analysis.pivotColumns
                      .map((column) => column + 1)
                      .join(", ")
                  : "none"}
                .
              </p>
              <MathText
                block
                expression={`\\mathcal B_{\\operatorname{Col}(A)}=${basisLatex(calculation.analysis.columnSpaceBasis)}`}
              />
              <h3>Row-space basis · nonzero RREF rows</h3>
              <MathText
                block
                expression={`\\mathcal B_{\\operatorname{Row}(A)}=${basisLatex(calculation.analysis.rowSpaceBasis)}`}
              />
              <h3>Null-space basis</h3>
              <MathText
                block
                expression={`\\mathcal B_{\\operatorname{Null}(A)}=${basisLatex(calculation.analysis.nullSpaceBasis)}`}
              />
              <p>
                {nullChecks.length
                  ? `Verified: ${nullChecks
                      .map(
                        (result, index) =>
                          `Av${index + 1} = (${result.map(numericToString).join(", ")})`,
                      )
                      .join("; ")}.`
                  : "There are no nonzero null-space basis directions to verify."}
              </p>
              <p>
                <strong>Columns:</strong>{" "}
                {calculation.analysis.oneToOne ? "independent" : "dependent"}.{" "}
                <strong>Rows:</strong>{" "}
                {calculation.analysis.rank === rowCount
                  ? "independent"
                  : "dependent"}
                . <strong>One-to-one:</strong>{" "}
                {calculation.analysis.oneToOne ? "yes" : "no"}.{" "}
                <strong>Onto R^{rowCount}:</strong>{" "}
                {calculation.analysis.onto ? "yes" : "no"}.{" "}
                <strong>Invertible:</strong>{" "}
                {rowCount === columnCount
                  ? calculation.analysis.invertible
                    ? "yes"
                    : "no"
                  : "not a square matrix"}
                .
              </p>
              {calculation.mode === "approximate" ? (
                <p role="status">
                  Tolerance {formatNumber(calculation.analysis.tolerance)}.{" "}
                  {calculation.analysis.toleranceSensitive
                    ? "This classification is tolerance-sensitive."
                    : "No pivot is currently near the tolerance boundary."}
                </p>
              ) : null}
            </>
          ) : (
            <p role="alert">{calculation.message}</p>
          )}
        </>
      }
      notice={
        <>
          <h2>{moduleCopy.copy.notice.title}</h2>
          <p>{moduleCopy.copy.notice.body}</p>
          {calculation.ok ? (
            <p>
              This example selects original column
              {calculation.analysis.pivotColumns.length === 1 ? " " : "s "}
              {calculation.analysis.pivotColumns
                .map((column) => column + 1)
                .join(", ") || "none"}
              .
            </p>
          ) : null}
        </>
      }
      mistake={
        <>
          <h2>{moduleCopy.copy.commonMistake.title}</h2>
          <p>{moduleCopy.copy.commonMistake.body}</p>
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
          questions={RANK_QUICK_CHECKS}
          selectionSalt="lavl:rank-and-pivots:v1"
          seed={1}
        />
      }
      description={description}
    />
  );
}
