import { describe, expect, it } from "vitest";

import {
  buildTransformationSceneState,
  interpolateTransformationMatrix,
} from "@/lib/visual/transformation-scene";

describe("transformation scene sampling", () => {
  const matrix = [
    [1, 2],
    [3, 4],
  ] as const;

  it("samples A_t = (1-t)I + tA at both endpoints and the midpoint", () => {
    expect(interpolateTransformationMatrix(matrix, 2, 0)).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(interpolateTransformationMatrix(matrix, 2, 0.5)).toEqual([
      [1, 1],
      [1.5, 2.5],
    ]);
    expect(interpolateTransformationMatrix(matrix, 2, 1)).toEqual(matrix);
  });

  it("derives vector and determinant geometry from the sampled matrix", () => {
    const state = buildTransformationSceneState({
      dimension: 2,
      matrix,
      vector: [2, -1],
      progress: 0.5,
    });
    expect(state.progress).toBe(0.5);
    expect(state.columns).toEqual([
      [1, 1.5],
      [1, 2.5],
    ]);
    expect(state.output).toEqual([1, 0.5]);
    expect(state.determinant).toBe(1);
  });

  it("keeps singular and negative comparisons separate from canonical A", () => {
    const source = matrix.map((row) => [...row]);
    const negative = buildTransformationSceneState({
      dimension: 2,
      matrix,
      vector: [1, 1],
      progress: 1,
      storyboardId: "transform-determinant-as-area",
      checkpointId: "negative",
    });
    const singular = buildTransformationSceneState({
      dimension: 2,
      matrix,
      vector: [1, 1],
      progress: 1,
      storyboardId: "transform-determinant-as-area",
      checkpointId: "collapse",
    });

    expect(negative.matrix).toEqual(matrix);
    expect(negative.comparison?.determinant).toBe(-1);
    expect(singular.matrix).toEqual(matrix);
    expect(singular.comparison?.determinant).toBe(0);
    expect(matrix).toEqual(source);
  });

  it("uses valid endpoints for reduced motion and rejects invalid geometry", () => {
    expect(
      buildTransformationSceneState({
        dimension: 2,
        matrix,
        vector: [1, 1],
        progress: 0.25,
        reducedMotion: true,
      }).matrix,
    ).toEqual(matrix);
    expect(() =>
      buildTransformationSceneState({
        dimension: 2,
        matrix: [
          [1, Number.NaN],
          [0, 1],
        ],
        vector: [1, 1],
        progress: 0.5,
      }),
    ).toThrow(/finite 2 by 2 matrix/i);
  });
});
