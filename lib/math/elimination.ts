import {
  cloneMatrix,
  matrixMode,
  matrixShape,
  scaleAwareTolerance,
} from "./matrix";
import { Rational } from "./rational";
import { numericToNumber, numericToString } from "./scalar";
import type {
  ArithmeticMode,
  MathMatrix,
  Numeric,
  NumericalPolicy,
  PivotPosition,
} from "./types";
import { LinearAlgebraError } from "./types";

export type RowOperation =
  | {
      readonly kind: "swap";
      readonly firstRow: number;
      readonly secondRow: number;
      readonly notation: string;
    }
  | {
      readonly kind: "scale";
      readonly row: number;
      readonly factor: Numeric;
      readonly notation: string;
    }
  | {
      readonly kind: "replace";
      readonly targetRow: number;
      readonly sourceRow: number;
      readonly factor: Numeric;
      readonly notation: string;
    };

export interface RowReductionStep {
  readonly index: number;
  readonly phase: "forward" | "backward";
  readonly operation: RowOperation;
  readonly before: Numeric[][];
  readonly after: Numeric[][];
  readonly pivot: PivotPosition;
}

export interface RowReductionResult {
  readonly form: "ref" | "rref";
  readonly mode: ArithmeticMode;
  readonly matrix: Numeric[][];
  /** The normalized forward-elimination result before backward elimination. */
  readonly ref: Numeric[][];
  readonly pivotPositions: readonly PivotPosition[];
  readonly pivotColumns: readonly number[];
  readonly freeColumns: readonly number[];
  readonly rank: number;
  readonly steps: readonly RowReductionStep[];
  readonly tolerance: number;
  readonly toleranceSensitive: boolean;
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

function isOne(value: Numeric, mode: ArithmeticMode): boolean {
  return mode === "exact"
    ? (value as Rational).isOne()
    : Math.abs(numericToNumber(value) - 1) <= Number.EPSILON * 16;
}

function negate(value: Numeric, mode: ArithmeticMode): Numeric {
  return mode === "exact"
    ? (value as Rational).negate()
    : -numericToNumber(value);
}

function reciprocal(value: Numeric, mode: ArithmeticMode): Numeric {
  return mode === "exact"
    ? (value as Rational).reciprocal()
    : 1 / numericToNumber(value);
}

function multiply(
  left: Numeric,
  right: Numeric,
  mode: ArithmeticMode,
): Numeric {
  return mode === "exact"
    ? (left as Rational).multiply(right as Rational)
    : numericToNumber(left) * numericToNumber(right);
}

function add(left: Numeric, right: Numeric, mode: ArithmeticMode): Numeric {
  return mode === "exact"
    ? (left as Rational).add(right as Rational)
    : numericToNumber(left) + numericToNumber(right);
}

function normalizeApproximate(
  value: number,
  tolerance: number,
  thresholdZero: boolean,
): number {
  if (!Number.isFinite(value)) {
    throw new LinearAlgebraError(
      "invalid-number",
      "Row reduction produced a non-finite value.",
    );
  }
  if (thresholdZero && Math.abs(value) <= tolerance) {
    return 0;
  }
  if (Math.abs(value - 1) <= Number.EPSILON * 16) {
    return 1;
  }
  if (Math.abs(value + 1) <= Number.EPSILON * 16) {
    return -1;
  }
  return value;
}

function normalizeMatrix(
  matrix: MathMatrix,
  mode: ArithmeticMode,
  tolerance: number,
  thresholdZeros = false,
): Numeric[][] {
  return matrix.map((row) =>
    row.map((value) =>
      mode === "exact"
        ? (value as Rational)
        : normalizeApproximate(
            numericToNumber(value),
            tolerance,
            thresholdZeros,
          ),
    ),
  );
}

function assertRowIndex(row: number, rowCount: number): void {
  if (!Number.isInteger(row) || row < 0 || row >= rowCount) {
    throw new RangeError(`Row ${row + 1} is outside the matrix.`);
  }
}

export function rowSwap(firstRow: number, secondRow: number): RowOperation {
  return {
    kind: "swap",
    firstRow,
    secondRow,
    notation: `R${firstRow + 1} ↔ R${secondRow + 1}`,
  };
}

export function rowScale(row: number, factor: Numeric): RowOperation {
  return {
    kind: "scale",
    row,
    factor,
    notation: `R${row + 1} ← ${numericToString(factor)}R${row + 1}`,
  };
}

export function rowReplacement(
  targetRow: number,
  sourceRow: number,
  factor: Numeric,
): RowOperation {
  const formatted = numericToString(factor);
  const factorText = formatted.startsWith("-")
    ? `- ${formatted.slice(1)}`
    : `+ ${formatted}`;
  return {
    kind: "replace",
    targetRow,
    sourceRow,
    factor,
    notation: `R${targetRow + 1} ← R${targetRow + 1} ${factorText}R${sourceRow + 1}`,
  };
}

/** Apply exactly one elementary row operation. */
export function applyRowOperation(
  matrix: MathMatrix,
  operation: RowOperation,
  policy: NumericalPolicy = {},
): Numeric[][] {
  const { rows } = matrixShape(matrix);
  const mode = matrixMode(matrix);
  const tolerance = mode === "exact" ? 0 : scaleAwareTolerance(matrix, policy);
  const result = normalizeMatrix(matrix, mode, tolerance);

  if (operation.kind === "swap") {
    assertRowIndex(operation.firstRow, rows);
    assertRowIndex(operation.secondRow, rows);
    [result[operation.firstRow], result[operation.secondRow]] = [
      result[operation.secondRow],
      result[operation.firstRow],
    ];
    return result;
  }

  const factor =
    mode === "exact" ? operation.factor : numericToNumber(operation.factor);
  if (mode === "exact" && !(factor instanceof Rational)) {
    throw new TypeError("An exact row operation requires an exact factor.");
  }

  if (operation.kind === "scale") {
    assertRowIndex(operation.row, rows);
    const factorIsZero =
      mode === "exact"
        ? (factor as Rational).isZero()
        : numericToNumber(factor) === 0;
    if (factorIsZero) {
      throw new RangeError(
        "Scaling a row by zero is not an elementary operation.",
      );
    }
    result[operation.row] = result[operation.row].map((entry) =>
      multiply(entry, factor, mode),
    );
    return normalizeMatrix(result, mode, tolerance);
  }

  assertRowIndex(operation.targetRow, rows);
  assertRowIndex(operation.sourceRow, rows);
  if (operation.targetRow === operation.sourceRow) {
    throw new RangeError(
      "A row replacement requires distinct source and target rows.",
    );
  }
  result[operation.targetRow] = result[operation.targetRow].map(
    (entry, column) =>
      add(
        entry,
        multiply(factor, result[operation.sourceRow][column], mode),
        mode,
      ),
  );
  return normalizeMatrix(result, mode, tolerance);
}

function selectPivotRow(
  matrix: MathMatrix,
  startRow: number,
  column: number,
  mode: ArithmeticMode,
  tolerance: number,
): number | null {
  if (mode === "exact") {
    for (let row = startRow; row < matrix.length; row += 1) {
      if (!isZero(matrix[row][column], mode, tolerance)) {
        return row;
      }
    }
    return null;
  }

  let selected = startRow;
  let largest = 0;
  for (let row = startRow; row < matrix.length; row += 1) {
    const magnitude = Math.abs(numericToNumber(matrix[row][column]));
    if (magnitude > largest) {
      largest = magnitude;
      selected = row;
    }
  }
  return largest <= tolerance ? null : selected;
}

function operationProducesNearThresholdValue(
  matrix: MathMatrix,
  operation: RowOperation,
  tolerance: number,
): boolean {
  if (operation.kind === "swap") return false;

  const isNearThreshold = (value: number): boolean => {
    const magnitude = Math.abs(value);
    return magnitude > 0 && magnitude <= tolerance * 100;
  };

  if (operation.kind === "scale") {
    const factor = numericToNumber(operation.factor);
    return matrix[operation.row].some((entry) =>
      isNearThreshold(numericToNumber(entry) * factor),
    );
  }

  const factor = numericToNumber(operation.factor);
  return matrix[operation.targetRow].some((entry, column) =>
    isNearThreshold(
      numericToNumber(entry) +
        factor * numericToNumber(matrix[operation.sourceRow][column]),
    ),
  );
}

function reduce(
  source: MathMatrix,
  reduced: boolean,
  policy: NumericalPolicy,
): RowReductionResult {
  const { rows, columns } = matrixShape(source);
  const mode = matrixMode(source);
  const tolerance = mode === "exact" ? 0 : scaleAwareTolerance(source, policy);
  let matrix = normalizeMatrix(source, mode, tolerance, true);
  const steps: RowReductionStep[] = [];
  const pivots: PivotPosition[] = [];
  let activeRow = 0;
  let toleranceSensitive =
    mode === "approximate" &&
    source.some((row) =>
      row.some((value) => {
        const numeric = numericToNumber(value);
        const magnitude = Math.abs(numeric);
        return magnitude > 0 && magnitude <= tolerance * 100;
      }),
    );

  const record = (
    operation: RowOperation,
    phase: RowReductionStep["phase"],
    pivot: PivotPosition,
  ): void => {
    const before = cloneMatrix(matrix);
    if (
      mode === "approximate" &&
      operationProducesNearThresholdValue(before, operation, tolerance)
    ) {
      toleranceSensitive = true;
    }
    const after = applyRowOperation(matrix, operation, {
      tolerance: mode === "exact" ? undefined : tolerance,
    });
    steps.push({
      index: steps.length,
      phase,
      operation,
      before,
      after: cloneMatrix(after),
      pivot,
    });
    matrix = after;
  };

  for (let column = 0; column < columns && activeRow < rows; column += 1) {
    const selected = selectPivotRow(matrix, activeRow, column, mode, tolerance);
    if (selected === null) {
      continue;
    }

    const pivotPosition = { row: activeRow, column };
    if (selected !== activeRow) {
      record(rowSwap(activeRow, selected), "forward", pivotPosition);
    }

    const pivotValue = matrix[activeRow][column];
    if (
      mode === "approximate" &&
      Math.abs(numericToNumber(pivotValue)) <= tolerance * 100
    ) {
      toleranceSensitive = true;
    }
    if (!isOne(pivotValue, mode)) {
      record(
        rowScale(activeRow, reciprocal(pivotValue, mode)),
        "forward",
        pivotPosition,
      );
    }

    for (let row = activeRow + 1; row < rows; row += 1) {
      const entry = matrix[row][column];
      if (!isZero(entry, mode, tolerance)) {
        record(
          rowReplacement(row, activeRow, negate(entry, mode)),
          "forward",
          pivotPosition,
        );
      }
    }

    pivots.push(pivotPosition);
    activeRow += 1;
  }

  const refMatrix = cloneMatrix(matrix);

  if (reduced) {
    for (let pivotIndex = pivots.length - 1; pivotIndex >= 0; pivotIndex -= 1) {
      const pivot = pivots[pivotIndex];
      for (let row = pivot.row - 1; row >= 0; row -= 1) {
        const entry = matrix[row][pivot.column];
        // Forward pivot tests happen on the input scale and use tau(A).
        // Rows above a pivot have already been normalized, so applying the
        // original absolute threshold here can erase meaningful ratios when
        // ||A|| is large (for example, treating 1/2 as zero when tau(A)=1).
        const entryIsZero =
          mode === "exact"
            ? (entry as Rational).isZero()
            : Math.abs(numericToNumber(entry)) <= Number.EPSILON * 16;
        if (!entryIsZero) {
          record(
            rowReplacement(row, pivot.row, negate(entry, mode)),
            "backward",
            pivot,
          );
        }
      }
    }
  }

  const pivotColumns = pivots.map((pivot) => pivot.column);
  const pivotColumnSet = new Set(pivotColumns);
  return {
    form: reduced ? "rref" : "ref",
    mode,
    matrix: cloneMatrix(matrix),
    ref: refMatrix,
    pivotPositions: pivots,
    pivotColumns,
    freeColumns: Array.from({ length: columns }, (_, index) => index).filter(
      (index) => !pivotColumnSet.has(index),
    ),
    rank: pivots.length,
    steps,
    tolerance,
    toleranceSensitive,
  };
}

export function rowEchelonForm(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): RowReductionResult {
  return reduce(matrix, false, policy);
}

export function reducedRowEchelonForm(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): RowReductionResult {
  return reduce(matrix, true, policy);
}

export const ref = rowEchelonForm;
export const rref = reducedRowEchelonForm;

export function matrixRank(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): number {
  return rowEchelonForm(matrix, policy).rank;
}

export const rank = matrixRank;

export function replayRowOperations(
  matrix: MathMatrix,
  operations: readonly RowOperation[],
  policy: NumericalPolicy = {},
): Numeric[][] {
  const mode = matrixMode(matrix);
  const stableTolerance =
    mode === "exact" ? 0 : scaleAwareTolerance(matrix, policy);
  const stablePolicy =
    mode === "approximate" ? { tolerance: stableTolerance } : policy;
  return operations.reduce(
    (current, operation) => applyRowOperation(current, operation, stablePolicy),
    normalizeMatrix(matrix, mode, stableTolerance, true),
  );
}
