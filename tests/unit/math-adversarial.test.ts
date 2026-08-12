import { describe, expect, it } from "vitest";

import {
  applyRowOperation,
  reducedRowEchelonForm,
  replayRowOperations,
  rowEchelonForm,
  rowScale,
} from "../../lib/math/elimination";
import { inverseMatrix } from "../../lib/math/inverse";
import { multiplyMatrices, scaleAwareTolerance } from "../../lib/math/matrix";
import { Rational } from "../../lib/math/rational";
import { numericToString } from "../../lib/math/scalar";
import { analyzeFundamentalSpaces } from "../../lib/math/spaces";
import {
  satisfiesLinearSystem,
  solveLinearSystem,
} from "../../lib/math/systems";
import { normalizeVector, vectorMagnitude } from "../../lib/math/vector";

describe("adversarial numerical policy", () => {
  it("uses tau(A), not tau([A|b]), for system rank and solution construction", () => {
    const coefficients = [
      [1e-6, 0],
      [0, 1e-6],
    ];
    const rightSide = [1e9, 2e9];
    const solution = solveLinearSystem(coefficients, rightSide);

    expect(solution.reduction.tolerance).toBe(1e-10);
    expect(solution.classification).toBe("unique");
    expect(solution.coefficientRank).toBe(2);
    expect(solution.augmentedRank).toBe(2);
    expect(solution.pivotVariables).toEqual([0, 1]);
    expect(solution.particularSolution?.map(Number)).toEqual([1e15, 2e15]);
    expect(
      satisfiesLinearSystem(
        coefficients,
        rightSide,
        solution.particularSolution ?? [],
      ),
    ).toBe(true);
  });

  it("uses one approximate policy for a mixed exact/approximate system", () => {
    const tinyExact = new Rational(1, 1_000_000_000_000);
    const solution = solveLinearSystem([[tinyExact]], [Math.PI]);

    expect(solution.mode).toBe("approximate");
    expect(solution.coefficientRank).toBe(0);
    expect(solution.augmentedRank).toBe(1);
    expect(solution.classification).toBe("inconsistent");
    expect(solution.contradictionRows).toEqual([0]);
    expect(solution.toleranceSensitive).toBe(true);
  });

  it("verifies approximate candidates with tau(A), independent of b's size", () => {
    expect(satisfiesLinearSystem([[1]], [1e12], [1e12 + 0.01])).toBe(false);
    expect(satisfiesLinearSystem([[1]], [1e12], [1e12])).toBe(true);
  });

  it("uses tau(A), not the appended identity, when deciding invertibility", () => {
    const matrix = [
      [1, 1],
      [1, 1 + 2.5e-10],
    ];

    expect(rowEchelonForm(matrix).rank).toBe(2);
    const inverse = inverseMatrix(matrix);
    const product = multiplyMatrices(matrix, inverse);
    expect(product[0][0] as number).toBeCloseTo(1, 5);
    expect(product[0][1] as number).toBeCloseTo(0, 5);
    expect(product[1][0] as number).toBeCloseTo(0, 5);
    expect(product[1][1] as number).toBeCloseTo(1, 5);
  });

  it("flags a near-threshold value created by cancellation", () => {
    const reduction = reducedRowEchelonForm([
      [1, 1],
      [1, 1 + 5e-11],
    ]);

    expect(reduction.rank).toBe(1);
    expect(reduction.toleranceSensitive).toBe(true);
  });

  it("does not use a matrix zero threshold to redefine one or a row factor", () => {
    const matrix = [
      [1e10, 5e9],
      [0, 3],
    ];
    const reduction = reducedRowEchelonForm(matrix);

    expect(reduction.tolerance).toBe(1.5);
    expect(reduction.rank).toBe(2);
    expect(reduction.matrix).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(analyzeFundamentalSpaces(matrix).rowSpaceBasis).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(applyRowOperation([[1e10]], rowScale(0, 0.5))).toEqual([[5e9]]);
  });

  it("replays approximate operations with one stable source tolerance", () => {
    const matrix = [
      [1e-9, 1],
      [0, 0.05],
    ];
    const reduction = reducedRowEchelonForm(matrix);

    expect(
      replayRowOperations(
        matrix,
        reduction.steps.map((step) => step.operation),
      ),
    ).toEqual(reduction.matrix);
  });

  it("keeps the inverse bookkeeping block meaningful at large scales", () => {
    const inverse = inverseMatrix([
      [1e10, 5e9],
      [0, 3],
    ]);
    expect(inverse[0][0] as number).toBeCloseTo(1e-10, 20);
    expect(inverse[0][1] as number).toBeCloseTo(-1 / 6, 12);
    expect(inverse[1][0]).toBe(0);
    expect(inverse[1][1] as number).toBeCloseTo(1 / 3, 12);
  });

  it("rejects an overflowing matrix norm instead of classifying it as zero", () => {
    expect(() =>
      scaleAwareTolerance([[Number.MAX_VALUE, Number.MAX_VALUE]]),
    ).toThrow(/matrix scale/i);
  });

  it("computes large finite vector magnitudes without squaring overflow", () => {
    expect(vectorMagnitude([1e200, 1e200])).toBeCloseTo(Math.SQRT2 * 1e200, 12);
    const normalized = normalizeVector([1e200, 1e200]);
    expect(normalized[0]).toBeCloseTo(Math.SQRT1_2, 12);
    expect(normalized[1]).toBeCloseTo(Math.SQRT1_2, 12);
  });
});

describe("numeric presentation", () => {
  it("does not expose negative zero as a mathematical value", () => {
    expect(numericToString(-0)).toBe("0");
  });

  it("does not strip significant integer zeros", () => {
    expect(numericToString(100_000_000_000)).toBe("100000000000");
    expect(numericToString(120_000_000_000)).toBe("120000000000");
    expect(numericToString(1e12)).toBe("1000000000000");
    expect(numericToString(1e-7)).toBe("0.0000001");
  });

  it("converts large finite rational ratios without Infinity over Infinity", () => {
    const scale = BigInt(`1${"0".repeat(400)}`);
    const value = new Rational(scale + BigInt(1), scale + BigInt(3));
    expect(value.toNumber()).toBeCloseTo(1, 15);
  });
});
