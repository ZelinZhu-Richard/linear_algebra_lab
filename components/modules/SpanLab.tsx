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
import { SPAN_PRESETS } from "@/lib/content/presets";
import { SPAN_QUICK_CHECKS } from "@/lib/content/quick-checks";
import { SPAN_STORYBOARDS } from "@/lib/content/storyboards";
import type { SpanPreset, SpatialDimension } from "@/lib/content/types";
import {
  analyzeVectorSet,
  matrixColumn,
  multiplyMatrixVector,
  normalizeVector,
  numericToNumber,
  numericToString,
  testSpanMembership,
  type MathMatrix,
  type MathVector,
  type Numeric,
  type SpanMembership,
  type VectorSetAnalysis,
} from "@/lib/math";
import { decodeExample, encodeExample } from "@/lib/share/examples";
import {
  aggregateApproximationDetails,
  locateMatrixResults,
  type AggregatedApproximationDetails,
  type LocatedScalarResult,
} from "@/lib/ui/approximation-details";
import {
  parseMatrixInput,
  parseVectorInput,
  resizeMatrix,
} from "@/lib/ui/math-input";

type LearningMode = "explain" | "explore";

interface SpanExample {
  readonly dimension: SpatialDimension;
  readonly values: string[][];
  readonly targetEnabled: boolean;
  readonly target: readonly [string, string, string];
  readonly seed: number;
}

interface ValidSpanCalculation {
  readonly ok: true;
  readonly matrix: MathMatrix;
  readonly vectors: readonly MathVector[];
  readonly analysis: VectorSetAnalysis;
  readonly membership: SpanMembership | null;
  readonly target: MathVector | null;
  readonly mode: "exact" | "approximate";
  readonly message: string;
  readonly relationCheck: readonly Numeric[] | null;
  readonly approximationDetails: AggregatedApproximationDetails;
}

interface InvalidSpanCalculation {
  readonly ok: false;
  readonly mode: "invalid";
  readonly message: string;
}

type SpanCalculation = ValidSpanCalculation | InvalidSpanCalculation;

const moduleCopy = MODULE_BY_ID["span-basis-independence"];
const defaultPreset = SPAN_PRESETS.find(
  ({ id }) => id === "target-inside-span",
)!;
const defaultStoryboard = SPAN_STORYBOARDS.find(
  ({ id }) => id === "span-two-vectors-in-2d",
)!;
const storyboardPresetIds: Readonly<Record<string, string>> = {
  "span-span-of-one-vector": "one-vector-r3",
  "span-two-vectors-in-2d": "target-inside-span",
  "span-two-vectors-in-3d": "plane-pair-r3",
  "span-redundancy-and-basis": "redundant-spanning-r2",
  "span-independence": "independent-pair-r2",
};
const presetStoryboardIds: Readonly<Record<string, string>> = {
  "independent-pair-r2": "span-independence",
  "collinear-pair-r2": "span-span-of-one-vector",
  "redundant-spanning-r2": "span-redundancy-and-basis",
  "one-vector-r3": "span-span-of-one-vector",
  "plane-pair-r3": "span-two-vectors-in-3d",
  "basis-r3": "span-independence",
  "dependent-triple-r3": "span-redundancy-and-basis",
  "contains-zero": "span-redundancy-and-basis",
  "target-inside-span": "span-two-vectors-in-2d",
  "target-outside-span": "span-two-vectors-in-2d",
};
const vectorCounts = [1, 2, 3, 4] as const;

function paddedTarget(
  values?: readonly string[],
): readonly [string, string, string] {
  return [values?.[0] ?? "0", values?.[1] ?? "0", values?.[2] ?? "0"];
}

function matrixFromPreset(preset: SpanPreset): string[][] {
  return Array.from({ length: preset.dimension }, (_, row) =>
    preset.vectors.map((vector) => vector.components[row] ?? "0"),
  );
}

function exampleFromPreset(preset: SpanPreset, seed = 347): SpanExample {
  return {
    dimension: preset.dimension,
    values: matrixFromPreset(preset),
    targetEnabled: Boolean(preset.target),
    target: paddedTarget(preset.target),
    seed,
  };
}

function normalizeSeed(seed: number): number {
  return Number.isFinite(seed) ? Math.trunc(seed) : 347;
}

/** Fixed-seed generation makes a random vector set replayable and shareable. */
export function generateSeededSpanMatrix(
  seed: number,
  dimension: SpatialDimension,
  vectorCount: number,
): string[][] {
  let state = (normalizeSeed(seed) ^ 0x85ebca6b) >>> 0;
  const next = () => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return state / 0x1_0000_0000;
  };
  const matrix = Array.from({ length: dimension }, () =>
    Array.from({ length: vectorCount }, () =>
      String(Math.floor(next() * 7) - 3),
    ),
  );
  if (matrix.flat().every((entry) => entry === "0")) matrix[0][0] = "1";
  return matrix;
}

function isSpanExample(value: unknown): value is SpanExample {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<SpanExample>;
  if (
    (candidate.dimension !== 2 && candidate.dimension !== 3) ||
    !Array.isArray(candidate.values) ||
    candidate.values.length !== candidate.dimension
  ) {
    return false;
  }
  const columns = candidate.values[0]?.length ?? 0;
  return (
    columns >= 1 &&
    columns <= 4 &&
    candidate.values.every(
      (row) =>
        Array.isArray(row) &&
        row.length === columns &&
        row.every((entry) => typeof entry === "string"),
    ) &&
    typeof candidate.targetEnabled === "boolean" &&
    Array.isArray(candidate.target) &&
    candidate.target.length === 3 &&
    candidate.target.every((entry) => typeof entry === "string") &&
    typeof candidate.seed === "number" &&
    Number.isFinite(candidate.seed)
  );
}

function sharedSpanExampleFromLocation(): SpanExample | null {
  if (typeof window === "undefined") return null;
  const encoded = new URLSearchParams(window.location.search).get("example");
  if (!encoded) return null;
  const shared = decodeExample<unknown>(encoded, "span");
  return isSpanExample(shared) ? shared : null;
}

function calculateSpan(example: SpanExample): SpanCalculation {
  const parsed = parseMatrixInput(example.values);
  if (!parsed.matrix) {
    return { ok: false, mode: "invalid", message: parsed.message };
  }

  const parsedTarget = example.targetEnabled
    ? parseVectorInput(example.target.slice(0, example.dimension))
    : null;
  if (parsedTarget && !parsedTarget.vector) {
    return { ok: false, mode: "invalid", message: parsedTarget.message };
  }

  try {
    const vectors = Array.from(
      { length: example.values[0]?.length ?? 0 },
      (_, column) => matrixColumn(parsed.matrix!, column),
    );
    const analysis = analyzeVectorSet(vectors);
    const target = parsedTarget?.vector ?? null;
    const membership = target ? testSpanMembership(vectors, target) : null;
    const relationCheck = analysis.dependenceRelation
      ? multiplyMatrixVector(parsed.matrix, analysis.dependenceRelation)
      : null;
    const approximate =
      parsed.mode === "approximate" || parsedTarget?.mode === "approximate";
    const approximationEntries: LocatedScalarResult[] = [
      ...locateMatrixResults(parsed.entries, "Vector columns"),
      ...(parsedTarget?.entries.map((result, index) => ({
        location: `Target ${["x", "y", "z"][index]} component`,
        result,
      })) ?? []),
    ];

    return {
      ok: true,
      matrix: parsed.matrix,
      vectors,
      analysis,
      membership,
      target,
      mode: approximate ? "approximate" : "exact",
      message: approximate
        ? "Approximate values use the documented scale-aware tolerance."
        : "Exact rational arithmetic",
      relationCheck,
      approximationDetails: aggregateApproximationDetails(approximationEntries),
    };
  } catch (error) {
    return {
      ok: false,
      mode: "invalid",
      message:
        error instanceof Error ? error.message : "Check the vector entries.",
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

function coefficientRelationLatex(relation: readonly Numeric[]): string {
  const terms = relation.map((coefficient, index) => {
    const value = numericToString(coefficient);
    const negative = value.startsWith("-");
    const magnitude = negative ? value.slice(1) : value;
    const coefficientText = magnitude === "1" ? "" : magnitude;
    const term = `${coefficientText}v_${index + 1}`;
    if (index === 0) return negative ? `-${term}` : term;
    return negative ? `-${term}` : `+${term}`;
  });
  return `${terms.join("")}=0`;
}

function formatCoordinate(value: number): string {
  const rounded = Math.abs(value) < 1e-10 ? 0 : Number(value.toFixed(3));
  return String(rounded);
}

function spanDescription(analysis: VectorSetAnalysis): string {
  if (analysis.rank === 0) return "The span contains only the origin.";
  if (analysis.rank === 1) return "The span is a line through the origin.";
  if (analysis.ambientDimension === 2) return "The span is all of R².";
  if (analysis.rank === 2)
    return "The span is a plane through the origin in R³.";
  return "The span is all of R³.";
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

export function SpanLab() {
  const [mode, setMode] = useState<LearningMode>("explain");
  const [example, setExample] = useState<SpanExample>(() =>
    exampleFromPreset(defaultPreset),
  );
  const [presetId, setPresetId] = useState<string | null>(defaultPreset.id);
  const [storyboardId, setStoryboardId] = useState<string>(
    defaultStoryboard.id,
  );
  const [shareStatus, setShareStatus] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const shared = sharedSpanExampleFromLocation();
      if (!shared) return;
      setExample(shared);
      setPresetId(null);
      setShareStatus("Loaded the shared example.");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const storyboard =
    SPAN_STORYBOARDS.find(({ id }) => id === storyboardId) ?? defaultStoryboard;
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
  const calculation = useMemo(() => calculateSpan(example), [example]);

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
  const vectorCount = example.values[0]?.length ?? 1;

  const applyPreset = (preset: SpanPreset) => {
    setExample((current) => exampleFromPreset(preset, current.seed));
    setPresetId(preset.id);
    setStoryboardId(presetStoryboardIds[preset.id] ?? defaultStoryboard.id);
    setShareStatus("");
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const selectStoryboard = (nextStoryboardId: string) => {
    const nextPresetId = storyboardPresetIds[nextStoryboardId];
    const nextPreset = SPAN_PRESETS.find(({ id }) => id === nextPresetId);
    setStoryboardId(nextStoryboardId);
    if (nextPreset) {
      setExample((current) => exampleFromPreset(nextPreset, current.seed));
      setPresetId(nextPreset.id);
    }
    setShareStatus("");
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const setDimension = (dimension: SpatialDimension) => {
    setExample((current) => ({
      ...current,
      dimension,
      values: resizeMatrix(current.values, dimension, vectorCount),
    }));
    setPresetId(null);
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const setVectorCount = (count: number) => {
    setExample((current) => ({
      ...current,
      values: resizeMatrix(current.values, current.dimension, count),
    }));
    setPresetId(null);
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const setValues = (values: string[][]) => {
    setExample((current) => ({ ...current, values }));
    setPresetId(null);
  };

  const setTargetComponent = (index: number, value: string) => {
    setExample((current) => ({
      ...current,
      target: current.target.map((entry, position) =>
        position === index ? value : entry,
      ) as unknown as readonly [string, string, string],
    }));
    setPresetId(null);
  };

  const dragVector = (index: number, vector: { x: number; y: number }) => {
    if (mode !== "explore") return;
    if (index < vectorCount) {
      setExample((current) => ({
        ...current,
        values: current.values.map((row, rowIndex) =>
          row.map((entry, columnIndex) =>
            columnIndex === index
              ? rowIndex === 0
                ? formatCoordinate(vector.x)
                : formatCoordinate(vector.y)
              : entry,
          ),
        ),
      }));
    } else if (example.targetEnabled) {
      setTargetComponent(0, formatCoordinate(vector.x));
      setTargetComponent(1, formatCoordinate(vector.y));
    }
    setPresetId(null);
  };

  const generateRandom = () => {
    setExample((current) => ({
      ...current,
      values: generateSeededSpanMatrix(
        current.seed,
        current.dimension,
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
    setExample(exampleFromPreset(defaultPreset));
    setPresetId(defaultPreset.id);
    setShareStatus("");
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const share = async () => {
    const url = new URL(window.location.href);
    try {
      url.searchParams.set("example", encodeExample("span", example));
    } catch {
      setShareStatus(
        "This example is too large for a share link. Shorten its entries or use fewer vectors.",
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

  const vectorNumbers = calculation.ok
    ? calculation.vectors.map((vector) => vector.map(numericToNumber))
    : [];
  const targetNumbers =
    calculation.ok && calculation.target
      ? calculation.target.map(numericToNumber)
      : null;

  const visibleVectorEntries = vectorNumbers
    .map((vector, index) => ({ vector, index }))
    .filter(({ index }) => {
      if (mode === "explore") return true;
      if (
        storyboard.id === "span-two-vectors-in-2d" &&
        sampledCheckpointPosition < 1.5
      ) {
        return index === 0;
      }
      if (
        storyboard.id === "span-redundancy-and-basis" &&
        sampledCheckpointPosition >= 2
      ) {
        return calculation.ok
          ? !calculation.analysis.redundantColumns.includes(index)
          : true;
      }
      return true;
    });
  const targetVisible =
    mode === "explore" ||
    (storyboard.id === "span-span-of-one-vector"
      ? sampledCheckpointPosition >= 4.5
      : storyboard.id === "span-two-vectors-in-3d"
        ? sampledCheckpointPosition >= 3.5
        : true);
  const displayedSpanDimension = calculation.ok
    ? mode === "explore"
      ? calculation.analysis.spanDimension
      : storyboard.id === "span-two-vectors-in-2d" &&
          sampledCheckpointPosition < 1.5
        ? 1
        : storyboard.id === "span-span-of-one-vector" &&
            sampledCheckpointPosition < 0.5
          ? 0
          : calculation.analysis.spanDimension
    : 0;
  const subspaceRevealProgress =
    mode === "explore"
      ? 1
      : storyboard.id === "span-two-vectors-in-3d"
        ? clamp01(sampledCheckpointPosition - 1)
        : storyboard.id === "span-span-of-one-vector"
          ? clamp01((sampledCheckpointPosition - 1) / 2)
          : clamp01(storyboardSample.frame.progress * 2);

  const vectors2D: Vector2D[] = calculation.ok
    ? [
        ...visibleVectorEntries.map(({ vector, index }) => ({
          x: vector[0],
          y: vector[1],
          label: `v${index + 1}`,
          role: calculation.analysis.pivotColumns.includes(index)
            ? index === calculation.analysis.pivotColumns[0]
              ? ("original" as const)
              : ("secondary" as const)
            : ("redundant" as const),
        })),
        ...(targetNumbers && targetVisible
          ? [
              {
                x: targetNumbers[0],
                y: targetNumbers[1],
                label: "target b",
                role: "target" as const,
                dashed: !calculation.membership?.belongs,
              },
            ]
          : []),
      ]
    : [];

  const vectors3D = calculation.ok
    ? [
        ...visibleVectorEntries.map(({ vector, index }) => ({
          value: [vector[0], vector[1], vector[2]] as [number, number, number],
          label: `v${index + 1}`,
          color: calculation.analysis.pivotColumns.includes(index)
            ? (["#44d6bf", "#a991ff", "#f3c759"][
                calculation.analysis.pivotColumns.indexOf(index)
              ] ?? "#44d6bf")
            : "#91a0a4",
        })),
        ...(targetNumbers && targetVisible
          ? [
              {
                value: [
                  targetNumbers[0],
                  targetNumbers[1],
                  targetNumbers[2],
                ] as [number, number, number],
                label: "target b",
                color: calculation.membership?.belongs ? "#f3c759" : "#ff7d61",
              },
            ]
          : []),
      ]
    : [];

  const spanPlanePatches =
    calculation.ok &&
    example.dimension === 3 &&
    calculation.analysis.spanDimension === 2 &&
    calculation.analysis.basisVectors.length >= 2
      ? [
          {
            basis: [
              unitNumericTuple3(calculation.analysis.basisVectors[0]),
              unitNumericTuple3(calculation.analysis.basisVectors[1]),
            ] as const,
            extent: 2.25 + subspaceRevealProgress * 1.5,
            color: "#44d6bf",
            opacity: 0.05 + subspaceRevealProgress * 0.16,
            label: "Span plane · two independent directions",
          },
        ]
      : [];
  const spanLineSubspaces =
    calculation.ok &&
    example.dimension === 3 &&
    calculation.analysis.spanDimension === 1 &&
    calculation.analysis.basisVectors[0]
      ? [
          {
            direction: unitNumericTuple3(calculation.analysis.basisVectors[0]),
            extent: 1.5 + subspaceRevealProgress * 2.5,
            color: "#a991ff",
            opacity: 0.18 + subspaceRevealProgress * 0.68,
            label: "Span line · one independent direction",
          },
        ]
      : [];

  const statusClass = calculation.ok
    ? calculation.mode === "approximate"
      ? "input-status input-status--approx"
      : "input-status"
    : "input-status input-status--error";

  const description = calculation.ok
    ? `${spanDescription(calculation.analysis)} ${
        calculation.membership
          ? calculation.membership.belongs
            ? "The target belongs to the span and has an exact displayed reconstruction when all inputs are exact."
            : "The target is outside the span; no nearest-vector approximation is substituted."
          : "No target is currently enabled."
      } Storyboard position ${sampledCheckpointPosition.toFixed(2)} uses visual cue ${storyboardSample.targetVisualCue} and camera cue ${storyboardSample.cameraCue}. ${storyboardSample.frame.reducedMotion ? storyboardSample.checkpoint.reducedMotion : (storyboardSample.frame.caption?.text ?? storyboardSample.checkpoint.caption)}`
    : `The span scene is waiting for valid entries. ${calculation.message}`;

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
            <h2>Ambient space and vector count</h2>
            <div
              className="segmented"
              role="group"
              aria-label="Ambient dimension"
            >
              {[2, 3].map((dimension) => (
                <button
                  key={dimension}
                  type="button"
                  className={example.dimension === dimension ? "active" : ""}
                  aria-pressed={example.dimension === dimension}
                  onClick={() => setDimension(dimension as SpatialDimension)}
                >
                  R{dimension === 2 ? "²" : "³"}
                </button>
              ))}
            </div>
            <label className="control-field">
              Number of vectors
              <select
                aria-label="Number of vectors"
                value={vectorCount}
                onChange={(event) => setVectorCount(Number(event.target.value))}
              >
                {vectorCounts.map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Columns are v₁ through v{vectorCount}. The same example remains
              active in Explain and Explore.
            </p>
          </section>

          <section className="control-section">
            <h2>Vector columns</h2>
            <MatrixEditor
              values={example.values}
              onChange={setValues}
              label="Vector columns"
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
            <h2>Optional target</h2>
            <label className="check-label">
              <input
                type="checkbox"
                checked={example.targetEnabled}
                onChange={(event) =>
                  setExample((current) => ({
                    ...current,
                    targetEnabled: event.target.checked,
                  }))
                }
              />
              Test whether b belongs to the span
            </label>
            {example.targetEnabled ? (
              <div
                className={`control-row ${example.dimension === 3 ? "control-row--three" : ""}`}
              >
                {example.target
                  .slice(0, example.dimension)
                  .map((value, index) => (
                    <label className="control-field" key={index}>
                      b{index + 1}
                      <input
                        aria-label={`Target component ${index + 1}`}
                        data-math-context="vector"
                        maxLength={96}
                        value={value}
                        onChange={(event) =>
                          setTargetComponent(index, event.target.value)
                        }
                      />
                    </label>
                  ))}
              </div>
            ) : null}
          </section>

          <section className="control-section">
            <h2>Reproducible random set</h2>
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
              Generate vectors
            </button>
          </section>

          <section className="control-section">
            <h2>Explain scene</h2>
            <label className="control-field">
              Storyboard
              <select
                aria-label="Span storyboard"
                value={storyboard.id}
                onChange={(event) => selectStoryboard(event.target.value)}
              >
                {SPAN_STORYBOARDS.map((scene) => (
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
              {SPAN_PRESETS.map((preset) => (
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
          className="storyboard-scene"
          data-storyboard-position={sampledCheckpointPosition.toFixed(3)}
          data-transition-progress={storyboardSample.transitionProgress.toFixed(
            3,
          )}
          data-visual-cue={storyboardSample.targetVisualCue}
          data-camera-cue={storyboardSample.cameraCue}
        >
          {calculation.ok ? (
            example.dimension === 2 ? (
              <CoordinatePlane
                vectors={vectors2D}
                showComponents={false}
                spanDimension={Math.min(2, displayedSpanDimension) as 0 | 1 | 2}
                onVectorChange={mode === "explore" ? dragVector : undefined}
              />
            ) : (
              <LazyVectorScene3D
                vectors={vectors3D}
                planePatches={spanPlanePatches}
                lineSubspaces={spanLineSubspaces}
                description={description}
                resetKey={`${presetId ?? "custom"}-${storyboardSample.cameraCue}`}
              />
            )
          ) : (
            <div className="webgl-fallback">
              <strong>Vector input needs attention.</strong>
              <p>{calculation.message}</p>
            </div>
          )}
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
          <h2>Reachable directions and essential columns</h2>
          <p>{moduleCopy.copy.algebraSummary}</p>
          {calculation.ok ? (
            <>
              <p>
                <strong>Rank / span dimension:</strong>{" "}
                {calculation.analysis.rank}. <strong>Independent:</strong>{" "}
                {calculation.analysis.independent ? "yes" : "no"}.{" "}
                <strong>Spans R{example.dimension === 2 ? "²" : "³"}:</strong>{" "}
                {calculation.analysis.spansAmbientSpace ? "yes" : "no"}.{" "}
                <strong>Basis for the ambient space:</strong>{" "}
                {calculation.analysis.isBasisForAmbientSpace ? "yes" : "no"}.
              </p>
              <p>
                <strong>Pivot columns:</strong>{" "}
                {calculation.analysis.pivotColumns
                  .map((column) => column + 1)
                  .join(", ") || "none"}
                . <strong>Redundant vectors:</strong>{" "}
                {calculation.analysis.redundantColumns.length
                  ? calculation.analysis.redundantColumns
                      .map((column) => `v${column + 1}`)
                      .join(", ")
                  : "none"}
                .
              </p>
              <MatrixDisplay
                matrix={calculation.matrix}
                label="Input vectors assembled as matrix columns"
              />
              <MathText
                block
                expression={`\\mathcal B=${basisLatex(calculation.analysis.basisVectors)}`}
                label="Basis selected from the original vectors"
              />
              {calculation.analysis.dependenceRelation ? (
                <>
                  <h3>Verified dependence relation</h3>
                  <MathText
                    block
                    expression={coefficientRelationLatex(
                      calculation.analysis.dependenceRelation,
                    )}
                  />
                  <p>
                    Verification: A c = (
                    {calculation.relationCheck?.map(numericToString).join(", ")}
                    ).
                  </p>
                </>
              ) : (
                <p>
                  The only coefficient vector satisfying Ac = 0 is the zero
                  vector, so this set is independent.
                </p>
              )}
              {calculation.membership && calculation.target ? (
                calculation.membership.belongs ? (
                  <>
                    <h3>Target reconstruction</h3>
                    <MathText
                      block
                      expression={`b=${vectorLatex(calculation.target)}\\in\\operatorname{span}\\{v_1,\\ldots,v_${vectorCount}\\}`}
                    />
                    <p>
                      Coefficients: (
                      {calculation.membership.coefficients
                        ?.map(numericToString)
                        .join(", ")}
                      ). Reconstructed b = (
                      {calculation.membership.reconstruction
                        ?.map(numericToString)
                        .join(", ")}
                      ).
                    </p>
                    {calculation.membership.solutionDirections.length ? (
                      <p>
                        The coefficients are not unique: the coefficient
                        solution has{" "}
                        {calculation.membership.solutionDirections.length} free
                        direction
                        {calculation.membership.solutionDirections.length === 1
                          ? ""
                          : "s"}
                        .
                      </p>
                    ) : null}
                  </>
                ) : (
                  <>
                    <h3>Target outside the span</h3>
                    <MathText
                      block
                      expression={`b=${vectorLatex(calculation.target)}\\notin\\operatorname{Col}(A)`}
                    />
                    <p>
                      {calculation.mode === "exact"
                        ? "The exact system Ac = b is inconsistent."
                        : "Under the documented tolerance, Ac = b is inconsistent."}{" "}
                      No least-squares or nearest-vector result is presented as
                      membership.
                    </p>
                  </>
                )
              ) : null}
              {calculation.mode === "approximate" ? (
                <p role="status">
                  This classification depends on the documented scale-aware
                  tolerance and is labeled approximate.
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
            <p>{spanDescription(calculation.analysis)}</p>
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
          questions={SPAN_QUICK_CHECKS}
          selectionSalt="lavl:span-basis-independence:v1"
          seed={14}
        />
      }
      description={description}
    />
  );
}
