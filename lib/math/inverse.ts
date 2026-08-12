import { reducedRowEchelonForm } from "./elimination";
import {
  identityMatrix,
  matrixMode,
  matrixShape,
  scaleAwareTolerance,
} from "./matrix";
import { Rational } from "./rational";
import { numericToNumber } from "./scalar";
import type { MathMatrix, Numeric, NumericalPolicy } from "./types";
import { LinearAlgebraError } from "./types";

export function inverseMatrix(
  matrix: MathMatrix,
  policy: NumericalPolicy = {},
): Numeric[][] {
  const { rows, columns } = matrixShape(matrix);
  if (rows !== columns) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      "Only square matrices can have an inverse.",
    );
  }
  const mode = matrixMode(matrix);
  const identity = identityMatrix(rows, mode);
  const tolerance =
    mode === "approximate" ? scaleAwareTolerance(matrix, policy) : 0;
  const normalizationScale =
    mode === "approximate"
      ? Math.max(
          1,
          ...matrix.map((row) =>
            row.reduce<number>(
              (sum, value) => sum + Math.abs(numericToNumber(value)),
              0,
            ),
          ),
        )
      : 1;
  const workingMatrix =
    mode === "approximate"
      ? matrix.map((row) =>
          row.map((value) => numericToNumber(value) / normalizationScale),
        )
      : matrix;
  const augmented = workingMatrix.map((row, rowIndex) => [
    ...row,
    ...identity[rowIndex],
  ]);
  // The identity block is bookkeeping, not part of the input scale. Using
  // tau([A|I]) can make rank(A) and inverse(A) disagree near the boundary.
  const reductionPolicy =
    mode === "approximate"
      ? { tolerance: tolerance / normalizationScale }
      : policy;
  const result = reducedRowEchelonForm(augmented, reductionPolicy);

  if (
    result.pivotPositions.filter((pivot) => pivot.column < columns).length !==
    columns
  ) {
    throw new LinearAlgebraError(
      "singular-matrix",
      "This matrix is singular and does not have an inverse.",
    );
  }

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const value = result.matrix[row][column];
      const expected = row === column ? 1 : 0;
      const matches =
        mode === "exact"
          ? (value as Rational).equals(Rational.fromInteger(expected))
          : Math.abs(numericToNumber(value) - expected) <= result.tolerance;
      if (!matches) {
        throw new LinearAlgebraError(
          "singular-matrix",
          "This matrix is singular and does not have an inverse.",
        );
      }
    }
  }

  const inverse = result.matrix.map((row) => row.slice(columns));
  return mode === "approximate"
    ? inverse.map((row) =>
        row.map((value) => numericToNumber(value) / normalizationScale),
      )
    : inverse;
}

export const inverse = inverseMatrix;
