import type {
  StoryboardCheckpoint,
  StoryboardDefinition,
} from "@/lib/content/types";
import { clamp, sampleTimeline } from "./timeline";
import type { Timeline, TimelineFrame } from "./types";

export const STORYBOARD_PAUSE_MS = 700;

export interface StoryboardSceneState {
  /** A continuous checkpoint index sampled from the authored transition times. */
  readonly checkpointPosition: number;
}

export interface StoryboardCameraCue {
  readonly cue: string;
  readonly checkpointPosition: number;
}

export interface StoryboardObjects {
  readonly scene: StoryboardSceneState;
}

export interface BuiltStoryboardTimeline {
  readonly timeline: Timeline<StoryboardObjects, StoryboardCameraCue>;
  readonly checkpointTimesMs: readonly number[];
}

export interface SampledStoryboardFrame {
  readonly frame: TimelineFrame<StoryboardObjects, StoryboardCameraCue>;
  readonly checkpoint: StoryboardCheckpoint;
  readonly nextCheckpoint: StoryboardCheckpoint;
  readonly checkpointIndex: number;
  readonly nextCheckpointIndex: number;
  readonly transitionProgress: number;
  readonly visualCue: string;
  readonly targetVisualCue: string;
  readonly cameraCue: string;
  readonly highlightTokens: readonly string[];
}

function checkpointSchedule(storyboard: StoryboardDefinition): number[] {
  const result = [0];
  for (let index = 1; index < storyboard.checkpoints.length; index += 1) {
    const previous = storyboard.checkpoints[index - 1];
    const next = storyboard.checkpoints[index];
    result.push(
      result[index - 1] +
        (previous.pauseAfter ? STORYBOARD_PAUSE_MS : 0) +
        next.transitionMs,
    );
  }
  return result;
}

/**
 * Converts authored storyboard content into the same declarative timeline
 * contract used by the visual engines. No React or mathematics enters here.
 */
export function buildStoryboardTimeline(
  storyboard: StoryboardDefinition,
): BuiltStoryboardTimeline {
  if (storyboard.checkpoints.length === 0) {
    throw new RangeError(`Storyboard ${storyboard.id} has no checkpoints.`);
  }

  const checkpointTimesMs = checkpointSchedule(storyboard);
  const sceneKeyframes: Array<{
    timeMs: number;
    value: StoryboardSceneState;
    easing?: "smoothstep";
  }> = [{ timeMs: 0, value: { checkpointPosition: 0 } }];
  const cameraKeyframes: Array<{
    timeMs: number;
    value: StoryboardCameraCue;
    easing?: "smoothstep";
  }> = [
    {
      timeMs: 0,
      value: {
        cue: storyboard.checkpoints[0].cameraCue ?? storyboard.initialCamera,
        checkpointPosition: 0,
      },
    },
  ];

  for (let index = 1; index < storyboard.checkpoints.length; index += 1) {
    const previous = storyboard.checkpoints[index - 1];
    const transitionStart =
      checkpointTimesMs[index - 1] +
      (previous.pauseAfter ? STORYBOARD_PAUSE_MS : 0);
    if (transitionStart > checkpointTimesMs[index - 1]) {
      sceneKeyframes.push({
        timeMs: transitionStart,
        value: { checkpointPosition: index - 1 },
      });
      cameraKeyframes.push({
        timeMs: transitionStart,
        value: {
          cue: previous.cameraCue ?? storyboard.initialCamera,
          checkpointPosition: index - 1,
        },
      });
    }
    sceneKeyframes.push({
      timeMs: checkpointTimesMs[index],
      value: { checkpointPosition: index },
      easing: "smoothstep",
    });
    cameraKeyframes.push({
      timeMs: checkpointTimesMs[index],
      value: {
        cue:
          storyboard.checkpoints[index].cameraCue ?? storyboard.initialCamera,
        checkpointPosition: index,
      },
      easing: "smoothstep",
    });
  }

  return {
    checkpointTimesMs,
    timeline: {
      id: storyboard.id,
      durationMs: checkpointTimesMs.at(-1) ?? 0,
      checkpoints: storyboard.checkpoints.map((checkpoint, index) => ({
        id: checkpoint.id,
        label: checkpoint.label,
        description: checkpoint.reducedMotion,
        timeMs: checkpointTimesMs[index],
      })),
      tracks: {
        captions: storyboard.checkpoints.map((checkpoint, index) => ({
          timeMs: checkpointTimesMs[index],
          value: {
            id: checkpoint.id,
            text: checkpoint.caption,
            ariaLive: "polite" as const,
          },
        })),
        equationHighlights: storyboard.checkpoints.map((checkpoint, index) => ({
          timeMs: checkpointTimesMs[index],
          value: checkpoint.highlightTokens?.length
            ? [
                {
                  equationId: storyboard.id,
                  targets: checkpoint.highlightTokens,
                  emphasis: "primary" as const,
                },
              ]
            : [],
        })),
        objects: { scene: sceneKeyframes },
        camera: cameraKeyframes,
      },
    },
  };
}

export function sampleStoryboardFrame(
  storyboard: StoryboardDefinition,
  timeMs: number,
  reducedMotion = false,
): SampledStoryboardFrame {
  const { timeline } = buildStoryboardTimeline(storyboard);
  const frame = sampleTimeline(timeline, timeMs, { reducedMotion });
  const lastIndex = storyboard.checkpoints.length - 1;
  const sampledPosition = clamp(
    frame.objects.scene?.checkpointPosition ?? 0,
    0,
    lastIndex,
  );
  const checkpointIndex = Math.floor(sampledPosition + 1e-9);
  const nextCheckpointIndex = Math.min(
    lastIndex,
    Math.max(checkpointIndex, Math.ceil(sampledPosition - 1e-9)),
  );
  const transitionProgress =
    nextCheckpointIndex === checkpointIndex
      ? 0
      : clamp(sampledPosition - checkpointIndex, 0, 1);
  const checkpoint = storyboard.checkpoints[checkpointIndex];
  const nextCheckpoint = storyboard.checkpoints[nextCheckpointIndex];
  const highlightTokens = frame.equationHighlights.flatMap(
    (highlight) => highlight.targets,
  );

  return {
    frame,
    checkpoint,
    nextCheckpoint,
    checkpointIndex,
    nextCheckpointIndex,
    transitionProgress,
    visualCue: checkpoint.visualCue,
    targetVisualCue: nextCheckpoint.visualCue,
    cameraCue:
      frame.camera?.cue ?? checkpoint.cameraCue ?? storyboard.initialCamera,
    highlightTokens,
  };
}
