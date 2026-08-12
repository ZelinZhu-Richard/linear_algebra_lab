import { describe, expect, it } from "vitest";

import { multiplyMatrixVector } from "../../lib/math/matrix";
import { Rational } from "../../lib/math/rational";
import { analyzeFundamentalSpaces } from "../../lib/math/spaces";
import { analyzeVectorSet, testSpanMembership } from "../../lib/math/span";
import {
  satisfiesLinearSystem,
  solveLinearSystem,
} from "../../lib/math/systems";
import type { MathMatrix, MathVector, Numeric } from "../../lib/math/types";

const r = (numerator: number, denominator = 1): Rational =>
  new Rational(numerator, denominator);

function strings(values: readonly Numeric[]): string[] {
  return values.map((value) =>
    value instanceof Rational ? value.toString() : String(value),
  );
}

describe("linear systems", () => {
  it("classifies and verifies a unique solution", () => {
    const matrix = [
      [r(1), r(1)],
      [r(2), r(-1)],
    ];
    const rightSide = [r(3), r(0)];
    const solution = solveLinearSystem(matrix, rightSide);
    expect(solution.classification).toBe("unique");
    expect(strings(solution.particularSolution ?? [])).toEqual(["1", "2"]);
    expect(solution.freeVariables).toEqual([]);
    expect(solution.residual && strings(solution.residual)).toEqual(["0", "0"]);
    expect(
      satisfiesLinearSystem(
        matrix,
        rightSide,
        solution.particularSolution ?? [],
      ),
    ).toBe(true);
  });

  it("builds exact parametric form for infinitely many solutions", () => {
    const matrix = [
      [r(1), r(2), r(-1)],
      [r(2), r(4), r(-2)],
    ];
    const solution = solveLinearSystem(matrix, [r(3), r(6)]);
    expect(solution.classification).toBe("infinite");
    expect(solution.freeVariables).toEqual([1, 2]);
    expect(strings(solution.particularSolution ?? [])).toEqual(["3", "0", "0"]);
    expect(solution.directionVectors.map(strings)).toEqual([
      ["-2", "1", "0"],
      ["1", "0", "1"],
    ]);
    for (const direction of solution.directionVectors) {
      expect(strings(multiplyMatrixVector(matrix, direction))).toEqual([
        "0",
        "0",
      ]);
    }
  });

  it("detects a contradictory row and inconsistent rank", () => {
    const solution = solveLinearSystem(
      [
        [r(1), r(1)],
        [r(2), r(2)],
      ],
      [r(1), r(3)],
    );
    expect(solution.classification).toBe("inconsistent");
    expect(solution.coefficientRank).toBe(1);
    expect(solution.augmentedRank).toBe(2);
    expect(solution.contradictionRows.length).toBe(1);
    expect(solution.particularSolution).toBeNull();
  });
});

describe("rank and fundamental spaces", () => {
  it("uses original pivot columns, RREF rows, and verified null directions", () => {
    const matrix: MathMatrix = [
      [r(1), r(2), r(3)],
      [r(2), r(4), r(7)],
    ];
    const spaces = analyzeFundamentalSpaces(matrix);
    expect(spaces.rank).toBe(2);
    expect(spaces.nullity).toBe(1);
    expect(spaces.pivotColumns).toEqual([0, 2]);
    expect(spaces.freeColumns).toEqual([1]);
    expect(spaces.columnSpaceBasis.map(strings)).toEqual([
      ["1", "2"],
      ["3", "7"],
    ]);
    expect(spaces.rowSpaceBasis.map(strings)).toEqual([
      ["1", "2", "0"],
      ["0", "0", "1"],
    ]);
    expect(spaces.nullSpaceBasis.map(strings)).toEqual([["-2", "1", "0"]]);
    for (const vector of spaces.nullSpaceBasis) {
      expect(strings(multiplyMatrixVector(matrix, vector))).toEqual(["0", "0"]);
    }
    expect(spaces.oneToOne).toBe(false);
    expect(spaces.onto).toBe(true);
  });

  it("does not confuse one-to-one and onto for rectangular matrices", () => {
    const tall = analyzeFundamentalSpaces([
      [r(1), r(0)],
      [r(0), r(1)],
      [r(1), r(1)],
    ]);
    expect(tall.oneToOne).toBe(true);
    expect(tall.onto).toBe(false);

    const wide = analyzeFundamentalSpaces([
      [r(1), r(0), r(1)],
      [r(0), r(1), r(1)],
    ]);
    expect(wide.oneToOne).toBe(false);
    expect(wide.onto).toBe(true);
  });
});

describe("span, basis, and independence", () => {
  const vectors: MathVector[] = [
    [r(1), r(0), r(1)],
    [r(0), r(1), r(1)],
    [r(1), r(1), r(2)],
  ];

  it("finds target membership and exact reconstruction coefficients", () => {
    const membership = testSpanMembership(vectors, [r(2), r(3), r(5)]);
    expect(membership.belongs).toBe(true);
    expect(membership.coefficients).not.toBeNull();
    expect(strings(membership.reconstruction ?? [])).toEqual(["2", "3", "5"]);

    const outside = testSpanMembership(vectors, [r(0), r(0), r(1)]);
    expect(outside.belongs).toBe(false);
  });

  it("identifies a redundant vector and a valid nontrivial dependence relation", () => {
    const analysis = analyzeVectorSet(vectors);
    expect(analysis.rank).toBe(2);
    expect(analysis.independent).toBe(false);
    expect(analysis.spansAmbientSpace).toBe(false);
    expect(analysis.pivotColumns).toEqual([0, 1]);
    expect(analysis.redundantColumns).toEqual([2]);
    expect(strings(analysis.dependenceRelation ?? [])).toEqual([
      "-1",
      "-1",
      "1",
    ]);

    const relation = analysis.dependenceRelation;
    expect(relation).not.toBeNull();
    if (relation) {
      expect(
        strings(
          multiplyMatrixVector(
            [
              [r(1), r(0), r(1)],
              [r(0), r(1), r(1)],
              [r(1), r(1), r(2)],
            ],
            relation,
          ),
        ),
      ).toEqual(["0", "0", "0"]);
    }
  });
});
