import type { RowReductionResult } from "./elimination";
import { reducedRowEchelonForm } from "./elimination";
import {
  matrixMode,
  matrixShape,
  multiplyMatrixVector,
  scaleAwareTolerance,
} from "./matrix";
import { Rational } from "./rational";
import { assertFiniteNumeric, numericToNumber } from "./scalar";
import type {
  ArithmeticMode,
  MathMatrix,
  MathVector,
  Numeric,
  NumericalPolicy,
} from "./types";
import { LinearAlgebraError } from "./types";

export type SystemClassification = "unique" | "infinite" | "inconsistent";

export interface LinearSystemSolution {
  readonly classification: SystemClassification;
  readonly mode: ArithmeticMode;
  readonly coefficientRank: number;
  readonly augmentedRank: number;
  readonly pivotVariables: readonly number[];
  readonly freeVariables: readonly number[];
  readonly particularSolution: readonly Numeric[] | null;
  readonly directionVectors: readonly (readonly Numeric[])[];
  readonly rref: Numeric[][];
  readonly reduction: RowReductionResult;
  readonly contradictionRows: readonly number[];
  readonly residual: readonly Numeric[] | null;
  readonly toleranceSensitive: boolean;
}

export function augmentMatrix(
  coefficients: MathMatrix,
  rightHandSide: MathVector,
): Numeric[][] {
  const { rows } = matrixShape(coefficients);
  if (rightHandSide.length !== rows) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      `The right-hand side needs ${rows} entries, not ${rightHandSide.length}.`,
    );
  }
  rightHandSide.forEach(assertFiniteNumeric);
  return coefficients.map((row, index) => [...row, rightHandSide[index]]);
}

function isZero(
  value: Numeric,
  mode: ArithmeticMode,
  tolerance: number,
): boolean {
  return mode === "exact"
    ? (value as Rational).isZero()
    : Math.abs(numericToNumber(value)) <= tolerance;
}

function zero(mode: ArithmeticMode): Numeric {
  return mode === "exact" ? Rational.ZERO : 0;
}

function one(mode: ArithmeticMode): Numeric {
  return mode === "exact" ? Rational.ONE : 1;
}

function negate(value: Numeric, mode: ArithmeticMode): Numeric {
  return mode === "exact"
    ? (value as Rational).negate()
    : -numericToNumber(value);
}

function subtract(
  left: Numeric,
  right: Numeric,
  mode: ArithmeticMode,
): Numeric {
  return mode === "exact"
    ? (left as Rational).subtract(right as Rational)
    : numericToNumber(left) - numericToNumber(right);
}

function coefficientPivots(
  reduction: RowReductionResult,
  variableCount: number,
): readonly { row: number; column: number }[] {
  return reduction.pivotPositions.filter(
    (pivot) => pivot.column < variableCount,
  );
}

export function solveLinearSystem(
  coefficients: MathMatrix,
  rightHandSide: MathVector,
  policy: NumericalPolicy = {},
): LinearSystemSolution {
  const { columns: variableCount } = matrixShape(coefficients);
  const augmented = augmentMatrix(coefficients, rightHandSide);
  const mode = matrixMode(augmented);

  // A system has one numerical scale: tau(A). Computing a second tolerance
  // from [A|b] lets a large right-hand side erase valid coefficient pivots.
  // When any input is approximate, reduce the coefficient matrix in the same
  // approximate arithmetic mode as the augmented matrix as well.
  const reductionPolicy =
    mode === "approximate"
      ? { tolerance: scaleAwareTolerance(coefficients, policy) }
      : policy;
  const coefficientInput =
    mode === "approximate"
      ? coefficients.map((row) => row.map(numericToNumber))
      : coefficients;
  const reduction = reducedRowEchelonForm(augmented, reductionPolicy);
  const coefficientReduction = reducedRowEchelonForm(
    coefficientInput,
    reductionPolicy,
  );
  const coefficientRank = coefficientReduction.rank;
  const augmentedRank = reduction.rank;

  const contradictionRows = reduction.pivotPositions
    .filter((pivot) => pivot.column === variableCount)
    .map((pivot) => pivot.row);

  const pivots = coefficientPivots(reduction, variableCount);
  const pivotVariables = pivots.map((pivot) => pivot.column);
  const pivotSet = new Set(pivotVariables);
  const freeVariables = Array.from(
    { length: variableCount },
    (_, index) => index,
  ).filter((index) => !pivotSet.has(index));

  const classification: SystemClassification =
    contradictionRows.length > 0 || coefficientRank < augmentedRank
      ? "inconsistent"
      : coefficientRank === variableCount
        ? "unique"
        : "infinite";

  if (classification === "inconsistent") {
    return {
      classification,
      mode,
      coefficientRank,
      augmentedRank,
      pivotVariables,
      freeVariables,
      particularSolution: null,
      directionVectors: [],
      rref: reduction.matrix,
      reduction,
      contradictionRows,
      residual: null,
      toleranceSensitive:
        reduction.toleranceSensitive || coefficientReduction.toleranceSensitive,
    };
  }

  const particularSolution: Numeric[] = Array.from(
    { length: variableCount },
    () => zero(mode),
  );
  pivots.forEach((pivot) => {
    particularSolution[pivot.column] =
      reduction.matrix[pivot.row][variableCount];
  });

  const directionVectors = freeVariables.map((freeVariable) => {
    const direction: Numeric[] = Array.from({ length: variableCount }, () =>
      zero(mode),
    );
    direction[freeVariable] = one(mode);
    pivots.forEach((pivot) => {
      direction[pivot.column] = negate(
        reduction.matrix[pivot.row][freeVariable],
        mode,
      );
    });
    return direction;
  });

  const reconstructed = multiplyMatrixVector(coefficients, particularSolution);
  const residual = reconstructed.map((value, index) =>
    subtract(value, rightHandSide[index], mode),
  );

  return {
    classification,
    mode,
    coefficientRank,
    augmentedRank,
    pivotVariables,
    freeVariables,
    particularSolution,
    directionVectors,
    rref: reduction.matrix,
    reduction,
    contradictionRows,
    residual,
    toleranceSensitive:
      reduction.toleranceSensitive || coefficientReduction.toleranceSensitive,
  };
}

export function satisfiesLinearSystem(
  coefficients: MathMatrix,
  rightHandSide: MathVector,
  candidate: MathVector,
  policy: NumericalPolicy = {},
): boolean {
  const output = multiplyMatrixVector(coefficients, candidate);
  if (output.length !== rightHandSide.length) {
    return false;
  }
  const mode =
    matrixMode(coefficients) === "exact" &&
    rightHandSide.every((value) => value instanceof Rational) &&
    candidate.every((value) => value instanceof Rational)
      ? "exact"
      : "approximate";
  const tolerance =
    mode === "exact" ? 0 : scaleAwareTolerance(coefficients, policy);
  return output.every((value, index) =>
    isZero(subtract(value, rightHandSide[index], mode), mode, tolerance),
  );
}
