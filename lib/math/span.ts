import { matrixFromColumns, multiplyMatrixVector } from "./matrix";
import { analyzeFundamentalSpaces } from "./spaces";
import { solveLinearSystem } from "./systems";
import type { MathVector, Numeric, NumericalPolicy } from "./types";
import { LinearAlgebraError } from "./types";

export interface SpanMembership {
  readonly belongs: boolean;
  readonly coefficients: readonly Numeric[] | null;
  readonly solutionDirections: readonly (readonly Numeric[])[];
  readonly reconstruction: readonly Numeric[] | null;
  readonly exact: boolean;
  readonly toleranceSensitive: boolean;
}

export interface VectorSetAnalysis {
  readonly ambientDimension: number;
  readonly vectorCount: number;
  readonly rank: number;
  readonly spanDimension: number;
  readonly independent: boolean;
  readonly dependent: boolean;
  readonly spansAmbientSpace: boolean;
  readonly isBasisForAmbientSpace: boolean;
  readonly pivotColumns: readonly number[];
  readonly redundantColumns: readonly number[];
  readonly basisVectors: readonly MathVector[];
  readonly dependenceRelation: readonly Numeric[] | null;
}

function validateVectorSet(vectors: readonly MathVector[]): number {
  if (vectors.length === 0 || vectors[0].length === 0) {
    throw new LinearAlgebraError(
      "empty-matrix",
      "At least one nonempty vector is required.",
    );
  }
  const dimension = vectors[0].length;
  if (vectors.some((vector) => vector.length !== dimension)) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      "All vectors must belong to the same ambient space.",
    );
  }
  return dimension;
}

export function testSpanMembership(
  vectors: readonly MathVector[],
  target: MathVector,
  policy: NumericalPolicy = {},
): SpanMembership {
  const dimension = validateVectorSet(vectors);
  if (target.length !== dimension) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      `The target needs ${dimension} components.`,
    );
  }
  const matrix = matrixFromColumns(vectors);
  const solution = solveLinearSystem(matrix, target, policy);
  if (
    solution.classification === "inconsistent" ||
    !solution.particularSolution
  ) {
    return {
      belongs: false,
      coefficients: null,
      solutionDirections: [],
      reconstruction: null,
      exact: solution.mode === "exact",
      toleranceSensitive: solution.toleranceSensitive,
    };
  }
  return {
    belongs: true,
    coefficients: solution.particularSolution,
    solutionDirections: solution.directionVectors,
    reconstruction: multiplyMatrixVector(matrix, solution.particularSolution),
    exact: solution.mode === "exact",
    toleranceSensitive: solution.toleranceSensitive,
  };
}

export function analyzeVectorSet(
  vectors: readonly MathVector[],
  policy: NumericalPolicy = {},
): VectorSetAnalysis {
  const ambientDimension = validateVectorSet(vectors);
  const matrix = matrixFromColumns(vectors);
  const spaces = analyzeFundamentalSpaces(matrix, policy);
  const pivotSet = new Set(spaces.pivotColumns);
  const independent = spaces.rank === vectors.length;
  const dependenceRelation = independent
    ? null
    : (spaces.nullSpaceBasis[0] ?? null);

  return {
    ambientDimension,
    vectorCount: vectors.length,
    rank: spaces.rank,
    spanDimension: spaces.rank,
    independent,
    dependent: !independent,
    spansAmbientSpace: spaces.rank === ambientDimension,
    isBasisForAmbientSpace: independent && spaces.rank === ambientDimension,
    pivotColumns: spaces.pivotColumns,
    redundantColumns: Array.from(
      { length: vectors.length },
      (_, index) => index,
    ).filter((index) => !pivotSet.has(index)),
    basisVectors: spaces.pivotColumns.map((index) => vectors[index]),
    dependenceRelation,
  };
}

export function areVectorsIndependent(
  vectors: readonly MathVector[],
  policy: NumericalPolicy = {},
): boolean {
  return analyzeVectorSet(vectors, policy).independent;
}

export function findDependenceRelation(
  vectors: readonly MathVector[],
  policy: NumericalPolicy = {},
): readonly Numeric[] | null {
  return analyzeVectorSet(vectors, policy).dependenceRelation;
}

export function basisFromVectors(
  vectors: readonly MathVector[],
  policy: NumericalPolicy = {},
): readonly MathVector[] {
  return analyzeVectorSet(vectors, policy).basisVectors;
}

export const spanMembership = testSpanMembership;
