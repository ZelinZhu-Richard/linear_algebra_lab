export type VectorTuple3 = readonly [number, number, number];

export interface PlanePatch3D {
  /**
   * Two independent directions in the plane. SpanLab should pass its two
   * displayed spanning vectors; a rank-two RankLab can pass two column-space
   * basis vectors.
   */
  readonly basis: readonly [VectorTuple3, VectorTuple3];
  readonly origin?: VectorTuple3;
  readonly extent?: number;
  readonly color?: string;
  readonly opacity?: number;
  readonly label?: string;
}

export interface LineSubspace3D {
  /**
   * A nonzero direction through the origin. RankLab and SpanLab should pass
   * the first nonzero basis vector when the represented subspace has rank one.
   */
  readonly direction: VectorTuple3;
  readonly origin?: VectorTuple3;
  readonly extent?: number;
  readonly color?: string;
  readonly opacity?: number;
  readonly label?: string;
}

const ZERO: VectorTuple3 = [0, 0, 0];

const finiteTuple = (value: VectorTuple3): boolean =>
  value.every(Number.isFinite);

const add = (left: VectorTuple3, right: VectorTuple3): VectorTuple3 => [
  left[0] + right[0],
  left[1] + right[1],
  left[2] + right[2],
];

const scale = (value: VectorTuple3, factor: number): VectorTuple3 => [
  value[0] * factor,
  value[1] * factor,
  value[2] * factor,
];

const subtract = (left: VectorTuple3, right: VectorTuple3): VectorTuple3 => [
  left[0] - right[0],
  left[1] - right[1],
  left[2] - right[2],
];

const dot = (left: VectorTuple3, right: VectorTuple3): number =>
  left[0] * right[0] + left[1] * right[1] + left[2] * right[2];

const normalize = (value: VectorTuple3): VectorTuple3 | null => {
  if (!finiteTuple(value)) return null;
  const length = Math.hypot(...value);
  return length <= 1e-9 ? null : scale(value, 1 / length);
};

const safeExtent = (extent: number | undefined): number =>
  Number.isFinite(extent) && (extent ?? 0) > 0
    ? Math.min(100, Math.max(0.25, extent!))
    : 3;

export function planePatchCorners(
  patch: PlanePatch3D,
): readonly [VectorTuple3, VectorTuple3, VectorTuple3, VectorTuple3] | null {
  const origin = patch.origin ?? ZERO;
  if (!finiteTuple(origin)) return null;
  const first = normalize(patch.basis[0]);
  if (!first) return null;
  const secondProjection = scale(first, dot(patch.basis[1], first));
  const second = normalize(subtract(patch.basis[1], secondProjection));
  if (!second) return null;
  const extent = safeExtent(patch.extent);
  const u = scale(first, extent);
  const v = scale(second, extent);
  return [
    subtract(subtract(origin, u), v),
    add(subtract(origin, v), u),
    add(add(origin, u), v),
    add(subtract(origin, u), v),
  ];
}

export function lineSubspaceEndpoints(
  line: LineSubspace3D,
): readonly [VectorTuple3, VectorTuple3] | null {
  const origin = line.origin ?? ZERO;
  if (!finiteTuple(origin)) return null;
  const direction = normalize(line.direction);
  if (!direction) return null;
  const delta = scale(direction, safeExtent(line.extent));
  return [subtract(origin, delta), add(origin, delta)];
}
