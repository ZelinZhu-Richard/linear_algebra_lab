export type EasingName =
  "linear" | "ease-in" | "ease-out" | "ease-in-out" | "smoothstep";

/**
 * The easing on a keyframe controls the segment from that keyframe to the next.
 */
export interface TimelineKeyframe<T> {
  readonly timeMs: number;
  readonly value: T;
  readonly easing?: EasingName;
}

export interface TimelineCheckpoint {
  readonly id: string;
  readonly timeMs: number;
  readonly label: string;
  readonly description?: string;
}

export interface CaptionCue {
  readonly id: string;
  readonly text: string;
  readonly ariaLive?: "off" | "polite";
}

export interface EquationHighlight {
  readonly equationId: string;
  readonly targets: readonly string[];
  readonly emphasis?: "primary" | "secondary" | "warning";
}

export interface Vector3State {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface CameraState {
  readonly position: Vector3State;
  readonly target: Vector3State;
  readonly up?: Vector3State;
  readonly zoom?: number;
  readonly fov?: number;
}

export type DefaultSceneObjectState = Readonly<Record<string, unknown>>;
export type DefaultSceneObjects = Readonly<
  Record<string, DefaultSceneObjectState>
>;

export type TimelineObjectTracks<TObjects extends object> = Partial<{
  readonly [ObjectId in keyof TObjects]: readonly TimelineKeyframe<
    TObjects[ObjectId]
  >[];
}>;

export interface TimelineTracks<
  TObjects extends object = DefaultSceneObjects,
  TCamera = CameraState,
> {
  readonly captions?: readonly TimelineKeyframe<CaptionCue | null>[];
  readonly equationHighlights?: readonly TimelineKeyframe<
    readonly EquationHighlight[]
  >[];
  readonly objects?: TimelineObjectTracks<TObjects>;
  readonly camera?: readonly TimelineKeyframe<TCamera>[];
}

/**
 * Timeline data is declarative. Core mathematics should be calculated before it
 * is placed in these visual tracks.
 */
export interface Timeline<
  TObjects extends object = DefaultSceneObjects,
  TCamera = CameraState,
> {
  readonly id: string;
  readonly durationMs: number;
  readonly checkpoints: readonly TimelineCheckpoint[];
  readonly tracks: TimelineTracks<TObjects, TCamera>;
}

export interface TimelineFrame<
  TObjects extends object = DefaultSceneObjects,
  TCamera = CameraState,
> {
  /** The clamped playhead used to derive this complete frame. */
  readonly timeMs: number;
  readonly progress: number;
  readonly caption: CaptionCue | null;
  readonly equationHighlights: readonly EquationHighlight[];
  readonly objects: Partial<TObjects>;
  readonly camera: TCamera | null;
  readonly activeCheckpoint: TimelineCheckpoint | null;
  readonly reducedMotion: boolean;
}

export interface SampleTimelineOptions {
  /**
   * When true, continuous tracks hold their last authored keyframe instead of
   * creating intermediate motion. Captions and highlights are always discrete.
   */
  readonly reducedMotion?: boolean;
}

export interface AdvancePlayheadOptions {
  readonly speed?: number;
  readonly loop?: boolean;
}

export interface PlayheadAdvance {
  readonly timeMs: number;
  readonly reachedEnd: boolean;
}
