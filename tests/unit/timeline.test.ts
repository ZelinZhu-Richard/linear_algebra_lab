import { describe, expect, it } from "vitest";

import {
  advancePlayhead,
  applyEasing,
  clamp,
  clamp01,
  getActiveCheckpoint,
  getCheckpointById,
  getNextCheckpoint,
  getPreviousCheckpoint,
  interpolateNumber,
  interpolateValue,
  playheadToProgress,
  progressToPlayhead,
  sampleContinuousTrack,
  sampleDiscreteTrack,
  sampleTimeline,
  seekToCheckpoint,
  type CameraState,
  type CaptionCue,
  type EquationHighlight,
  type Timeline,
} from "../../lib/animation";

interface TestObjectState {
  readonly arrow: {
    readonly position: readonly [number, number, number];
    readonly opacity: number;
    readonly visible: boolean;
    readonly label: string;
  };
}

const camera = (x: number): CameraState => ({
  position: { x, y: 2, z: 5 },
  target: { x: 0, y: 0, z: 0 },
  zoom: 1,
});

const intro: CaptionCue = { id: "intro", text: "Start with the vector." };
const result: CaptionCue = { id: "result", text: "Now read the result." };
const inputHighlight: readonly EquationHighlight[] = [
  { equationId: "ax", targets: ["x"], emphasis: "primary" },
];
const outputHighlight: readonly EquationHighlight[] = [
  { equationId: "ax", targets: ["Ax"], emphasis: "secondary" },
];

const timeline: Timeline<TestObjectState, CameraState> = {
  id: "test-timeline",
  durationMs: 1_000,
  checkpoints: [
    { id: "result", timeMs: 1_000, label: "Result" },
    { id: "start", timeMs: 0, label: "Start" },
    { id: "middle", timeMs: 500, label: "Transformation" },
  ],
  tracks: {
    captions: [
      { timeMs: 0, value: intro },
      { timeMs: 700, value: result },
    ],
    equationHighlights: [
      { timeMs: 0, value: inputHighlight },
      { timeMs: 500, value: outputHighlight },
    ],
    objects: {
      arrow: [
        {
          timeMs: 0,
          value: {
            position: [0, 0, 0],
            opacity: 0,
            visible: true,
            label: "x",
          },
          easing: "ease-in",
        },
        {
          timeMs: 1_000,
          value: {
            position: [10, 4, -2],
            opacity: 1,
            visible: false,
            label: "Ax",
          },
        },
      ],
    },
    camera: [
      { timeMs: 0, value: camera(0) },
      { timeMs: 1_000, value: camera(10) },
    ],
  },
};

describe("clamping and easing", () => {
  it("clamps values and accepts reversed bounds", () => {
    expect(clamp(-2, 0, 10)).toBe(0);
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(4, 10, 0)).toBe(4);
    expect(clamp(Number.NaN, 3, 8)).toBe(3);
    expect(clamp01(1.5)).toBe(1);
  });

  it("keeps all easing functions clamped with exact endpoints", () => {
    for (const easing of [
      "linear",
      "ease-in",
      "ease-out",
      "ease-in-out",
      "smoothstep",
    ] as const) {
      expect(applyEasing(-1, easing)).toBe(0);
      expect(applyEasing(0, easing)).toBe(0);
      expect(applyEasing(1, easing)).toBe(1);
      expect(applyEasing(2, easing)).toBe(1);
    }
  });

  it("interpolates numbers with the selected easing", () => {
    expect(interpolateNumber(10, 20, -1)).toBe(10);
    expect(interpolateNumber(10, 20, 0.5)).toBe(15);
    expect(interpolateNumber(10, 20, 0.5, "ease-in")).toBe(12.5);
    expect(interpolateNumber(10, 20, 2)).toBe(20);
  });
});

describe("value and track sampling", () => {
  it("interpolates nested numeric arrays and records without mutating inputs", () => {
    interface NestedState {
      readonly point: readonly [number, number];
      readonly style: {
        readonly opacity: number;
        readonly visible: boolean;
        readonly label: string;
      };
    }

    const from: NestedState = {
      point: [0, 2],
      style: { opacity: 0, visible: true, label: "before" },
    };
    const to: NestedState = {
      point: [10, 6],
      style: { opacity: 1, visible: false, label: "after" },
    };

    expect(interpolateValue(from, to, 0.5)).toEqual({
      point: [5, 4],
      style: { opacity: 0.5, visible: true, label: "before" },
    });
    expect(from.point).toEqual([0, 2]);
    expect(to.point).toEqual([10, 6]);
    expect(interpolateValue(from, to, 1)).toEqual(to);
  });

  it("holds incompatible values until an interpolation segment completes", () => {
    expect(interpolateValue([1], [2, 3], 0.999)).toEqual([1]);
    expect(interpolateValue([1], [2, 3], 1)).toEqual([2, 3]);
  });

  it("preserves exact endpoint shapes when state keys change", () => {
    const from: Record<string, number> = { removed: 1 };
    const to: Record<string, number> = { added: 2 };

    expect(interpolateValue(from, to, -1)).toBe(from);
    expect(interpolateValue(from, to, 2)).toBe(to);
  });

  it("samples continuous tracks before, between, and after endpoints", () => {
    const keyframes = [
      { timeMs: 100, value: 10, easing: "ease-in" as const },
      { timeMs: 300, value: 30 },
    ];

    expect(sampleContinuousTrack(keyframes, 0)).toBe(10);
    expect(sampleContinuousTrack(keyframes, 200)).toBe(15);
    expect(sampleContinuousTrack(keyframes, 300)).toBe(30);
    expect(sampleContinuousTrack(keyframes, 900)).toBe(30);
    expect(sampleContinuousTrack([], 100)).toBeUndefined();
  });

  it("sorts tracks without mutation and lets the last duplicate keyframe win", () => {
    const keyframes = [
      { timeMs: 100, value: "first-at-100" },
      { timeMs: 0, value: "start" },
      { timeMs: 100, value: "last-at-100" },
    ] as const;

    expect(sampleDiscreteTrack(keyframes, 99)).toBe("start");
    expect(sampleDiscreteTrack(keyframes, 100)).toBe("last-at-100");
    expect(keyframes[0].value).toBe("first-at-100");
  });

  it("returns no discrete value before the first cue", () => {
    expect(
      sampleDiscreteTrack([{ timeMs: 20, value: "later" }], 19),
    ).toBeUndefined();
  });
});

describe("timeline frames", () => {
  it("samples synchronized caption, equation, object, and camera state", () => {
    const frame = sampleTimeline(timeline, 500);

    expect(frame.timeMs).toBe(500);
    expect(frame.progress).toBe(0.5);
    expect(frame.caption).toBe(intro);
    expect(frame.equationHighlights).toBe(outputHighlight);
    expect(frame.objects.arrow).toEqual({
      position: [2.5, 1, -0.5],
      opacity: 0.25,
      visible: true,
      label: "x",
    });
    expect(frame.camera?.position.x).toBe(5);
    expect(frame.activeCheckpoint?.id).toBe("middle");
    expect(frame.reducedMotion).toBe(false);
  });

  it("clamps the requested frame to timeline endpoints", () => {
    expect(sampleTimeline(timeline, -500).timeMs).toBe(0);
    const last = sampleTimeline(timeline, 5_000);
    expect(last.timeMs).toBe(1_000);
    expect(last.progress).toBe(1);
    expect(last.caption).toBe(result);
    expect(last.objects.arrow?.position).toEqual([10, 4, -2]);
  });

  it("uses authored static states rather than intermediate motion when reduced", () => {
    const frame = sampleTimeline(timeline, 750, { reducedMotion: true });

    expect(frame.timeMs).toBe(750);
    expect(frame.caption).toBe(result);
    expect(frame.equationHighlights).toBe(outputHighlight);
    expect(frame.objects.arrow).toEqual({
      position: [0, 0, 0],
      opacity: 0,
      visible: true,
      label: "x",
    });
    expect(frame.camera).toEqual(camera(0));
    expect(frame.reducedMotion).toBe(true);
  });

  it("uses first visual values before their first keyframes in both modes", () => {
    const delayed: Timeline<{ item: { x: number } }, CameraState> = {
      id: "delayed",
      durationMs: 100,
      checkpoints: [],
      tracks: {
        objects: {
          item: [{ timeMs: 50, value: { x: 3 } }],
        },
        camera: [{ timeMs: 50, value: camera(3) }],
      },
    };

    expect(sampleTimeline(delayed, 0).objects.item).toEqual({ x: 3 });
    expect(sampleTimeline(delayed, 0, { reducedMotion: true }).camera).toEqual(
      camera(3),
    );
  });

  it("returns neutral cue and visual values for missing tracks", () => {
    const empty: Timeline = {
      id: "empty",
      durationMs: 100,
      checkpoints: [],
      tracks: {},
    };

    expect(sampleTimeline(empty, 50)).toMatchObject({
      caption: null,
      equationHighlights: [],
      objects: {},
      camera: null,
      activeCheckpoint: null,
    });
  });
});

describe("playhead and checkpoint navigation", () => {
  it("converts between clamped playheads and normalized progress", () => {
    expect(playheadToProgress(250, 1_000)).toBe(0.25);
    expect(playheadToProgress(2_000, 1_000)).toBe(1);
    expect(playheadToProgress(20, 0)).toBe(0);
    expect(progressToPlayhead(0.25, 1_000)).toBe(250);
    expect(progressToPlayhead(-1, 1_000)).toBe(0);
    expect(progressToPlayhead(2, 1_000)).toBe(1_000);
  });

  it("advances by elapsed time and speed, stopping at the end", () => {
    expect(advancePlayhead(100, 200, 1_000, { speed: 2 })).toEqual({
      timeMs: 500,
      reachedEnd: false,
    });
    expect(advancePlayhead(900, 200, 1_000)).toEqual({
      timeMs: 1_000,
      reachedEnd: true,
    });
    expect(advancePlayhead(50, 100, 0)).toEqual({
      timeMs: 0,
      reachedEnd: true,
    });
  });

  it("loops deterministically and reports crossing the end", () => {
    expect(advancePlayhead(900, 250, 1_000, { loop: true })).toEqual({
      timeMs: 150,
      reachedEnd: true,
    });
    expect(advancePlayhead(100, Number.NaN, 1_000)).toEqual({
      timeMs: 100,
      reachedEnd: false,
    });
    expect(advancePlayhead(1_000, 0, 1_000, { loop: true })).toEqual({
      timeMs: 1_000,
      reachedEnd: true,
    });
  });

  it("finds checkpoints in time order even when authored out of order", () => {
    expect(getActiveCheckpoint(timeline, 500)?.id).toBe("middle");
    expect(getPreviousCheckpoint(timeline, 500)?.id).toBe("start");
    expect(getNextCheckpoint(timeline, 500)?.id).toBe("result");
    expect(getPreviousCheckpoint(timeline, 0)).toBeNull();
    expect(getNextCheckpoint(timeline, 1_000)).toBeNull();
  });

  it("looks up and seeks checkpoint IDs without fabricating missing targets", () => {
    expect(getCheckpointById(timeline, "middle")?.label).toBe("Transformation");
    expect(getCheckpointById(timeline, "missing")).toBeNull();
    expect(seekToCheckpoint(timeline, "middle")).toBe(500);
    expect(seekToCheckpoint(timeline, "missing")).toBeNull();
  });
});
