import { describe, expect, it } from "vitest";

import {
  lineSubspaceEndpoints,
  planePatchCorners,
  type LineSubspace3D,
  type PlanePatch3D,
} from "@/lib/visual/three-geometry";

describe("shared three-dimensional subspace geometry", () => {
  it("builds a finite translucent-plane patch contract from two directions", () => {
    const patch: PlanePatch3D = {
      basis: [
        [2, 0, 0],
        [1, 3, 0],
      ],
      extent: 2,
      opacity: 0.18,
      label: "Column-space plane",
    };
    const corners = planePatchCorners(patch);
    expect(corners).toEqual([
      [-2, -2, 0],
      [2, -2, 0],
      [2, 2, 0],
      [-2, 2, 0],
    ]);
    expect(patch.opacity).toBeLessThan(1);
  });

  it("builds a centered line-subspace segment with bounded extent", () => {
    const line: LineSubspace3D = {
      direction: [0, 0, 4],
      extent: 5,
      label: "Rank-one image",
    };
    expect(lineSubspaceEndpoints(line)).toEqual([
      [0, 0, -5],
      [0, 0, 5],
    ]);
  });

  it("declines degenerate plane and line inputs", () => {
    expect(
      planePatchCorners({
        basis: [
          [1, 0, 0],
          [2, 0, 0],
        ],
      }),
    ).toBeNull();
    expect(lineSubspaceEndpoints({ direction: [0, 0, 0] })).toBeNull();
  });
});
