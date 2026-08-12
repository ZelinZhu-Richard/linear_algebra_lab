import { reducedRowEchelonForm } from "./elimination";
import { matrixColumn, matrixShape } from "./matrix";
import { Rational } from "./rational";
import { numericToNumber } from "./scalar";
import type {
  ArithmeticMode,
  MathMatrix,
  Numeric,
  NumericalPolicy,
  PivotPosition,
} from "./types";

export interface FundamentalSpaces {
  readonly rank: number;
  readonly nullity: number;
  readonly pivotPositions: readonly PivotPosition[];
  readonly pivotColumns: readonly number[];
  readonly freeColumns: readonly number[];
  readonly columnSpaceBasis: readonly (readonly Numeric[])[];
  readonly rowSpaceBasis: readonly (readonly Numeric[])[];
  readonly nullSpaceBasis: readonly (readonly Numeric[])[];
  readonly oneToOne: boolean;
  readonly onto: boolean;
  readonly invertible: boolean;
  readonly rref: Numeric[][];
  readonly mode: ArithmeticMode;
  readonly tolerance: number;
  readonly toleranceSensitive: boolean;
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

export function analyzeFundamentalSpaces(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): FundamentalSpaces {
  const { rows, columns } = matrixShape(matrix);
  const reduction = reducedRowEchelonForm(matrix, policy);
  const { mode, tolerance } = reduction;
  const pivotRowsByColumn = new Map(
    reduction.pivotPositions.map((pivot) => [pivot.column, pivot.row]),
  );

  const nullSpaceBasis = reduction.freeColumns.map((freeColumn) => {
    const vector: Numeric[] = Array.from({ length: columns }, () => zero(mode));
    vector[freeColumn] = one(mode);
    reduction.pivotColumns.forEach((pivotColumn) => {
      const pivotRow = pivotRowsByColumn.get(pivotColumn);
      if (pivotRow !== undefined) {
        vector[pivotColumn] = negate(
          reduction.matrix[pivotRow][freeColumn],
          mode,
        );
      }
    });
    return vector;
  });

  // RREF places its nonzero rows first. Using the input-scale tau(A) on
  // normalized pivot rows can otherwise call a pivot 1 "zero" for large A.
  const rowSpaceBasis = reduction.matrix
    .slice(0, reduction.rank)
    .map((row) => [...row]);
  const columnSpaceBasis = reduction.pivotColumns.map((column) =>
    matrixColumn(matrix, column),
  );

  return {
    rank: reduction.rank,
    nullity: columns - reduction.rank,
    pivotPositions: reduction.pivotPositions,
    pivotColumns: reduction.pivotColumns,
    freeColumns: reduction.freeColumns,
    columnSpaceBasis,
    rowSpaceBasis,
    nullSpaceBasis,
    oneToOne: reduction.rank === columns,
    onto: reduction.rank === rows,
    invertible: rows === columns && reduction.rank === columns,
    rref: reduction.matrix,
    mode,
    tolerance,
    toleranceSensitive: reduction.toleranceSensitive,
  };
}

export function nullSpaceBasis(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): readonly (readonly Numeric[])[] {
  return analyzeFundamentalSpaces(matrix, policy).nullSpaceBasis;
}

export function columnSpaceBasis(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): readonly (readonly Numeric[])[] {
  return analyzeFundamentalSpaces(matrix, policy).columnSpaceBasis;
}

export function rowSpaceBasis(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): readonly (readonly Numeric[])[] {
  return analyzeFundamentalSpaces(matrix, policy).rowSpaceBasis;
}

export function matrixNullity(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): number {
  return analyzeFundamentalSpaces(matrix, policy).nullity;
}

export function isOneToOne(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): boolean {
  return analyzeFundamentalSpaces(matrix, policy).oneToOne;
}

export function isOnto(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): boolean {
  return analyzeFundamentalSpaces(matrix, policy).onto;
}

export const nullity = matrixNullity;
export const oneToOne = isOneToOne;
export const onto = isOnto;
