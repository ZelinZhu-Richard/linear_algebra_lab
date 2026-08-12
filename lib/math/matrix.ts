import { Rational } from "./rational";
import { arithmeticMode, assertFiniteNumeric, numericToNumber } from "./scalar";
import type {
  ArithmeticMode,
  MathMatrix,
  MathVector,
  MatrixShape,
  Numeric,
  NumericalPolicy,
} from "./types";
import { LinearAlgebraError } from "./types";

export function matrixShape(matrix: MathMatrix): MatrixShape {
  if (matrix.length === 0) {
    throw new LinearAlgebraError(
      "empty-matrix",
      "A matrix must have at least one row.",
    );
  }
  const columns = matrix[0].length;
  if (columns === 0) {
    throw new LinearAlgebraError(
      "empty-matrix",
      "A matrix must have at least one column.",
    );
  }
  if (matrix.some((row) => row.length !== columns)) {
    throw new LinearAlgebraError(
      "ragged-matrix",
      "Every matrix row must have the same number of entries.",
    );
  }
  matrix.forEach((row) => row.forEach(assertFiniteNumeric));
  return { rows: matrix.length, columns };
}

export function cloneMatrix(matrix: MathMatrix): Numeric[][] {
  matrixShape(matrix);
  return matrix.map((row) => [...row]);
}

export function matrixMode(matrix: MathMatrix): ArithmeticMode {
  matrixShape(matrix);
  return arithmeticMode(matrix);
}

export function scaleAwareTolerance(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): number {
  matrixShape(matrix);
  if (policy.tolerance !== undefined) {
    if (!Number.isFinite(policy.tolerance) || policy.tolerance <= 0) {
      throw new RangeError("Tolerance must be a finite positive number.");
    }
    return policy.tolerance;
  }
  const infinityNorm = Math.max(
    ...matrix.map((row) =>
      row.reduce<number>(
        (rowSum, value) => rowSum + Math.abs(numericToNumber(value)),
        0,
      ),
    ),
  );
  if (!Number.isFinite(infinityNorm)) {
    throw new LinearAlgebraError(
      "invalid-number",
      "The matrix scale exceeds the finite numerical range.",
    );
  }
  return 1e-10 * Math.max(1, infinityNorm);
}

export function identityMatrix(
  size: number,
  mode: ArithmeticMode = "exact",
): Numeric[][] {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError("Identity size must be a positive integer.");
  }
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, column) => {
      const value = row === column ? 1 : 0;
      return mode === "exact" ? Rational.fromInteger(value) : value;
    }),
  );
}

export function transposeMatrix(matrix: MathMatrix): Numeric[][] {
  const { rows, columns } = matrixShape(matrix);
  return Array.from({ length: columns }, (_, column) =>
    Array.from({ length: rows }, (_, row) => matrix[row][column]),
  );
}

export function addMatrices(left: MathMatrix, right: MathMatrix): Numeric[][] {
  const leftShape = matrixShape(left);
  const rightShape = matrixShape(right);
  if (
    leftShape.rows !== rightShape.rows ||
    leftShape.columns !== rightShape.columns
  ) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      "Matrices must have the same shape to be added.",
    );
  }
  const exact = matrixMode(left) === "exact" && matrixMode(right) === "exact";
  return left.map((row, rowIndex) =>
    row.map((value, columnIndex) =>
      exact
        ? (value as Rational).add(right[rowIndex][columnIndex] as Rational)
        : numericToNumber(value) +
          numericToNumber(right[rowIndex][columnIndex]),
    ),
  );
}

export function subtractMatrices(
  left: MathMatrix,
  right: MathMatrix,
): Numeric[][] {
  const leftShape = matrixShape(left);
  const rightShape = matrixShape(right);
  if (
    leftShape.rows !== rightShape.rows ||
    leftShape.columns !== rightShape.columns
  ) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      "Matrices must have the same shape to be subtracted.",
    );
  }
  const exact = matrixMode(left) === "exact" && matrixMode(right) === "exact";
  return left.map((row, rowIndex) =>
    row.map((value, columnIndex) =>
      exact
        ? (value as Rational).subtract(right[rowIndex][columnIndex] as Rational)
        : numericToNumber(value) -
          numericToNumber(right[rowIndex][columnIndex]),
    ),
  );
}

export function scaleMatrix(scalar: Numeric, matrix: MathMatrix): Numeric[][] {
  matrixShape(matrix);
  const exact = scalar instanceof Rational && matrixMode(matrix) === "exact";
  return matrix.map((row) =>
    row.map((value) =>
      exact
        ? scalar.multiply(value as Rational)
        : numericToNumber(scalar) * numericToNumber(value),
    ),
  );
}

export function multiplyMatrices(
  left: MathMatrix,
  right: MathMatrix,
): Numeric[][] {
  const leftShape = matrixShape(left);
  const rightShape = matrixShape(right);
  if (leftShape.columns !== rightShape.rows) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      `Cannot multiply ${leftShape.rows}x${leftShape.columns} by ${rightShape.rows}x${rightShape.columns}.`,
    );
  }
  const exact = matrixMode(left) === "exact" && matrixMode(right) === "exact";
  return Array.from({ length: leftShape.rows }, (_, row) =>
    Array.from({ length: rightShape.columns }, (_, column) => {
      if (exact) {
        let total = Rational.ZERO;
        for (let index = 0; index < leftShape.columns; index += 1) {
          total = total.add(
            (left[row][index] as Rational).multiply(
              right[index][column] as Rational,
            ),
          );
        }
        return total;
      }
      let total = 0;
      for (let index = 0; index < leftShape.columns; index += 1) {
        total +=
          numericToNumber(left[row][index]) *
          numericToNumber(right[index][column]);
      }
      return total;
    }),
  );
}

export function multiplyMatrixVector(
  matrix: MathMatrix,
  vector: MathVector,
): Numeric[] {
  const { rows, columns } = matrixShape(matrix);
  if (columns !== vector.length) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      `A ${rows}x${columns} matrix requires a ${columns}-component vector.`,
    );
  }
  return multiplyMatrices(
    matrix,
    vector.map((value) => [value]),
  ).map((row) => row[0]);
}

export function matrixFromColumns(columns: readonly MathVector[]): Numeric[][] {
  if (columns.length === 0 || columns[0].length === 0) {
    throw new LinearAlgebraError(
      "empty-matrix",
      "At least one nonempty column vector is required.",
    );
  }
  const rows = columns[0].length;
  if (columns.some((column) => column.length !== rows)) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      "All matrix columns must have the same dimension.",
    );
  }
  return Array.from({ length: rows }, (_, row) =>
    columns.map((column) => column[row]),
  );
}

export function matrixColumn(matrix: MathMatrix, column: number): Numeric[] {
  const { columns } = matrixShape(matrix);
  if (!Number.isInteger(column) || column < 0 || column >= columns) {
    throw new RangeError("Column index is outside the matrix.");
  }
  return matrix.map((row) => row[column]);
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

function subtractProduct(
  left: Numeric,
  factor: Numeric,
  right: Numeric,
  mode: ArithmeticMode,
): Numeric {
  return mode === "exact"
    ? (left as Rational).subtract(
        (factor as Rational).multiply(right as Rational),
      )
    : numericToNumber(left) - numericToNumber(factor) * numericToNumber(right);
}

export function determinant(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): Numeric {
  const { rows, columns } = matrixShape(matrix);
  if (rows !== columns) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      "The determinant is defined only for square matrices.",
    );
  }
  const mode = matrixMode(matrix);
  const tolerance = mode === "exact" ? 0 : scaleAwareTolerance(matrix, policy);
  const working = cloneMatrix(matrix);
  let result: Numeric = mode === "exact" ? Rational.ONE : 1;
  let sign = 1;

  for (let pivotColumn = 0; pivotColumn < columns; pivotColumn += 1) {
    let pivotRow = pivotColumn;
    if (mode === "approximate") {
      for (let candidate = pivotColumn + 1; candidate < rows; candidate += 1) {
        if (
          Math.abs(numericToNumber(working[candidate][pivotColumn])) >
          Math.abs(numericToNumber(working[pivotRow][pivotColumn]))
        ) {
          pivotRow = candidate;
        }
      }
    } else {
      while (
        pivotRow < rows &&
        isZero(working[pivotRow][pivotColumn], mode, tolerance)
      ) {
        pivotRow += 1;
      }
    }

    if (
      pivotRow >= rows ||
      isZero(working[pivotRow][pivotColumn], mode, tolerance)
    ) {
      return mode === "exact" ? Rational.ZERO : 0;
    }

    if (pivotRow !== pivotColumn) {
      [working[pivotRow], working[pivotColumn]] = [
        working[pivotColumn],
        working[pivotRow],
      ];
      sign *= -1;
    }

    const pivot = working[pivotColumn][pivotColumn];
    result =
      mode === "exact"
        ? (result as Rational).multiply(pivot as Rational)
        : numericToNumber(result) * numericToNumber(pivot);

    for (let row = pivotColumn + 1; row < rows; row += 1) {
      const factor =
        mode === "exact"
          ? (working[row][pivotColumn] as Rational).divide(pivot as Rational)
          : numericToNumber(working[row][pivotColumn]) / numericToNumber(pivot);
      for (let column = pivotColumn; column < columns; column += 1) {
        working[row][column] = subtractProduct(
          working[row][column],
          factor,
          working[pivotColumn][column],
          mode,
        );
      }
    }
  }

  if (sign < 0) {
    result =
      mode === "exact"
        ? (result as Rational).negate()
        : -numericToNumber(result);
  }
  return result;
}
