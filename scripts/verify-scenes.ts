import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  buildStoryboardTimeline,
  sampleStoryboardFrame,
  STORYBOARD_PAUSE_MS,
} from "../lib/animation/storyboard";
import { sampleTimeline } from "../lib/animation/timeline";
import type { Timeline, TimelineKeyframe } from "../lib/animation/types";
import { CONCEPT_PATHWAY, HOME_OVERVIEW } from "../lib/content/home-overview";
import { LEARNING_MODULES } from "../lib/content/modules";
import { STORYBOARDS, STORYBOARDS_BY_MODULE } from "../lib/content/storyboards";
import type {
  LearningModuleId,
  StoryboardDefinition,
} from "../lib/content/types";

const REQUIRED_SCENE_COUNTS: Readonly<Record<LearningModuleId, number>> = {
  vectors: 4,
  transformations: 5,
  elimination: 5,
  "rank-and-pivots": 4,
  "span-basis-independence": 5,
};

export interface SceneVerificationSummary {
  readonly storyboards: number;
  readonly checkpoints: number;
  readonly homeOverviewSteps: number;
  readonly assertions: number;
}

function assertUnique(values: readonly string[], context: string): void {
  assert.equal(
    new Set(values).size,
    values.length,
    `${context} must be unique.`,
  );
}

function assertNonempty(value: string, context: string): void {
  assert.ok(value.trim().length > 0, `${context} must not be empty.`);
}

function assertFiniteTree(value: unknown, context: string): void {
  if (typeof value === "number") {
    assert.ok(
      Number.isFinite(value),
      `${context} contains a non-finite number.`,
    );
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, index) =>
      assertFiniteTree(entry, `${context}[${index}]`),
    );
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      assertFiniteTree(entry, `${context}.${key}`);
    }
  }
}

function assertOrderedKeyframes(
  keyframes: readonly TimelineKeyframe<unknown>[],
  durationMs: number,
  context: string,
): void {
  assert.ok(keyframes.length > 0, `${context} must contain keyframes.`);
  assert.equal(keyframes[0].timeMs, 0, `${context} must begin at time zero.`);
  assert.equal(
    keyframes[keyframes.length - 1].timeMs,
    durationMs,
    `${context} must define its final endpoint.`,
  );
  let previous = -1;
  keyframes.forEach((keyframe, index) => {
    assert.ok(
      Number.isFinite(keyframe.timeMs) &&
        keyframe.timeMs >= 0 &&
        keyframe.timeMs <= durationMs,
      `${context}[${index}] has an invalid time.`,
    );
    assert.ok(
      keyframe.timeMs > previous,
      `${context} keyframes must be strictly ordered.`,
    );
    previous = keyframe.timeMs;
    assertFiniteTree(keyframe.value, `${context}[${index}].value`);
  });
}

export function storyboardToTimeline(
  storyboard: StoryboardDefinition,
): ReturnType<typeof buildStoryboardTimeline>["timeline"] {
  return buildStoryboardTimeline(storyboard).timeline;
}

export function validateTimeline<TObjects extends object, TCamera>(
  timeline: Timeline<TObjects, TCamera>,
): number {
  let assertions = 0;
  const check = (callback: () => void): void => {
    callback();
    assertions += 1;
  };

  check(() => assertNonempty(timeline.id, "Timeline id"));
  check(() =>
    assert.ok(
      Number.isFinite(timeline.durationMs) && timeline.durationMs > 0,
      `${timeline.id} must have a finite positive duration.`,
    ),
  );
  check(() =>
    assert.ok(
      timeline.checkpoints.length >= 2,
      `${timeline.id} needs checkpoints.`,
    ),
  );
  check(() =>
    assertUnique(
      timeline.checkpoints.map(({ id }) => id),
      `${timeline.id} checkpoint ids`,
    ),
  );

  let previousCheckpoint = -1;
  timeline.checkpoints.forEach((checkpoint, index) => {
    check(() =>
      assert.ok(
        Number.isFinite(checkpoint.timeMs) &&
          checkpoint.timeMs >= 0 &&
          checkpoint.timeMs <= timeline.durationMs,
        `${timeline.id} checkpoint ${checkpoint.id} has an invalid time.`,
      ),
    );
    check(() =>
      assert.ok(
        checkpoint.timeMs > previousCheckpoint,
        `${timeline.id} checkpoints must be authored in strict time order.`,
      ),
    );
    previousCheckpoint = checkpoint.timeMs;
    check(() =>
      assertNonempty(
        checkpoint.label,
        `${timeline.id} checkpoint ${index} label`,
      ),
    );
  });
  check(() => assert.equal(timeline.checkpoints[0].timeMs, 0));
  check(() =>
    assert.equal(
      timeline.checkpoints[timeline.checkpoints.length - 1].timeMs,
      timeline.durationMs,
    ),
  );

  const trackEntries: Array<
    [string, readonly TimelineKeyframe<unknown>[] | undefined]
  > = [
    ["captions", timeline.tracks.captions],
    ["equationHighlights", timeline.tracks.equationHighlights],
    ["camera", timeline.tracks.camera],
  ];
  if (timeline.tracks.objects) {
    for (const [objectId, keyframes] of Object.entries(
      timeline.tracks.objects,
    )) {
      trackEntries.push([
        `objects.${objectId}`,
        keyframes as readonly TimelineKeyframe<unknown>[] | undefined,
      ]);
    }
  }
  for (const [trackName, keyframes] of trackEntries) {
    if (keyframes?.length) {
      check(() =>
        assertOrderedKeyframes(
          keyframes,
          timeline.durationMs,
          `${timeline.id}.${trackName}`,
        ),
      );
    }
  }

  for (let sampleIndex = 0; sampleIndex <= 10; sampleIndex += 1) {
    const timeMs = (timeline.durationMs * sampleIndex) / 10;
    const frame = sampleTimeline(timeline, timeMs);
    check(() => assertFiniteTree(frame, `${timeline.id} frame ${sampleIndex}`));
  }
  const initial = sampleTimeline(timeline, 0);
  const final = sampleTimeline(timeline, timeline.durationMs);
  check(() => assert.equal(initial.progress, 0));
  check(() => assert.equal(final.progress, 1));
  check(() =>
    assert.deepEqual(
      sampleTimeline(timeline, timeline.durationMs, { reducedMotion: true })
        .objects,
      final.objects,
      `${timeline.id} reduced-motion and continuous endpoints must agree.`,
    ),
  );

  return assertions;
}

export function runSceneVerification(): SceneVerificationSummary {
  let assertions = 0;
  const check = (callback: () => void): void => {
    callback();
    assertions += 1;
  };

  check(() =>
    assert.equal(STORYBOARDS.length, 23, "The five modules require 23 scenes."),
  );
  check(() => assert.equal(LEARNING_MODULES.length, 5));
  check(() =>
    assertUnique(
      STORYBOARDS.map(({ id }) => id),
      "Storyboard ids",
    ),
  );

  for (const [moduleId, requiredCount] of Object.entries(
    REQUIRED_SCENE_COUNTS,
  ) as Array<[LearningModuleId, number]>) {
    const storyboards = STORYBOARDS_BY_MODULE[moduleId];
    check(() =>
      assert.equal(
        storyboards.length,
        requiredCount,
        `${moduleId} requires ${requiredCount} scenes.`,
      ),
    );
    const moduleDefinition = LEARNING_MODULES.find(({ id }) => id === moduleId);
    check(() =>
      assert.ok(moduleDefinition, `Missing module metadata for ${moduleId}.`),
    );
    check(() =>
      assert.deepEqual(
        moduleDefinition?.storyboardIds,
        storyboards.map(({ id }) => id),
        `${moduleId} navigation must reference every authored scene in order.`,
      ),
    );
  }

  for (const storyboard of STORYBOARDS) {
    check(() => assertNonempty(storyboard.title, `${storyboard.id} title`));
    check(() =>
      assertNonempty(
        storyboard.learningObjective,
        `${storyboard.id} learning objective`,
      ),
    );
    check(() =>
      assertNonempty(storyboard.initialCamera, `${storyboard.id} camera`),
    );
    check(() =>
      assert.ok(
        storyboard.checkpoints.length >= 3,
        `${storyboard.id} must contain at least three conceptual states.`,
      ),
    );
    check(() =>
      assertUnique(
        storyboard.checkpoints.map(({ id }) => id),
        `${storyboard.id} checkpoint ids`,
      ),
    );
    for (const checkpoint of storyboard.checkpoints) {
      check(() =>
        assertNonempty(
          checkpoint.caption,
          `${storyboard.id}.${checkpoint.id} caption`,
        ),
      );
      check(() =>
        assertNonempty(
          checkpoint.visualCue,
          `${storyboard.id}.${checkpoint.id} visual cue`,
        ),
      );
      check(() =>
        assertNonempty(
          checkpoint.reducedMotion,
          `${storyboard.id}.${checkpoint.id} reduced-motion copy`,
        ),
      );
      check(() =>
        assert.ok(
          Number.isFinite(checkpoint.transitionMs) &&
            checkpoint.transitionMs > 0,
          `${storyboard.id}.${checkpoint.id} needs a positive transition.`,
        ),
      );
    }
    const built = buildStoryboardTimeline(storyboard);
    assertions += validateTimeline(built.timeline);
    storyboard.checkpoints.forEach((checkpoint, index) => {
      const sampled = sampleStoryboardFrame(
        storyboard,
        built.checkpointTimesMs[index],
      );
      check(() =>
        assert.equal(
          sampled.checkpoint.id,
          checkpoint.id,
          `${storyboard.id}.${checkpoint.id} must sample its authored checkpoint.`,
        ),
      );
      check(() =>
        assert.equal(sampled.frame.caption?.text, checkpoint.caption),
      );
      check(() => assert.equal(sampled.visualCue, checkpoint.visualCue));
      check(() =>
        assert.deepEqual(
          sampled.highlightTokens,
          checkpoint.highlightTokens ?? [],
        ),
      );
      check(() => assertNonempty(sampled.cameraCue, `${storyboard.id} camera`));

      if (index === 0) return;
      const previous = storyboard.checkpoints[index - 1];
      const transitionStart =
        built.checkpointTimesMs[index - 1] +
        (previous.pauseAfter ? STORYBOARD_PAUSE_MS : 0);
      const midpoint =
        transitionStart +
        (built.checkpointTimesMs[index] - transitionStart) / 2;
      const moving = sampleStoryboardFrame(storyboard, midpoint);
      check(() => assert.equal(moving.checkpointIndex, index - 1));
      check(() => assert.equal(moving.nextCheckpointIndex, index));
      check(() =>
        assert.ok(
          moving.transitionProgress > 0 && moving.transitionProgress < 1,
          `${storyboard.id} transition ${index} needs a sampled intermediate frame.`,
        ),
      );
      const reduced = sampleStoryboardFrame(storyboard, midpoint, true);
      check(() => assert.equal(reduced.transitionProgress, 0));
    });
  }

  check(() => assert.equal(HOME_OVERVIEW.length, 10));
  check(() =>
    assertUnique(
      HOME_OVERVIEW.map(({ id }) => id),
      "Home overview step ids",
    ),
  );
  HOME_OVERVIEW.forEach((step) => {
    check(() =>
      assertNonempty(step.caption, `Home overview ${step.id} caption`),
    );
    check(() => assertNonempty(step.visualCue, `Home overview ${step.id} cue`));
    check(() =>
      assertNonempty(
        step.reducedMotion,
        `Home overview ${step.id} reduced-motion copy`,
      ),
    );
    check(() =>
      assert.ok(Number.isFinite(step.transitionMs) && step.transitionMs > 0),
    );
  });
  check(() => assert.equal(CONCEPT_PATHWAY.length, 11));

  return {
    storyboards: STORYBOARDS.length,
    checkpoints: STORYBOARDS.reduce(
      (count, storyboard) => count + storyboard.checkpoints.length,
      0,
    ),
    homeOverviewSteps: HOME_OVERVIEW.length,
    assertions,
  };
}

function isMainModule(): boolean {
  const entry = process.argv[1];
  return Boolean(
    entry && import.meta.url === pathToFileURL(path.resolve(entry)).href,
  );
}

if (isMainModule()) {
  try {
    const summary = runSceneVerification();
    console.log(
      `Scene verification passed: ${summary.assertions} checks across ${summary.storyboards} storyboards, ${summary.checkpoints} checkpoints, and ${summary.homeOverviewSteps} home steps.`,
    );
  } catch (error) {
    console.error("Scene verification failed.");
    console.error(error);
    process.exitCode = 1;
  }
}
