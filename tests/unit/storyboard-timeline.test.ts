import { describe, expect, it } from "vitest";

import {
  buildStoryboardTimeline,
  sampleStoryboardFrame,
  STORYBOARD_PAUSE_MS,
} from "@/lib/animation";
import { STORYBOARDS } from "@/lib/content/storyboards";

describe("authored storyboard timelines", () => {
  it("turns every authored scene into synchronized sampled tracks", () => {
    for (const storyboard of STORYBOARDS) {
      const built = buildStoryboardTimeline(storyboard);
      expect(built.timeline.checkpoints).toHaveLength(
        storyboard.checkpoints.length,
      );
      expect(built.timeline.tracks.captions).toHaveLength(
        storyboard.checkpoints.length,
      );
      expect(built.timeline.tracks.equationHighlights).toHaveLength(
        storyboard.checkpoints.length,
      );
      expect(built.timeline.tracks.camera).not.toHaveLength(0);

      storyboard.checkpoints.forEach((checkpoint, index) => {
        const sampled = sampleStoryboardFrame(
          storyboard,
          built.checkpointTimesMs[index],
        );
        expect(sampled.checkpoint.id).toBe(checkpoint.id);
        expect(sampled.frame.caption?.text).toBe(checkpoint.caption);
        expect(sampled.visualCue).toBe(checkpoint.visualCue);
        expect(sampled.highlightTokens).toEqual(
          checkpoint.highlightTokens ?? [],
        );
      });
    }
  });

  it("samples a real transition midpoint and snaps it for reduced motion", () => {
    const storyboard = STORYBOARDS.find(({ id }) => id === "vector-addition")!;
    const built = buildStoryboardTimeline(storyboard);
    const transitionStart =
      built.checkpointTimesMs[0] +
      (storyboard.checkpoints[0].pauseAfter ? STORYBOARD_PAUSE_MS : 0);
    const midpoint =
      transitionStart + (built.checkpointTimesMs[1] - transitionStart) / 2;

    const moving = sampleStoryboardFrame(storyboard, midpoint);
    expect(moving.checkpointIndex).toBe(0);
    expect(moving.nextCheckpointIndex).toBe(1);
    expect(moving.transitionProgress).toBeGreaterThan(0);
    expect(moving.transitionProgress).toBeLessThan(1);
    expect(moving.targetVisualCue).toBe(storyboard.checkpoints[1].visualCue);

    const reduced = sampleStoryboardFrame(storyboard, midpoint, true);
    expect(reduced.checkpointIndex).toBe(0);
    expect(reduced.transitionProgress).toBe(0);
  });

  it("holds a paused checkpoint before beginning the next transition", () => {
    const storyboard = STORYBOARDS.find((item) =>
      item.checkpoints.some((checkpoint) => checkpoint.pauseAfter),
    )!;
    const pausedIndex = storyboard.checkpoints.findIndex(
      (checkpoint) => checkpoint.pauseAfter,
    );
    const built = buildStoryboardTimeline(storyboard);
    const sampleTime =
      built.checkpointTimesMs[pausedIndex] + STORYBOARD_PAUSE_MS / 2;
    const sampled = sampleStoryboardFrame(storyboard, sampleTime);
    expect(sampled.checkpointIndex).toBe(pausedIndex);
    expect(sampled.transitionProgress).toBe(0);
  });
});
