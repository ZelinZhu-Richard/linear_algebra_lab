import fc from "fast-check";
import { describe, expect, it } from "vitest";

import {
  reducedRowEchelonForm,
  replayRowOperations,
} from "../../lib/math/elimination";
import { multiplyMatrixVector } from "../../lib/math/matrix";
import { Rational } from "../../lib/math/rational";
import { analyzeFundamentalSpaces } from "../../lib/math/spaces";
import { addVectors, scaleVector } from "../../lib/math/vector";
import type { MathMatrix, MathVector, Numeric } from "../../lib/math/types";

const asRational = (value: number): Rational => new Rational(value);

function matrixFrom(values: readonly number[], rows: number): MathMatrix {
  const columns = values.length / rows;
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) =>
      asRational(values[row * columns + column]),
    ),
  );
}

function sameNumeric(left: Numeric, right: Numeric): boolean {
  return (
    left instanceof Rational && right instanceof Rational && left.equals(right)
  );
}

function sameMatrix(left: MathMatrix, right: MathMatrix): boolean {
  return left.every((row, rowIndex) =>
    row.every((value, columnIndex) =>
      sameNumeric(value, right[rowIndex][columnIndex]),
    ),
  );
}

describe("deterministic exact invariants", () => {
  it("satisfies rank-nullity and verifies every generated null-space basis", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: -4, max: 4 }), {
          minLength: 12,
          maxLength: 12,
        }),
        (entries) => {
          const matrix = matrixFrom(entries, 3);
          const spaces = analyzeFundamentalSpaces(matrix);
          expect(spaces.rank + spaces.nullity).toBe(4);
          expect(spaces.nullSpaceBasis).toHaveLength(spaces.nullity);
          for (const vector of spaces.nullSpaceBasis) {
            const output = multiplyMatrixVector(matrix, vector);
            expect(
              output.every(
                (value) => value instanceof Rational && value.isZero(),
              ),
            ).toBe(true);
          }
        },
      ),
      { seed: 347, numRuns: 80 },
    );
  });

  it("replays every recorded elementary operation to the same RREF", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: -5, max: 5 }), {
          minLength: 9,
          maxLength: 9,
        }),
        (entries) => {
          const matrix = matrixFrom(entries, 3);
          const reduction = reducedRowEchelonForm(matrix);
          const replayed = replayRowOperations(
            matrix,
            reduction.steps.map((step) => step.operation),
          );
          expect(sameMatrix(replayed, reduction.matrix)).toBe(true);
        },
      ),
      { seed: 347, numRuns: 80 },
    );
  });

  it("preserves matrix linearity A(u+v)=Au+Av and A(cu)=cAu", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: -6, max: 6 }), {
          minLength: 4,
          maxLength: 4,
        }),
        fc.array(fc.integer({ min: -6, max: 6 }), {
          minLength: 2,
          maxLength: 2,
        }),
        fc.array(fc.integer({ min: -6, max: 6 }), {
          minLength: 2,
          maxLength: 2,
        }),
        fc.integer({ min: -6, max: 6 }),
        (matrixEntries, uEntries, vEntries, scalarEntry) => {
          const matrix = matrixFrom(matrixEntries, 2);
          const u: MathVector = uEntries.map(asRational);
          const v: MathVector = vEntries.map(asRational);
          const scalar = asRational(scalarEntry);

          const leftAdd = multiplyMatrixVector(matrix, addVectors(u, v));
          const rightAdd = addVectors(
            multiplyMatrixVector(matrix, u),
            multiplyMatrixVector(matrix, v),
          );
          expect(
            leftAdd.every((value, index) =>
              sameNumeric(value, rightAdd[index]),
            ),
          ).toBe(true);

          const leftScale = multiplyMatrixVector(
            matrix,
            scaleVector(scalar, u),
          );
          const rightScale = scaleVector(
            scalar,
            multiplyMatrixVector(matrix, u),
          );
          expect(
            leftScale.every((value, index) =>
              sameNumeric(value, rightScale[index]),
            ),
          ).toBe(true);
        },
      ),
      { seed: 347, numRuns: 80 },
    );
  });
});
