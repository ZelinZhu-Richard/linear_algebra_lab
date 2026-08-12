import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { sampleTimeline } from "../../lib/animation/timeline";
import type { Timeline } from "../../lib/animation/types";
import { STORYBOARDS } from "../../lib/content/storyboards";
import {
  runSceneVerification,
  storyboardToTimeline,
  validateTimeline,
} from "../../scripts/verify-scenes";

interface GeneratedObjects {
  readonly point: {
    readonly x: number;
    readonly y: number;
    readonly opacity: number;
  };
}

const finiteDouble = fc.double({
  min: -100,
  max: 100,
  noNaN: true,
  noDefaultInfinity: true,
});

function allNumbersFinite(value: unknown): boolean {
  if (typeof value === "number") {
    return Number.isFinite(value);
  }
  if (Array.isArray(value)) {
    return value.every(allNumbersFinite);
  }
  if (value !== null && typeof value === "object") {
    return Object.values(value).every(allNumbersFinite);
  }
  return true;
}

describe("authored scene verification", () => {
  it("meets required scene counts and validates every authored checkpoint", () => {
    const summary = runSceneVerification();
    expect(summary.storyboards).toBe(23);
    expect(summary.homeOverviewSteps).toBe(10);
    expect(summary.checkpoints).toBeGreaterThan(100);
    expect(summary.assertions).toBeGreaterThan(summary.checkpoints);
  });

  it("converts every storyboard to a finite ordered timeline", () => {
    for (const storyboard of STORYBOARDS) {
      expect(() =>
        validateTimeline(storyboardToTimeline(storyboard)),
      ).not.toThrow();
    }
  });
});

describe("timeline endpoint properties", () => {
  it("samples exact endpoints and finite intermediate states with fixed seeds", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20_000 }),
        fc.record({ x: finiteDouble, y: finiteDouble, opacity: finiteDouble }),
        fc.record({ x: finiteDouble, y: finiteDouble, opacity: finiteDouble }),
        fc.double({ min: 0, max: 1, noNaN: true, noDefaultInfinity: true }),
        (durationMs, start, end, progress) => {
          const timeline: Timeline<GeneratedObjects, never> = {
            id: "generated-endpoint-check",
            durationMs,
            checkpoints: [
              { id: "start", label: "Start", timeMs: 0 },
              { id: "end", label: "End", timeMs: durationMs },
            ],
            tracks: {
              objects: {
                point: [
                  { timeMs: 0, value: start, easing: "smoothstep" },
                  { timeMs: durationMs, value: end },
                ],
              },
            },
          };

          const initial = sampleTimeline(timeline, 0);
          const final = sampleTimeline(timeline, durationMs);
          const intermediate = sampleTimeline(timeline, durationMs * progress);
          expect(initial.objects.point).toEqual(start);
          expect(final.objects.point).toEqual(end);
          expect(final.progress).toBe(1);
          expect(allNumbersFinite(intermediate)).toBe(true);
          expect(
            sampleTimeline(timeline, durationMs, { reducedMotion: true })
              .objects.point,
          ).toEqual(end);
          expect(sampleTimeline(timeline, -1).objects.point).toEqual(start);
          expect(
            sampleTimeline(timeline, durationMs + 1).objects.point,
          ).toEqual(end);
        },
      ),
      { seed: 347, numRuns: 150 },
    );
  });
});
