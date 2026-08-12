import { describe, expect, it } from "vitest";

import { inverseMatrix } from "../../lib/math/inverse";
import {
  determinant,
  identityMatrix,
  matrixFromColumns,
  multiplyMatrices,
  multiplyMatrixVector,
  scaleAwareTolerance,
  scaleMatrix,
  subtractMatrices,
  transposeMatrix,
} from "../../lib/math/matrix";
import { Rational } from "../../lib/math/rational";
import {
  addVectors,
  dotProduct,
  linearCombination,
  normalizeVector,
  scaleVector,
  subtractVectors,
  vectorMagnitude,
} from "../../lib/math/vector";
import type { MathMatrix, MathVector, Numeric } from "../../lib/math/types";

const r = (numerator: number, denominator = 1): Rational =>
  new Rational(numerator, denominator);

function strings(values: readonly Numeric[]): string[] {
  return values.map((value) =>
    value instanceof Rational ? value.toString() : String(value),
  );
}

function matrixStrings(matrix: MathMatrix): string[][] {
  return matrix.map(strings);
}

describe("vector operations", () => {
  const u: MathVector = [r(1), r(3)];
  const v: MathVector = [r(4), r(1)];

  it("adds, subtracts, scales, and combines exact vectors", () => {
    expect(strings(addVectors(u, v))).toEqual(["5", "4"]);
    expect(strings(subtractVectors(u, v))).toEqual(["-3", "2"]);
    expect(strings(scaleVector(r(2), u))).toEqual(["2", "6"]);
    expect(strings(linearCombination([r(2), r(-1)], [u, v]))).toEqual([
      "-2",
      "5",
    ]);
  });

  it("computes dot products and Euclidean magnitude", () => {
    expect((dotProduct(u, v) as Rational).toString()).toBe("7");
    expect(vectorMagnitude([r(3), r(4)])).toBe(5);
    expect(normalizeVector([r(3), r(4)])).toEqual([0.6, 0.8]);
    expect(() => normalizeVector([r(0), r(0)])).toThrow(/zero vector/i);
  });
});

describe("matrix operations", () => {
  it("constructs columns, transposes, and multiplies with column-vector convention", () => {
    const matrix = matrixFromColumns([
      [r(1), r(2)],
      [r(3), r(4)],
    ]);
    expect(matrixStrings(matrix)).toEqual([
      ["1", "3"],
      ["2", "4"],
    ]);
    expect(matrixStrings(transposeMatrix(matrix))).toEqual([
      ["1", "2"],
      ["3", "4"],
    ]);
    expect(strings(multiplyMatrixVector(matrix, [r(2), r(-1)]))).toEqual([
      "-1",
      "0",
    ]);
  });

  it("computes exact determinants, including row-swap sign", () => {
    expect(
      (
        determinant([
          [r(1), r(2)],
          [r(3), r(4)],
        ]) as Rational
      ).toString(),
    ).toBe("-2");
    expect(
      (
        determinant([
          [r(0), r(1), r(2)],
          [r(1), r(0), r(3)],
          [r(4), r(5), r(6)],
        ]) as Rational
      ).toString(),
    ).toBe("16");
    expect(
      (
        determinant([
          [r(1), r(2)],
          [r(2), r(4)],
        ]) as Rational
      ).isZero(),
    ).toBe(true);
  });

  it("subtracts and scales matrices without losing exactness", () => {
    const left = [
      [r(1), r(2)],
      [r(3), r(4)],
    ];
    expect(
      matrixStrings(
        subtractMatrices(left, [
          [r(1, 2), r(1)],
          [r(1), r(2)],
        ]),
      ),
    ).toEqual([
      ["1/2", "1"],
      ["2", "2"],
    ]);
    expect(matrixStrings(scaleMatrix(r(1, 2), left))).toEqual([
      ["1/2", "1"],
      ["3/2", "2"],
    ]);
  });

  it("computes exact inverses and verifies the round trip", () => {
    const matrix = [
      [r(2), r(1)],
      [r(5), r(3)],
    ];
    const inverse = inverseMatrix(matrix);
    expect(matrixStrings(inverse)).toEqual([
      ["3", "-1"],
      ["-5", "2"],
    ]);
    expect(matrixStrings(multiplyMatrices(matrix, inverse))).toEqual(
      matrixStrings(identityMatrix(2)),
    );
    expect(() =>
      inverseMatrix([
        [r(1), r(2)],
        [r(2), r(4)],
      ]),
    ).toThrow(/singular/i);
  });

  it("uses the approximate path whenever any matrix entry is approximate", () => {
    expect(
      determinant([
        [1, 2],
        [3, 4],
      ]),
    ).toBeCloseTo(-2, 12);
    expect(matrixStrings(multiplyMatrices([[1, 2]], [[r(3)], [r(4)]]))).toEqual(
      [["11"]],
    );
  });

  it("uses the approved infinity-norm tolerance formula", () => {
    expect(
      scaleAwareTolerance([
        [1, -2],
        [3, 4],
      ]),
    ).toBeCloseTo(7e-10, 20);
    expect(scaleAwareTolerance([[1, 2]], { tolerance: 1e-7 })).toBe(1e-7);
  });

  it("does not force huge exact integers through floating point", () => {
    const huge = new Rational(`1${"0".repeat(400)}`);
    const result = determinant([[huge]]);
    expect(result).toBeInstanceOf(Rational);
    expect((result as Rational).equals(huge)).toBe(true);
  });
});
