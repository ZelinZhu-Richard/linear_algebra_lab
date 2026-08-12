export type SceneDimension = 2 | 3;

export type SceneMatrix = readonly (readonly number[])[];

export interface TransformationComparison {
  readonly kind: "negative-orientation" | "singular-collapse";
  readonly label: string;
  readonly matrix: SceneMatrix;
  readonly columns: readonly (readonly number[])[];
  readonly output: readonly number[];
  readonly determinant: number;
}

export interface TransformationSceneState {
  /** The interpolation parameter in A_t = (1 - t)I + tA. */
  readonly progress: number;
  readonly matrix: SceneMatrix;
  readonly columns: readonly (readonly number[])[];
  readonly output: readonly number[];
  readonly determinant: number;
  /** A separate teaching overlay. It never replaces the canonical matrix. */
  readonly comparison: TransformationComparison | null;
}

export interface BuildTransformationSceneStateOptions {
  readonly dimension: SceneDimension;
  readonly matrix: SceneMatrix;
  readonly vector: readonly number[];
  readonly progress: number;
  readonly reducedMotion?: boolean;
  readonly storyboardId?: string;
  readonly checkpointId?: string;
}

const clamp01 = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

function assertFiniteSquareMatrix(
  matrix: SceneMatrix,
  dimension: SceneDimension,
): void {
  if (
    matrix.length !== dimension ||
    matrix.some(
      (row) =>
        row.length !== dimension ||
        row.some((entry) => !Number.isFinite(entry)),
    )
  ) {
    throw new RangeError(
      `A finite ${dimension} by ${dimension} matrix is required.`,
    );
  }
}

function assertFiniteVector(
  vector: readonly number[],
  dimension: SceneDimension,
): void {
  if (
    vector.length !== dimension ||
    vector.some((entry) => !Number.isFinite(entry))
  ) {
    throw new RangeError(`A finite ${dimension}-component vector is required.`);
  }
}

export function interpolateTransformationMatrix(
  matrix: SceneMatrix,
  dimension: SceneDimension,
  progress: number,
): number[][] {
  assertFiniteSquareMatrix(matrix, dimension);
  const t = clamp01(progress);
  return Array.from({ length: dimension }, (_, row) =>
    Array.from({ length: dimension }, (_, column) => {
      const identityEntry = row === column ? 1 : 0;
      return (1 - t) * identityEntry + t * matrix[row][column];
    }),
  );
}

export function applySceneMatrix(
  matrix: SceneMatrix,
  vector: readonly number[],
): number[] {
  const dimension = matrix.length as SceneDimension;
  assertFiniteSquareMatrix(matrix, dimension);
  assertFiniteVector(vector, dimension);
  return matrix.map((row) =>
    row.reduce((sum, entry, index) => sum + entry * vector[index], 0),
  );
}

export function sceneMatrixColumns(matrix: SceneMatrix): number[][] {
  const dimension = matrix.length as SceneDimension;
  assertFiniteSquareMatrix(matrix, dimension);
  return Array.from({ length: dimension }, (_, column) =>
    Array.from({ length: dimension }, (_, row) => matrix[row][column]),
  );
}

export function sceneDeterminant(matrix: SceneMatrix): number {
  const dimension = matrix.length as SceneDimension;
  assertFiniteSquareMatrix(matrix, dimension);
  if (dimension === 2) {
    return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
  }
  const [a, b, c] = matrix[0];
  const [d, e, f] = matrix[1];
  const [g, h, i] = matrix[2];
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

export function comparisonMatrixForCheckpoint(
  storyboardId: string | undefined,
  checkpointId: string | undefined,
  dimension: SceneDimension,
): {
  readonly kind: TransformationComparison["kind"];
  readonly label: string;
  readonly matrix: number[][];
} | null {
  if (
    storyboardId === "transform-determinant-as-area" &&
    checkpointId === "negative" &&
    dimension === 2
  ) {
    return {
      kind: "negative-orientation",
      label: "Negative-determinant comparison B",
      matrix: [
        [1, 0],
        [0, -1],
      ],
    };
  }

  const singular2D =
    dimension === 2 &&
    ((storyboardId === "transform-determinant-as-area" &&
      checkpointId === "collapse") ||
      (storyboardId === "transform-inverse-transformation" &&
        checkpointId === "singular-no-inverse"));
  if (singular2D) {
    return {
      kind: "singular-collapse",
      label: "Singular comparison B",
      matrix: [
        [1, 2],
        [0, 0],
      ],
    };
  }

  const singular3D =
    dimension === 3 &&
    ((storyboardId === "transform-determinant-as-volume" &&
      checkpointId === "singular") ||
      (storyboardId === "transform-inverse-transformation" &&
        checkpointId === "singular-no-inverse"));
  if (singular3D) {
    return {
      kind: "singular-collapse",
      label: "Singular comparison plane B",
      matrix: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ],
    };
  }

  return null;
}

export function buildTransformationSceneState({
  dimension,
  matrix,
  vector,
  progress,
  reducedMotion = false,
  storyboardId,
  checkpointId,
}: BuildTransformationSceneStateOptions): TransformationSceneState {
  assertFiniteSquareMatrix(matrix, dimension);
  assertFiniteVector(vector, dimension);
  const normalizedProgress = clamp01(progress);
  const sampledProgress = reducedMotion
    ? normalizedProgress === 0
      ? 0
      : 1
    : normalizedProgress;
  const sampledMatrix = interpolateTransformationMatrix(
    matrix,
    dimension,
    sampledProgress,
  );
  const comparisonSource = comparisonMatrixForCheckpoint(
    storyboardId,
    checkpointId,
    dimension,
  );
  const comparison = comparisonSource
    ? {
        kind: comparisonSource.kind,
        label: comparisonSource.label,
        matrix: comparisonSource.matrix,
        columns: sceneMatrixColumns(comparisonSource.matrix),
        output: applySceneMatrix(comparisonSource.matrix, vector),
        determinant: sceneDeterminant(comparisonSource.matrix),
      }
    : null;

  return {
    progress: sampledProgress,
    matrix: sampledMatrix,
    columns: sceneMatrixColumns(sampledMatrix),
    output: applySceneMatrix(sampledMatrix, vector),
    determinant: sceneDeterminant(sampledMatrix),
    comparison,
  };
}
