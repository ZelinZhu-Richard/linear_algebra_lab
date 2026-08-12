import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  determinant,
  identityMatrix,
  inverseMatrix,
  multiplyMatrices,
  multiplyMatrixVector,
  Rational,
  reducedRowEchelonForm,
  replayRowOperations,
  solveLinearSystem,
  analyzeFundamentalSpaces,
  testSpanMembership,
} from "../lib/math/index";
import type { MathMatrix, MathVector, Numeric } from "../lib/math/types";

const VERIFICATION_SEED = 347;
const RANDOM_MATRIX_COUNT = 96;

export interface OracleCase {
  readonly matrix: readonly (readonly number[])[];
  readonly rank: number;
  readonly rref: readonly (readonly string[])[];
  readonly nullSpaceBasis: readonly (readonly string[])[];
  readonly determinant?: string;
  readonly inverse?: readonly (readonly string[])[] | null;
}

export interface MathVerificationSummary {
  readonly seed: number;
  readonly randomizedMatrices: number;
  readonly assertions: number;
}

const r = (numerator: number, denominator = 1): Rational =>
  new Rational(numerator, denominator);

function numericString(value: Numeric): string {
  return value instanceof Rational ? value.toString() : String(value);
}

function vectorStrings(vector: MathVector): string[] {
  return vector.map(numericString);
}

function matrixStrings(matrix: MathMatrix): string[][] {
  return matrix.map(vectorStrings);
}

function exactMatrix(entries: readonly (readonly number[])[]): Rational[][] {
  return entries.map((row) => row.map((value) => r(value)));
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function randomInteger(
  random: () => number,
  minimum: number,
  maximum: number,
): number {
  return minimum + Math.floor(random() * (maximum - minimum + 1));
}

function randomIntegerMatrix(
  random: () => number,
  rows: number,
  columns: number,
): number[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: columns }, () => randomInteger(random, -5, 5)),
  );
}

function isExactZero(value: Numeric): boolean {
  return value instanceof Rational && value.isZero();
}

function assertExactZeroVector(vector: MathVector, context: string): void {
  assert.ok(
    vector.every(isExactZero),
    `${context}: expected an exact zero vector, received ${vectorStrings(vector).join(", ")}`,
  );
}

function assertIdentity(matrix: MathMatrix, context: string): void {
  assert.deepEqual(
    matrixStrings(matrix),
    matrixStrings(identityMatrix(matrix.length)),
    context,
  );
}

function assertRrefStructure(
  matrix: MathMatrix,
  pivotColumns: readonly number[],
): void {
  let previousPivot = -1;
  for (let row = 0; row < pivotColumns.length; row += 1) {
    const pivotColumn = pivotColumns[row];
    assert.ok(
      pivotColumn > previousPivot,
      "RREF pivot columns must move strictly rightward.",
    );
    previousPivot = pivotColumn;
    assert.equal(
      numericString(matrix[row][pivotColumn]),
      "1",
      "Every RREF pivot must be one.",
    );
    for (let otherRow = 0; otherRow < matrix.length; otherRow += 1) {
      if (otherRow !== row) {
        assert.equal(
          numericString(matrix[otherRow][pivotColumn]),
          "0",
          "A pivot must be the only nonzero entry in its RREF column.",
        );
      }
    }
  }
}

export function generateOracleCases(
  seed = VERIFICATION_SEED,
  count = RANDOM_MATRIX_COUNT,
): OracleCase[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => {
    const rows = randomInteger(random, 1, 4);
    const columns = randomInteger(random, 1, 4);
    const entries = randomIntegerMatrix(random, rows, columns);
    const matrix = exactMatrix(entries);
    const reduction = reducedRowEchelonForm(matrix);
    const spaces = analyzeFundamentalSpaces(matrix);

    let determinantValue: string | undefined;
    let inverseValue: string[][] | null | undefined;
    if (rows === columns) {
      const det = determinant(matrix) as Rational;
      determinantValue = det.toString();
      inverseValue = det.isZero() ? null : matrixStrings(inverseMatrix(matrix));
    }

    return {
      matrix: entries,
      rank: spaces.rank,
      rref: matrixStrings(reduction.matrix),
      nullSpaceBasis: spaces.nullSpaceBasis.map(vectorStrings),
      determinant: determinantValue,
      inverse: inverseValue,
    };
  });
}

export function runMathVerification(): MathVerificationSummary {
  let assertions = 0;
  const check = (callback: () => void): void => {
    callback();
    assertions += 1;
  };

  check(() => assert.equal(new Rational(-6, -8).toString(), "3/4"));
  check(() => assert.equal(Rational.parse("0.125").toString(), "1/8"));
  check(() =>
    assert.equal(r(1, 3).add(r(1, 6)).multiply(r(9, 2)).toString(), "9/4"),
  );
  check(() =>
    assert.deepEqual(JSON.parse(JSON.stringify(r(7, 11))), {
      numerator: "7",
      denominator: "11",
    }),
  );

  const rotation = [
    [r(0), r(-1)],
    [r(1), r(0)],
  ];
  const reflection = [
    [r(1), r(0)],
    [r(0), r(-1)],
  ];
  check(() =>
    assert.equal((determinant(rotation) as Rational).toString(), "1"),
  );
  check(() =>
    assert.equal((determinant(reflection) as Rational).toString(), "-1"),
  );
  check(() =>
    assert.deepEqual(
      vectorStrings(multiplyMatrixVector(rotation, [r(3), r(4)])),
      ["-4", "3"],
    ),
  );

  const invertible = [
    [r(2), r(1)],
    [r(5), r(3)],
  ];
  check(() =>
    assertIdentity(
      multiplyMatrices(invertible, inverseMatrix(invertible)),
      "Inverse round trip",
    ),
  );

  const eliminationFixture = [
    [r(0), r(2), r(4)],
    [r(1), r(3), r(7)],
  ];
  const elimination = reducedRowEchelonForm(eliminationFixture);
  check(() =>
    assert.deepEqual(matrixStrings(elimination.matrix), [
      ["1", "0", "1"],
      ["0", "1", "2"],
    ]),
  );
  check(() =>
    assert.deepEqual(
      matrixStrings(
        replayRowOperations(
          eliminationFixture,
          elimination.steps.map((step) => step.operation),
        ),
      ),
      matrixStrings(elimination.matrix),
    ),
  );
  check(() => {
    for (const step of elimination.steps) {
      assert.deepEqual(
        matrixStrings(replayRowOperations(step.before, [step.operation])),
        matrixStrings(step.after),
      );
    }
  });

  const unique = solveLinearSystem(
    [
      [r(1), r(1)],
      [r(2), r(-1)],
    ],
    [r(3), r(0)],
  );
  check(() => assert.equal(unique.classification, "unique"));
  check(() =>
    assert.deepEqual(vectorStrings(unique.particularSolution ?? []), [
      "1",
      "2",
    ]),
  );

  const infinite = solveLinearSystem(
    [
      [r(1), r(2), r(-1)],
      [r(2), r(4), r(-2)],
    ],
    [r(3), r(6)],
  );
  check(() => assert.equal(infinite.classification, "infinite"));
  check(() => {
    for (const direction of infinite.directionVectors) {
      assertExactZeroVector(
        multiplyMatrixVector(
          [
            [r(1), r(2), r(-1)],
            [r(2), r(4), r(-2)],
          ],
          direction,
        ),
        "Infinite-system direction",
      );
    }
  });

  const inconsistent = solveLinearSystem(
    [
      [r(1), r(1)],
      [r(2), r(2)],
    ],
    [r(1), r(3)],
  );
  check(() => assert.equal(inconsistent.classification, "inconsistent"));
  check(() => assert.equal(inconsistent.coefficientRank, 1));
  check(() => assert.equal(inconsistent.augmentedRank, 2));

  const spaceFixture = [
    [r(1), r(2), r(3)],
    [r(2), r(4), r(7)],
  ];
  const spaces = analyzeFundamentalSpaces(spaceFixture);
  check(() => assert.deepEqual(spaces.pivotColumns, [0, 2]));
  check(() =>
    assert.deepEqual(spaces.columnSpaceBasis.map(vectorStrings), [
      ["1", "2"],
      ["3", "7"],
    ]),
  );
  check(() => assert.equal(spaces.rank + spaces.nullity, 3));
  check(() => {
    for (const basisVector of spaces.nullSpaceBasis) {
      assertExactZeroVector(
        multiplyMatrixVector(spaceFixture, basisVector),
        "Null-space fixture",
      );
    }
  });

  const spanVectors = [
    [r(1), r(0), r(1)],
    [r(0), r(1), r(1)],
    [r(1), r(1), r(2)],
  ];
  const membership = testSpanMembership(spanVectors, [r(2), r(3), r(5)]);
  check(() => assert.equal(membership.belongs, true));
  check(() =>
    assert.deepEqual(vectorStrings(membership.reconstruction ?? []), [
      "2",
      "3",
      "5",
    ]),
  );
  check(() =>
    assert.equal(
      testSpanMembership(spanVectors, [r(0), r(0), r(1)]).belongs,
      false,
    ),
  );

  const oracleCases = generateOracleCases();
  for (const oracleCase of oracleCases) {
    const matrix = exactMatrix(oracleCase.matrix);
    const reduction = reducedRowEchelonForm(matrix);
    const idempotent = reducedRowEchelonForm(reduction.matrix);
    const randomizedSpaces = analyzeFundamentalSpaces(matrix);

    check(() =>
      assert.deepEqual(
        matrixStrings(idempotent.matrix),
        matrixStrings(reduction.matrix),
        "RREF must be idempotent.",
      ),
    );
    check(() =>
      assert.deepEqual(
        matrixStrings(
          replayRowOperations(
            matrix,
            reduction.steps.map((step) => step.operation),
          ),
        ),
        matrixStrings(reduction.matrix),
        "Recorded operations must replay to RREF.",
      ),
    );
    check(() => assertRrefStructure(reduction.matrix, reduction.pivotColumns));
    check(() =>
      assert.equal(
        randomizedSpaces.rank + randomizedSpaces.nullity,
        oracleCase.matrix[0].length,
        "Rank-nullity must use the number of columns.",
      ),
    );
    check(() => {
      for (const basisVector of randomizedSpaces.nullSpaceBasis) {
        assertExactZeroVector(
          multiplyMatrixVector(matrix, basisVector),
          "Random null-space basis",
        );
      }
    });

    if (oracleCase.inverse) {
      check(() =>
        assertIdentity(
          multiplyMatrices(matrix, inverseMatrix(matrix)),
          "Random inverse round trip",
        ),
      );
    }
  }

  return {
    seed: VERIFICATION_SEED,
    randomizedMatrices: oracleCases.length,
    assertions,
  };
}

function isMainModule(): boolean {
  const entry = process.argv[1];
  return Boolean(
    entry && import.meta.url === pathToFileURL(path.resolve(entry)).href,
  );
}

if (isMainModule()) {
  if (process.argv.includes("--oracle-json")) {
    process.stdout.write(
      `${JSON.stringify({
        seed: VERIFICATION_SEED,
        cases: generateOracleCases(),
      })}\n`,
    );
  } else {
    try {
      const summary = runMathVerification();
      console.log(
        `Math verification passed: ${summary.assertions} checks across ${summary.randomizedMatrices} fixed-seed matrices (seed ${summary.seed}).`,
      );
    } catch (error) {
      console.error("Math verification failed.");
      console.error(error);
      process.exitCode = 1;
    }
  }
}
