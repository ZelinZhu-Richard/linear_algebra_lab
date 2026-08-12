import type {
  AdvancePlayheadOptions,
  EasingName,
  PlayheadAdvance,
  SampleTimelineOptions,
  Timeline,
  TimelineCheckpoint,
  TimelineFrame,
  TimelineKeyframe,
} from "./types";

const finiteOr = (value: number, fallback: number): number =>
  Number.isFinite(value) ? value : fallback;

export const clamp = (
  value: number,
  minimum: number,
  maximum: number,
): number => {
  const low = Math.min(minimum, maximum);
  const high = Math.max(minimum, maximum);
  return Math.min(high, Math.max(low, finiteOr(value, low)));
};

export const clamp01 = (value: number): number => clamp(value, 0, 1);

export const applyEasing = (
  progress: number,
  easing: EasingName = "linear",
): number => {
  const t = clamp01(progress);

  switch (easing) {
    case "ease-in":
      return t * t;
    case "ease-out":
      return 1 - (1 - t) * (1 - t);
    case "ease-in-out":
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    case "smoothstep":
      return t * t * (3 - 2 * t);
    case "linear":
      return t;
  }
};

export const interpolateNumber = (
  from: number,
  to: number,
  progress: number,
  easing: EasingName = "linear",
): number => from + (to - from) * applyEasing(progress, easing);

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value) as object | null;
  return prototype === Object.prototype || prototype === null;
};

/**
 * Interpolates nested numeric state without mutating either endpoint. Values
 * that cannot be meaningfully interpolated hold until the segment completes.
 */
export const interpolateValue = <T>(
  from: T,
  to: T,
  progress: number,
  easing: EasingName = "linear",
): T => {
  const clampedProgress = clamp01(progress);
  if (clampedProgress === 0) {
    return from;
  }
  if (clampedProgress === 1) {
    return to;
  }

  const eased = applyEasing(progress, easing);

  if (typeof from === "number" && typeof to === "number") {
    return interpolateNumber(from, to, progress, easing) as T;
  }

  if (Array.isArray(from) && Array.isArray(to) && from.length === to.length) {
    return from.map((value, index) =>
      interpolateValue(value, to[index], progress, easing),
    ) as T;
  }

  if (isPlainObject(from) && isPlainObject(to)) {
    const result: Record<string, unknown> = {};
    const keys = new Set([...Object.keys(from), ...Object.keys(to)]);

    for (const key of keys) {
      if (key in from && key in to) {
        result[key] = interpolateValue(from[key], to[key], progress, easing);
      } else {
        result[key] = eased >= 1 ? to[key] : from[key];
      }
    }

    return result as T;
  }

  return (eased >= 1 ? to : from) as T;
};

interface IndexedKeyframe<T> {
  readonly keyframe: TimelineKeyframe<T>;
  readonly index: number;
}

const orderedKeyframes = <T>(
  keyframes: readonly TimelineKeyframe<T>[],
): readonly TimelineKeyframe<T>[] =>
  keyframes
    .map((keyframe, index): IndexedKeyframe<T> => ({ keyframe, index }))
    .sort(
      (left, right) =>
        left.keyframe.timeMs - right.keyframe.timeMs ||
        left.index - right.index,
    )
    .map(({ keyframe }) => keyframe);

/** Returns the last authored value at or before `timeMs`. */
export const sampleDiscreteTrack = <T>(
  keyframes: readonly TimelineKeyframe<T>[] | undefined,
  timeMs: number,
): T | undefined => {
  if (!keyframes?.length) {
    return undefined;
  }

  const ordered = orderedKeyframes(keyframes);
  let sampled: T | undefined;

  for (const keyframe of ordered) {
    if (keyframe.timeMs > timeMs) {
      break;
    }
    sampled = keyframe.value;
  }

  return sampled;
};

/** Samples a track at any time, clamping to its first and last keyframes. */
export const sampleContinuousTrack = <T>(
  keyframes: readonly TimelineKeyframe<T>[] | undefined,
  timeMs: number,
): T | undefined => {
  if (!keyframes?.length) {
    return undefined;
  }

  const ordered = orderedKeyframes(keyframes);
  const first = ordered[0];
  if (timeMs < first.timeMs) {
    return first.value;
  }

  let left = first;
  for (let index = 1; index < ordered.length; index += 1) {
    const right = ordered[index];

    if (right.timeMs <= timeMs) {
      left = right;
      continue;
    }

    const segmentDuration = right.timeMs - left.timeMs;
    if (segmentDuration <= 0) {
      return right.value;
    }

    return interpolateValue(
      left.value,
      right.value,
      (timeMs - left.timeMs) / segmentDuration,
      left.easing,
    );
  }

  return left.value;
};

export const clampPlayhead = (timeMs: number, durationMs: number): number =>
  clamp(timeMs, 0, Math.max(0, finiteOr(durationMs, 0)));

export const playheadToProgress = (
  timeMs: number,
  durationMs: number,
): number => {
  const duration = Math.max(0, finiteOr(durationMs, 0));
  return duration === 0 ? 0 : clampPlayhead(timeMs, duration) / duration;
};

export const progressToPlayhead = (
  progress: number,
  durationMs: number,
): number => clamp01(progress) * Math.max(0, finiteOr(durationMs, 0));

const orderedCheckpoints = (
  timeline: Pick<Timeline<object, unknown>, "checkpoints" | "durationMs">,
): readonly TimelineCheckpoint[] =>
  timeline.checkpoints
    .map((checkpoint, index) => ({ checkpoint, index }))
    .sort(
      (left, right) =>
        left.checkpoint.timeMs - right.checkpoint.timeMs ||
        left.index - right.index,
    )
    .map(({ checkpoint }) => checkpoint)
    .filter(
      (checkpoint) =>
        checkpoint.timeMs >= 0 && checkpoint.timeMs <= timeline.durationMs,
    );

export const getCheckpointById = <TObjects extends object, TCamera>(
  timeline: Timeline<TObjects, TCamera>,
  checkpointId: string,
): TimelineCheckpoint | null =>
  timeline.checkpoints.find(({ id }) => id === checkpointId) ?? null;

export const getActiveCheckpoint = <TObjects extends object, TCamera>(
  timeline: Timeline<TObjects, TCamera>,
  timeMs: number,
): TimelineCheckpoint | null => {
  const playhead = clampPlayhead(timeMs, timeline.durationMs);
  let active: TimelineCheckpoint | null = null;

  for (const checkpoint of orderedCheckpoints(timeline)) {
    if (checkpoint.timeMs > playhead) {
      break;
    }
    active = checkpoint;
  }

  return active;
};

export const getPreviousCheckpoint = <TObjects extends object, TCamera>(
  timeline: Timeline<TObjects, TCamera>,
  timeMs: number,
): TimelineCheckpoint | null => {
  const playhead = clampPlayhead(timeMs, timeline.durationMs);
  let previous: TimelineCheckpoint | null = null;

  for (const checkpoint of orderedCheckpoints(timeline)) {
    if (checkpoint.timeMs >= playhead) {
      break;
    }
    previous = checkpoint;
  }

  return previous;
};

export const getNextCheckpoint = <TObjects extends object, TCamera>(
  timeline: Timeline<TObjects, TCamera>,
  timeMs: number,
): TimelineCheckpoint | null => {
  const playhead = clampPlayhead(timeMs, timeline.durationMs);
  return (
    orderedCheckpoints(timeline).find(
      (checkpoint) => checkpoint.timeMs > playhead,
    ) ?? null
  );
};

export const seekToCheckpoint = <TObjects extends object, TCamera>(
  timeline: Timeline<TObjects, TCamera>,
  checkpointId: string,
): number | null => {
  const checkpoint = getCheckpointById(timeline, checkpointId);
  return checkpoint
    ? clampPlayhead(checkpoint.timeMs, timeline.durationMs)
    : null;
};

export const advancePlayhead = (
  timeMs: number,
  elapsedMs: number,
  durationMs: number,
  options: AdvancePlayheadOptions = {},
): PlayheadAdvance => {
  const duration = Math.max(0, finiteOr(durationMs, 0));
  const current = clampPlayhead(timeMs, duration);
  const speed = Math.max(0, finiteOr(options.speed ?? 1, 1));
  const delta = Math.max(0, finiteOr(elapsedMs, 0)) * speed;

  if (duration === 0) {
    return { timeMs: 0, reachedEnd: true };
  }

  if (options.loop) {
    if (delta === 0) {
      return { timeMs: current, reachedEnd: current >= duration };
    }

    const next = current + delta;
    return {
      timeMs: next % duration,
      reachedEnd: next >= duration,
    };
  }

  const next = Math.min(duration, current + delta);
  return { timeMs: next, reachedEnd: next >= duration };
};

const sampleVisualTrack = <T>(
  keyframes: readonly TimelineKeyframe<T>[] | undefined,
  timeMs: number,
  reducedMotion: boolean,
): T | undefined => {
  if (!keyframes?.length) {
    return undefined;
  }

  if (!reducedMotion) {
    return sampleContinuousTrack(keyframes, timeMs);
  }

  return (
    sampleDiscreteTrack(keyframes, timeMs) ??
    orderedKeyframes(keyframes)[0].value
  );
};

export const sampleTimeline = <TObjects extends object, TCamera>(
  timeline: Timeline<TObjects, TCamera>,
  timeMs: number,
  options: SampleTimelineOptions = {},
): TimelineFrame<TObjects, TCamera> => {
  const playhead = clampPlayhead(timeMs, timeline.durationMs);
  const reducedMotion = options.reducedMotion ?? false;
  const objects: Partial<TObjects> = {};

  if (timeline.tracks.objects) {
    for (const objectId of Object.keys(timeline.tracks.objects) as Array<
      keyof TObjects
    >) {
      const keyframes = timeline.tracks.objects[objectId];
      const value = sampleVisualTrack(keyframes, playhead, reducedMotion);
      if (value !== undefined) {
        objects[objectId] = value;
      }
    }
  }

  return {
    timeMs: playhead,
    progress: playheadToProgress(playhead, timeline.durationMs),
    caption: sampleDiscreteTrack(timeline.tracks.captions, playhead) ?? null,
    equationHighlights:
      sampleDiscreteTrack(timeline.tracks.equationHighlights, playhead) ?? [],
    objects,
    camera:
      sampleVisualTrack(timeline.tracks.camera, playhead, reducedMotion) ??
      null,
    activeCheckpoint: getActiveCheckpoint(timeline, playhead),
    reducedMotion,
  };
};
