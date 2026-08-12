"use client";

import { useEffect, useMemo, useState } from "react";

import { LessonFrame } from "@/components/lesson/LessonFrame";
import { PracticeCheck } from "@/components/lesson/PracticeCheck";
import { StoryboardCaption } from "@/components/lesson/StoryboardCaption";
import { TimelineControls } from "@/components/lesson/TimelineControls";
import { useTimelinePlayback } from "@/components/lesson/useTimelinePlayback";
import { MathText } from "@/components/math/MathText";
import { ApproximationDetails } from "@/components/math-input/ApproximationDetails";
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
import { VECTOR_PRESETS } from "@/lib/content/presets";
import { VECTOR_QUICK_CHECKS } from "@/lib/content/quick-checks";
import { VECTOR_STORYBOARDS } from "@/lib/content/storyboards";
import type { SpatialDimension, VectorPreset } from "@/lib/content/types";
import {
  addVectors,
  linearCombination,
  normalizeVector,
  numericEquals,
  numericToNumber,
  numericToString,
  Rational,
  subtractVectors,
  testSpanMembership,
  vectorMagnitude,
  type Numeric,
} from "@/lib/math";
import { parseScalar } from "@/lib/parsing";
import { decodeExample, encodeExample } from "@/lib/share/examples";
import {
  aggregateApproximationDetails,
  type AggregatedApproximationDetails,
  type LocatedScalarResult,
} from "@/lib/ui/approximation-details";

type LearningMode = "explain" | "explore";

interface EditableVector {
  readonly label: string;
  readonly components: readonly [string, string, string];
}

interface VectorExample {
  readonly dimension: SpatialDimension;
  readonly vectors: readonly EditableVector[];
  readonly coefficients: readonly string[];
  readonly target?: readonly [string, string, string];
}

interface ParsedValues {
  readonly values: readonly Numeric[];
  readonly exact: boolean;
  readonly entries: readonly LocatedScalarResult[];
}

interface VectorCalculation {
  readonly ok: true;
  readonly exact: boolean;
  readonly vectors: readonly (readonly Numeric[])[];
  readonly vectorNumbers: readonly (readonly number[])[];
  readonly coefficients: readonly Numeric[];
  readonly result: readonly Numeric[];
  readonly resultNumbers: readonly number[];
  readonly magnitudes: readonly number[];
  readonly target?: readonly Numeric[];
  readonly targetNumbers?: readonly number[];
  readonly approximationDetails: AggregatedApproximationDetails;
}

interface InvalidVectorCalculation {
  readonly ok: false;
  readonly error: string;
}

function isZeroVector(vector: readonly Numeric[]): boolean {
  const exact = vector.every((value) => value instanceof Rational);
  return exact
    ? vector.every((value) => (value as Rational).isZero())
    : vector.every((value) => numericEquals(value, 0));
}

const moduleCopy = MODULE_BY_ID.vectors;
const defaultStoryboard = VECTOR_STORYBOARDS.find(
  ({ id }) => id === "vector-linear-combination",
)!;
const defaultPreset = VECTOR_PRESETS.find(
  ({ id }) => id === "target-linear-combination",
)!;

function padComponents(
  values: readonly string[],
): readonly [string, string, string] {
  return [values[0] ?? "0", values[1] ?? "0", values[2] ?? "0"];
}

function exampleFromPreset(preset: VectorPreset): VectorExample {
  return {
    dimension: preset.dimension,
    vectors: preset.vectors.map((vector) => ({
      label: vector.label,
      components: padComponents(vector.components),
    })),
    coefficients: [...preset.coefficients],
    target: preset.target ? padComponents(preset.target) : undefined,
  };
}

function isVectorExample(value: unknown): value is VectorExample {
  if (value === null || typeof value !== "object") return false;
  const candidate = value as Partial<VectorExample>;
  return (
    (candidate.dimension === 2 || candidate.dimension === 3) &&
    Array.isArray(candidate.vectors) &&
    candidate.vectors.length >= 1 &&
    candidate.vectors.length <= 3 &&
    candidate.vectors.every(
      (vector) =>
        typeof vector?.label === "string" &&
        Array.isArray(vector.components) &&
        vector.components.length === 3 &&
        vector.components.every((entry: unknown) => typeof entry === "string"),
    ) &&
    Array.isArray(candidate.coefficients) &&
    candidate.coefficients.length === candidate.vectors.length &&
    candidate.coefficients.every((entry) => typeof entry === "string") &&
    (candidate.target === undefined ||
      (Array.isArray(candidate.target) &&
        candidate.target.length === 3 &&
        candidate.target.every((entry) => typeof entry === "string")))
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

function calculateVectorExample(
  example: VectorExample,
): VectorCalculation | InvalidVectorCalculation {
  try {
    const dimension = example.dimension;
    let exact = true;
    const approximationEntries: LocatedScalarResult[] = [];
    const vectors = example.vectors.map((vector) => {
      const parsed = parseValues(
        vector.components.slice(0, dimension),
        vector.label,
        (index) => `${vector.label} ${["x", "y", "z"][index]} component`,
      );
      exact &&= parsed.exact;
      approximationEntries.push(...parsed.entries);
      return parsed.values;
    });
    const coefficients = parseValues(
      example.coefficients,
      "Coefficient",
      (index) => `Coefficient c${index + 1}`,
    );
    exact &&= coefficients.exact;
    approximationEntries.push(...coefficients.entries);
    const result = linearCombination(coefficients.values, vectors);
    const target = example.target
      ? parseValues(
          example.target.slice(0, dimension),
          "Target",
          (index) => `Target ${["x", "y", "z"][index]} component`,
        )
      : undefined;
    exact &&= target?.exact ?? true;
    if (target) approximationEntries.push(...target.entries);

    return {
      ok: true,
      exact,
      vectors,
      vectorNumbers: vectors.map((vector) => vector.map(numericToNumber)),
      coefficients: coefficients.values,
      result,
      resultNumbers: result.map(numericToNumber),
      magnitudes: vectors.map(vectorMagnitude),
      target: target?.values,
      targetNumbers: target?.values.map(numericToNumber),
      approximationDetails: aggregateApproximationDetails(approximationEntries),
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Check the vector entries.",
    };
  }
}

function vectorLatex(values: readonly Numeric[]): string {
  return `\\begin{bmatrix}${values.map(numericToString).join("\\\\")}\\end{bmatrix}`;
}

function formatLinearCombinationText(
  coefficients: readonly Numeric[],
  labels: readonly string[],
): string {
  const terms = coefficients.flatMap((coefficient, index) => {
    if (numericToNumber(coefficient) === 0) return [];

    const serialized = numericToString(coefficient);
    const negative = serialized.startsWith("-");
    const magnitude = negative ? serialized.slice(1) : serialized;
    const label = labels[index] ?? `v${index + 1}`;
    const term = magnitude === "1" ? label : `${magnitude}${label}`;
    return [{ negative, term }];
  });

  if (terms.length === 0) return "0";
  return terms
    .map(({ negative, term }, index) => {
      if (index === 0) return negative ? `−${term}` : term;
      return negative ? ` − ${term}` : ` + ${term}`;
    })
    .join("");
}

function exampleForStoryboard(storyboardId: string): VectorExample {
  if (storyboardId === "vector-what-is-a-vector") {
    return {
      dimension: 2,
      vectors: [{ label: "v", components: ["3", "2", "0"] }],
      coefficients: ["1"],
    };
  }
  if (storyboardId === "vector-scalar-multiplication") {
    return {
      dimension: 2,
      vectors: [{ label: "v", components: ["2", "1", "0"] }],
      coefficients: ["1"],
    };
  }
  if (storyboardId === "vector-addition") {
    return exampleFromPreset(
      VECTOR_PRESETS.find(({ id }) => id === "parallelogram-addition")!,
    );
  }
  return exampleFromPreset(defaultPreset);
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

function sampleNumericStages(values: readonly number[], position: number) {
  const boundedPosition = clamp(position, 0, values.length - 1);
  const left = Math.floor(boundedPosition);
  const right = Math.min(values.length - 1, Math.ceil(boundedPosition));
  const progress = boundedPosition - left;
  return values[left] + (values[right] - values[left]) * progress;
}

export function VectorLab() {
  const [mode, setMode] = useState<LearningMode>("explain");
  const [storyboardId, setStoryboardId] = useState(defaultStoryboard.id);
  const [example, setExample] = useState<VectorExample>(() =>
    exampleFromPreset(defaultPreset),
  );
  const [presetId, setPresetId] = useState<string | null>(defaultPreset.id);
  const [shareStatus, setShareStatus] = useState("");
  const storyboard =
    VECTOR_STORYBOARDS.find(({ id }) => id === storyboardId) ??
    defaultStoryboard;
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
  const calculation = useMemo(() => calculateVectorExample(example), [example]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const encoded = new URLSearchParams(window.location.search).get(
        "example",
      );
      if (!encoded) return;
      const shared = decodeExample<unknown>(encoded, "vectors");
      if (isVectorExample(shared)) {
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
  const activeCheckpoint = storyboardSample.checkpoint;
  const scenePosition =
    storyboardSample.frame.objects.scene?.checkpointPosition ?? 0;

  const selectStoryboard = (nextStoryboardId: string) => {
    const nextStoryboard = VECTOR_STORYBOARDS.find(
      ({ id }) => id === nextStoryboardId,
    );
    if (!nextStoryboard) return;
    const nextExample = exampleForStoryboard(nextStoryboard.id);
    setStoryboardId(nextStoryboard.id);
    setExample(nextExample);
    setPresetId(
      nextStoryboard.id === defaultStoryboard.id
        ? defaultPreset.id
        : nextStoryboard.id === "vector-addition"
          ? "parallelogram-addition"
          : null,
    );
    setMode("explain");
    playback.setTime(0);
    playback.setPlaying(false);
    setShareStatus("");
  };

  const applyPreset = (preset: VectorPreset) => {
    setExample(exampleFromPreset(preset));
    setPresetId(preset.id);
    playback.setTime(0);
    playback.setPlaying(false);
    setShareStatus("");
  };

  const setDimension = (dimension: SpatialDimension) => {
    setExample((current) => ({ ...current, dimension }));
    setPresetId(null);
    playback.setTime(0);
    playback.setPlaying(false);
  };

  const updateComponent = (
    vectorIndex: number,
    componentIndex: number,
    value: string,
  ) => {
    setExample((current) => ({
      ...current,
      vectors: current.vectors.map((vector, index) =>
        index === vectorIndex
          ? {
              ...vector,
              components: vector.components.map((component, position) =>
                position === componentIndex ? value : component,
              ) as unknown as readonly [string, string, string],
            }
          : vector,
      ),
    }));
    setPresetId(null);
  };

  const updateCoefficient = (coefficientIndex: number, value: string) => {
    setExample((current) => ({
      ...current,
      coefficients: current.coefficients.map((coefficient, index) =>
        index === coefficientIndex ? value : coefficient,
      ),
    }));
    setPresetId(null);
  };

  const dragVector = (index: number, vector: { x: number; y: number }) => {
    if (mode !== "explore" || index >= example.vectors.length) return;
    updateComponent(index, 0, formatCoordinate(vector.x));
    updateComponent(index, 1, formatCoordinate(vector.y));
  };

  const reset = () => {
    applyPreset(defaultPreset);
    setStoryboardId(defaultStoryboard.id);
    setMode("explain");
  };

  const share = async () => {
    let payload: string;
    try {
      payload = encodeExample("vectors", example);
    } catch {
      setShareStatus(
        "This example is too large for a share link. Shorten its entries or use fewer vectors.",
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

  const scalarStoryboard = storyboard.id === "vector-scalar-multiplication";
  const scalarFactor = calculation.ok
    ? scalarStoryboard
      ? sampleNumericStages(
          [1, 2, 0.5, -1, numericToNumber(calculation.coefficients[0]), 0],
          scenePosition,
        )
      : null
    : null;
  const explanationScaledVectors = calculation.ok
    ? scalarStoryboard
      ? scenePosition <= 0
        ? []
        : [
            calculation.vectorNumbers[0].map(
              (entry) => entry * (scalarFactor ?? 1),
            ),
          ]
      : calculation.vectorNumbers.flatMap((vector, index) => {
          const reveal = clamp(scenePosition - index, 0, 1);
          return reveal <= 0
            ? []
            : [
                vector.map(
                  (entry) =>
                    entry *
                    numericToNumber(calculation.coefficients[index]) *
                    reveal,
                ),
              ];
        })
    : [];
  const resultRevealIndex =
    storyboard.id === "vector-addition"
      ? 2
      : storyboard.id === "vector-linear-combination"
        ? 4
        : Number.POSITIVE_INFINITY;
  const resultRevealProgress =
    mode === "explore"
      ? 1
      : Number.isFinite(resultRevealIndex)
        ? clamp(scenePosition - (resultRevealIndex - 1), 0, 1)
        : 0;
  const sourceVectorScale =
    mode === "explain" && storyboard.id === "vector-what-is-a-vector"
      ? clamp(scenePosition, 0, 1)
      : 1;
  const showZeroVector =
    mode === "explain" &&
    (storyboardSample.visualCue === "vector.contrast-zero-vector" ||
      (storyboardSample.targetVisualCue === "vector.contrast-zero-vector" &&
        storyboardSample.transitionProgress >= 0.5));

  const vector2D: Vector2D[] = calculation.ok
    ? [
        ...calculation.vectorNumbers.map((vector, index) => ({
          x: vector[0] * sourceVectorScale,
          y: vector[1] * sourceVectorScale,
          label: example.vectors[index].label,
          role: (index === 0
            ? "original"
            : index === 1
              ? "secondary"
              : "redundant") as Vector2D["role"],
        })),
        ...(mode === "explain"
          ? explanationScaledVectors.map((vector, index) => ({
              x: vector[0],
              y: vector[1],
              label: `c${index + 1}${example.vectors[index].label}`,
              role: "result" as const,
              dashed: true,
            }))
          : []),
        ...(resultRevealProgress > 0
          ? [
              {
                x: calculation.resultNumbers[0] * resultRevealProgress,
                y: calculation.resultNumbers[1] * resultRevealProgress,
                label: "result",
                role: "result" as const,
              },
            ]
          : []),
        ...(calculation.targetNumbers &&
        (mode === "explore" || storyboard.id === "vector-linear-combination")
          ? [
              {
                x: calculation.targetNumbers[0],
                y: calculation.targetNumbers[1],
                label: "target b",
                role: "result" as const,
                dashed: true,
              },
            ]
          : []),
        ...(showZeroVector
          ? [
              {
                x: 0,
                y: 0,
                label: "0",
                role: "redundant" as const,
              },
            ]
          : []),
      ]
    : [];

  const vectors3D = calculation.ok
    ? [
        ...calculation.vectorNumbers.map((vector, index) => ({
          value: [
            vector[0] * sourceVectorScale,
            vector[1] * sourceVectorScale,
            vector[2] * sourceVectorScale,
          ] as [number, number, number],
          label: example.vectors[index].label,
          color: ["#44d6bf", "#a991ff", "#f3c759"][index] ?? "#91a0a4",
        })),
        ...(mode === "explain"
          ? explanationScaledVectors.map((vector, index) => ({
              value: [vector[0], vector[1], vector[2]] as [
                number,
                number,
                number,
              ],
              label: `c${index + 1}${example.vectors[index].label}`,
              color: "#ff7d61",
            }))
          : []),
        ...(resultRevealProgress > 0
          ? [
              {
                value: [
                  calculation.resultNumbers[0] * resultRevealProgress,
                  calculation.resultNumbers[1] * resultRevealProgress,
                  calculation.resultNumbers[2] * resultRevealProgress,
                ] as [number, number, number],
                label: "result",
                color: "#ff7d61",
              },
            ]
          : []),
        ...(showZeroVector
          ? [
              {
                value: [0, 0, 0] as [number, number, number],
                label: "0",
                color: "#91a0a4",
              },
            ]
          : []),
      ]
    : [];

  const allUnitCoefficients =
    calculation.ok &&
    calculation.coefficients.length === 2 &&
    calculation.coefficients.every((coefficient) =>
      numericEquals(coefficient, Rational.ONE),
    );

  const vectorDetails = calculation.ok
    ? calculation.vectors.map((vector) => ({
        magnitude: vectorMagnitude(vector),
        normalized: isZeroVector(vector) ? null : normalizeVector(vector),
      }))
    : [];
  const pairwise =
    calculation.ok && calculation.vectors.length >= 2
      ? {
          sum: addVectors(calculation.vectors[0], calculation.vectors[1]),
          difference: subtractVectors(
            calculation.vectors[0],
            calculation.vectors[1],
          ),
        }
      : null;
  const targetMembership =
    calculation.ok && calculation.target
      ? testSpanMembership(calculation.vectors, calculation.target)
      : null;

  const status = calculation.ok
    ? calculation.exact
      ? "Exact rational state"
      : "Approximate expression state"
    : calculation.error;

  const sceneDescription = calculation.ok
    ? `${storyboardSample.frame.caption?.text ?? activeCheckpoint.caption} ${
        scalarStoryboard && scalarFactor !== null
          ? `The displayed scalar multiple ends at (${calculation.vectorNumbers[0]
              .map((entry) => entry * scalarFactor)
              .map(formatCoordinate)
              .join(", ")}).`
          : `The current linear combination ends at (${calculation.resultNumbers
              .map(formatCoordinate)
              .join(", ")}).`
      }`
    : `The coordinate frame is waiting for valid vector entries. ${calculation.error}`;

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
            <h2>Coordinate space</h2>
            <div
              className="segmented"
              role="group"
              aria-label="Coordinate dimension"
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
                ? "The timeline controls the reveal. Switch to Explore to edit or drag vectors."
                : "Edit components or drag vector endpoints in the 2D view."}
            </p>
          </section>

          <section className="control-section">
            <h2>Guided story</h2>
            <div className="preset-grid">
              {VECTOR_STORYBOARDS.map((option) => (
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
            <h2>Vectors and weights</h2>
            {example.vectors.map((vector, vectorIndex) => (
              <div key={`${vector.label}-${vectorIndex}`}>
                <p>{vector.label}</p>
                <div
                  className={`control-row ${example.dimension === 3 ? "control-row--three" : ""}`}
                >
                  {vector.components
                    .slice(0, example.dimension)
                    .map((component, componentIndex) => (
                      <label className="control-field" key={componentIndex}>
                        {["x", "y", "z"][componentIndex]} component
                        <input
                          aria-label={`${vector.label} ${["x", "y", "z"][componentIndex]} component`}
                          data-math-context="vector"
                          maxLength={96}
                          value={component}
                          aria-invalid={!calculation.ok || undefined}
                          disabled={mode === "explain"}
                          onChange={(event) =>
                            updateComponent(
                              vectorIndex,
                              componentIndex,
                              event.target.value,
                            )
                          }
                        />
                      </label>
                    ))}
                </div>
                <label className="control-field">
                  Coefficient c{vectorIndex + 1}
                  <input
                    aria-label={`Coefficient c${vectorIndex + 1}`}
                    data-math-context="numeric-cell"
                    maxLength={96}
                    value={example.coefficients[vectorIndex]}
                    aria-invalid={!calculation.ok || undefined}
                    disabled={mode === "explain"}
                    onChange={(event) =>
                      updateCoefficient(vectorIndex, event.target.value)
                    }
                  />
                </label>
              </div>
            ))}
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
              {status}
            </span>
            {calculation.ok && !calculation.exact ? (
              <ApproximationDetails
                details={calculation.approximationDetails}
              />
            ) : null}
            {shareStatus ? <p role="status">{shareStatus}</p> : null}
          </section>

          <section className="control-section">
            <h2>Useful presets</h2>
            <div className="preset-grid">
              {VECTOR_PRESETS.map((preset) => (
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
          data-transition-progress={storyboardSample.transitionProgress.toFixed(
            3,
          )}
        >
          {example.dimension === 2 ? (
            <CoordinatePlane
              vectors={vector2D}
              showComponents={
                storyboard.id !== "vector-what-is-a-vector" ||
                scenePosition >= 2
              }
              showParallelogram={Boolean(
                allUnitCoefficients &&
                (mode === "explore" || scenePosition >= 3),
              )}
              onVectorChange={
                mode === "explore" && calculation.ok ? dragVector : undefined
              }
            />
          ) : (
            <LazyVectorScene3D
              vectors={vectors3D}
              description={sceneDescription}
              resetKey={`${example.dimension}-${presetId ?? "custom"}-${storyboardSample.cameraCue}`}
            />
          )}
        </div>
      }
      timeline={
        <>
          <StoryboardCaption sample={storyboardSample} />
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
          <h2>One result from weighted directions</h2>
          <p>{moduleCopy.copy.algebraSummary}</p>
          {calculation.ok ? (
            <>
              <MathText
                block
                expression={
                  scalarStoryboard && scalarFactor !== null
                    ? `${formatCoordinate(scalarFactor)}${vectorLatex(
                        calculation.vectors[0],
                      )}=${vectorLatex(
                        calculation.vectorNumbers[0].map(
                          (entry) => entry * scalarFactor,
                        ),
                      )}`
                    : `${calculation.coefficients
                        .map(
                          (coefficient, index) =>
                            `${numericToString(coefficient)}${vectorLatex(calculation.vectors[index])}`,
                        )
                        .join("+")}=${vectorLatex(calculation.result)}`
                }
                label="The current linear combination and its result"
              />
              <p>
                Result magnitude:{" "}
                {formatCoordinate(vectorMagnitude(calculation.result))}.{" "}
                {isZeroVector(calculation.result)
                  ? "The zero result has no unique direction."
                  : "Its direction is determined by the result's component ratios."}
              </p>
              <h3>Magnitude, direction, and normalization</h3>
              <ul>
                {vectorDetails.map((detail, index) => (
                  <li key={example.vectors[index].label}>
                    {example.vectors[index].label}: ‖v‖ ={" "}
                    {formatCoordinate(detail.magnitude)};{" "}
                    {detail.normalized
                      ? `unit direction (${detail.normalized
                          .map(formatCoordinate)
                          .join(", ")})`
                      : "the zero vector cannot be normalized"}
                  </li>
                ))}
              </ul>
              {pairwise ? (
                <>
                  <h3>Add and subtract componentwise</h3>
                  <MathText
                    block
                    expression={String.raw`v_1+v_2=${vectorLatex(pairwise.sum)},\qquad v_1-v_2=${vectorLatex(pairwise.difference)}`}
                    label="The sum and difference of the first two vectors"
                  />
                </>
              ) : null}
              {targetMembership ? (
                <p>
                  <strong>Target basis decomposition:</strong>{" "}
                  {targetMembership.belongs && targetMembership.coefficients
                    ? `b = ${formatLinearCombinationText(
                        targetMembership.coefficients,
                        example.vectors.map(({ label }) => label),
                      )}. The reconstruction matches b exactly when the inputs are exact.`
                    : "b is not in the span of the displayed vectors."}
                </p>
              ) : null}
            </>
          ) : (
            <p role="alert">
              Enter valid components to calculate the combination.
            </p>
          )}
        </>
      }
      notice={
        <>
          <h2>{moduleCopy.copy.notice.title}</h2>
          <p>{moduleCopy.copy.notice.body}</p>
          {calculation.ok ? (
            <p>
              Current lengths:{" "}
              {calculation.magnitudes.map(formatCoordinate).join(", ")}.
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
          questions={VECTOR_QUICK_CHECKS}
          selectionSalt="lavl:vectors:v1"
          seed={5}
        />
      }
      description={sceneDescription}
    />
  );
}
