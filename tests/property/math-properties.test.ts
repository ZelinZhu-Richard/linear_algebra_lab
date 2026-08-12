import fc from "fast-check";
import { describe, expect, it } from "vitest";

import {
  addVectors,
  analyzeFundamentalSpaces,
  determinant,
  identityMatrix,
  inverseMatrix,
  matrixFromColumns,
  multiplyMatrices,
  multiplyMatrixVector,
  Rational,
  reducedRowEchelonForm,
  replayRowOperations,
  scaleVector,
  testSpanMembership,
} from "../../lib/math/index";
import type { MathMatrix, MathVector, Numeric } from "../../lib/math/types";

const integer = fc.integer({ min: -6, max: 6 });
const rational = (value: number): Rational => new Rational(value);

function matrixFromEntries(
  entries: readonly number[],
  rows: number,
): Rational[][] {
  const columns = entries.length / rows;
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) =>
      rational(entries[row * columns + column]),
    ),
  );
}

function vectorFromEntries(entries: readonly number[]): Rational[] {
  return entries.map(rational);
}

function sameNumeric(left: Numeric, right: Numeric): boolean {
  return (
    left instanceof Rational && right instanceof Rational && left.equals(right)
  );
}

function sameVector(left: MathVector, right: MathVector): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => sameNumeric(value, right[index]))
  );
}

function sameMatrix(left: MathMatrix, right: MathMatrix): boolean {
  return (
    left.length === right.length &&
    left.every((row, index) => sameVector(row, right[index]))
  );
}

function isZeroVector(vector: MathVector): boolean {
  return vector.every((value) => value instanceof Rational && value.isZero());
}

describe("exact linear algebra properties", () => {
  it("satisfies A(u+v)=Au+Av and A(cu)=cAu", () => {
    fc.assert(
      fc.property(
        fc.array(integer, { minLength: 9, maxLength: 9 }),
        fc.array(integer, { minLength: 3, maxLength: 3 }),
        fc.array(integer, { minLength: 3, maxLength: 3 }),
        integer,
        (matrixEntries, uEntries, vEntries, scalarEntry) => {
          const matrix = matrixFromEntries(matrixEntries, 3);
          const u = vectorFromEntries(uEntries);
          const v = vectorFromEntries(vEntries);
          const scalar = rational(scalarEntry);

          const addLeft = multiplyMatrixVector(matrix, addVectors(u, v));
          const addRight = addVectors(
            multiplyMatrixVector(matrix, u),
            multiplyMatrixVector(matrix, v),
          );
          expect(sameVector(addLeft, addRight)).toBe(true);

          const scaleLeft = multiplyMatrixVector(
            matrix,
            scaleVector(scalar, u),
          );
          const scaleRight = scaleVector(
            scalar,
            multiplyMatrixVector(matrix, u),
          );
          expect(sameVector(scaleLeft, scaleRight)).toBe(true);
        },
      ),
      { seed: 347, numRuns: 120 },
    );
  });

  it("makes RREF idempotent and every recorded row operation replayable", () => {
    fc.assert(
      fc.property(
        fc.array(integer, { minLength: 12, maxLength: 12 }),
        (entries) => {
          const matrix = matrixFromEntries(entries, 3);
          const first = reducedRowEchelonForm(matrix);
          const second = reducedRowEchelonForm(first.matrix);
          expect(sameMatrix(first.matrix, second.matrix)).toBe(true);
          expect(
            sameMatrix(
              replayRowOperations(
                matrix,
                first.steps.map((step) => step.operation),
              ),
              first.matrix,
            ),
          ).toBe(true);
          for (const step of first.steps) {
            expect(
              sameMatrix(
                replayRowOperations(step.before, [step.operation]),
                step.after,
              ),
            ).toBe(true);
          }
        },
      ),
      { seed: 348, numRuns: 100 },
    );
  });

  it("satisfies rank-nullity and Av=0 for every null-space basis vector", () => {
    fc.assert(
      fc.property(
        fc.array(integer, { minLength: 12, maxLength: 12 }),
        (entries) => {
          const matrix = matrixFromEntries(entries, 3);
          const spaces = analyzeFundamentalSpaces(matrix);
          expect(spaces.rank + spaces.nullity).toBe(4);
          expect(spaces.nullSpaceBasis).toHaveLength(spaces.nullity);
          for (const basisVector of spaces.nullSpaceBasis) {
            expect(
              isZeroVector(multiplyMatrixVector(matrix, basisVector)),
            ).toBe(true);
          }
        },
      ),
      { seed: 349, numRuns: 120 },
    );
  });

  it("round-trips every generated invertible 2x2 matrix", () => {
    fc.assert(
      fc.property(
        fc.array(integer, { minLength: 4, maxLength: 4 }),
        (entries) => {
          const matrix = matrixFromEntries(entries, 2);
          const det = determinant(matrix) as Rational;
          fc.pre(!det.isZero());
          const inverse = inverseMatrix(matrix);
          expect(
            sameMatrix(multiplyMatrices(matrix, inverse), identityMatrix(2)),
          ).toBe(true);
          expect(
            sameMatrix(multiplyMatrices(inverse, matrix), identityMatrix(2)),
          ).toBe(true);
        },
      ),
      { seed: 350, numRuns: 100 },
    );
  });

  it("reconstructs targets deliberately generated inside a span", () => {
    fc.assert(
      fc.property(
        fc.array(integer, { minLength: 9, maxLength: 9 }),
        fc.array(integer, { minLength: 3, maxLength: 3 }),
        (matrixEntries, coefficientEntries) => {
          const matrix = matrixFromEntries(matrixEntries, 3);
          const vectors = Array.from({ length: 3 }, (_, column) =>
            matrix.map((row) => row[column]),
          );
          const coefficients = vectorFromEntries(coefficientEntries);
          const target = multiplyMatrixVector(
            matrixFromColumns(vectors),
            coefficients,
          );
          const membership = testSpanMembership(vectors, target);
          expect(membership.belongs).toBe(true);
          expect(membership.reconstruction).not.toBeNull();
          expect(sameVector(membership.reconstruction ?? [], target)).toBe(
            true,
          );
        },
      ),
      { seed: 351, numRuns: 100 },
    );
  });
});
