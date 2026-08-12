import { describe, expect, it } from "vitest";

import {
  applyRowOperation,
  reducedRowEchelonForm,
  replayRowOperations,
  rowEchelonForm,
} from "../../lib/math/elimination";
import { Rational } from "../../lib/math/rational";
import type { MathMatrix, Numeric } from "../../lib/math/types";

const r = (numerator: number, denominator = 1): Rational =>
  new Rational(numerator, denominator);

function matrixStrings(matrix: MathMatrix): string[][] {
  return matrix.map((row) =>
    row.map((value: Numeric) =>
      value instanceof Rational ? value.toString() : String(value),
    ),
  );
}

describe("row reduction", () => {
  it("records replayable atomic operations and reaches exact RREF", () => {
    const matrix = [
      [r(0), r(2), r(4)],
      [r(1), r(3), r(7)],
    ];
    const result = reducedRowEchelonForm(matrix);

    expect(matrixStrings(result.matrix)).toEqual([
      ["1", "0", "1"],
      ["0", "1", "2"],
    ]);
    expect(result.pivotPositions).toEqual([
      { row: 0, column: 0 },
      { row: 1, column: 1 },
    ]);
    expect(result.steps[0].operation.kind).toBe("swap");
    expect(result.steps.some((step) => step.operation.kind === "scale")).toBe(
      true,
    );
    expect(result.steps.some((step) => step.phase === "backward")).toBe(true);

    for (const step of result.steps) {
      expect(
        matrixStrings(applyRowOperation(step.before, step.operation)),
      ).toEqual(matrixStrings(step.after));
    }
    expect(
      matrixStrings(
        replayRowOperations(
          matrix,
          result.steps.map((step) => step.operation),
        ),
      ),
    ).toEqual(matrixStrings(result.matrix));
  });

  it("preserves fractional pivots exactly", () => {
    const result = reducedRowEchelonForm([
      [r(1, 2), r(1), r(2)],
      [r(1), r(-1), r(1)],
    ]);
    expect(matrixStrings(result.matrix)).toEqual([
      ["1", "0", "2"],
      ["0", "1", "1"],
    ]);
  });

  it("returns REF without backward elimination", () => {
    const result = rowEchelonForm([
      [r(1), r(2), r(3)],
      [r(2), r(4), r(7)],
      [r(0), r(1), r(1)],
    ]);
    expect(result.form).toBe("ref");
    expect(result.steps.every((step) => step.phase === "forward")).toBe(true);
    for (const pivot of result.pivotPositions) {
      for (let row = pivot.row + 1; row < result.matrix.length; row += 1) {
        expect((result.matrix[row][pivot.column] as Rational).isZero()).toBe(
          true,
        );
      }
    }
  });

  it("uses partial pivoting and scale-aware zero handling approximately", () => {
    const result = reducedRowEchelonForm([
      [1e-14, 1],
      [1, 1],
    ]);
    expect(result.mode).toBe("approximate");
    expect(result.steps[0].operation.kind).toBe("swap");
    expect(result.rank).toBe(2);
    expect(result.matrix[0][0] as number).toBeCloseTo(1, 10);
    expect(result.matrix[1][1] as number).toBeCloseTo(1, 10);
  });

  it("flags classifications that depend on a near-threshold value", () => {
    const result = reducedRowEchelonForm([
      [5e-11, 0],
      [0, 1],
    ]);
    expect(result.tolerance).toBe(1e-10);
    expect(result.rank).toBe(1);
    expect(result.toleranceSensitive).toBe(true);
  });
});
