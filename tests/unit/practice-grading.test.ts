import { describe, expect, it } from "vitest";

import type { QuickCheckAnswer, QuickCheckSpecification } from "@/lib/content";
import {
  gradeQuickCheck,
  gradeQuickCheckAnswer,
  normalizeRowOperation,
  seededQuestionOrder,
  selectSeededQuestion,
} from "@/lib/practice";

describe("practice grading", () => {
  it("grades exact scalar expressions by normalized rational equality", () => {
    const answer = {
      kind: "exact-scalar",
      expected: "1/2",
    } satisfies QuickCheckAnswer;

    expect(
      gradeQuickCheckAnswer(answer, {
        kind: "exact-scalar",
        value: "(3 - 1) / 4",
      }),
    ).toMatchObject({ status: "correct", correct: true });
    expect(
      gradeQuickCheckAnswer(answer, {
        kind: "exact-scalar",
        value: "sqrt(2)",
      }),
    ).toMatchObject({ status: "invalid", correct: false });
    expect(
      gradeQuickCheckAnswer(answer, {
        kind: "exact-scalar",
        value: "globalThis.constructor",
      }),
    ).toMatchObject({ status: "invalid", correct: false });
  });

  it("grades exact vectors and coefficient lists componentwise", () => {
    expect(
      gradeQuickCheckAnswer(
        { kind: "exact-vector", expected: ["-1", "7"] },
        { kind: "exact-vector", values: ["-2/2", "3 + 4"] },
      ),
    ).toMatchObject({ status: "correct" });
    expect(
      gradeQuickCheckAnswer(
        { kind: "exact-coefficients", expected: ["3", "1"] },
        { kind: "exact-coefficients", values: ["6/2", "2"] },
      ),
    ).toMatchObject({ status: "incorrect" });
    expect(
      gradeQuickCheckAnswer(
        { kind: "exact-vector", expected: ["1", "2"] },
        { kind: "exact-vector", values: ["1"] },
      ),
    ).toMatchObject({ status: "invalid" });
  });

  it("grades single and multiple choice as option-id sets", () => {
    const answer = {
      kind: "choice",
      options: [
        { id: "a", label: "A" },
        { id: "b", label: "B" },
        { id: "c", label: "C" },
      ],
      correctOptionIds: ["a", "c"],
    } satisfies QuickCheckAnswer;

    expect(
      gradeQuickCheckAnswer(answer, {
        kind: "choice",
        optionIds: ["c", "a"],
      }),
    ).toMatchObject({ status: "correct" });
    expect(
      gradeQuickCheckAnswer(answer, { kind: "choice", optionIds: ["a"] }),
    ).toMatchObject({ status: "incorrect" });
    expect(
      gradeQuickCheckAnswer(answer, { kind: "choice", optionIds: ["z"] }),
    ).toMatchObject({ status: "invalid" });
  });

  it("normalizes safe row-operation aliases, arrows, subscripts, and swaps", () => {
    const answer = {
      kind: "row-operation",
      expected: "R_2 <- R_2 - 3R_1",
      acceptedAliases: ["R2<-R2-3R1"],
    } satisfies QuickCheckAnswer;

    expect(normalizeRowOperation("R₂ ← R₂ − 3·R₁")).toBe("r2<-r2-3r1");
    expect(normalizeRowOperation("R3 ↔ R1")).toBe("r1<->r3");
    expect(
      gradeQuickCheckAnswer(answer, {
        kind: "row-operation",
        value: "R₂ ← R₂ − 3·R₁",
      }),
    ).toMatchObject({ status: "correct" });
    expect(
      gradeQuickCheckAnswer(answer, {
        kind: "row-operation",
        value: "R2 <- R2 + 3R1",
      }),
    ).toMatchObject({ status: "incorrect" });
  });

  it("grades parametric forms by exact affine-set equivalence", () => {
    const answer = {
      kind: "parametric-vector-form",
      particular: ["4", "2", "0"],
      directions: [["-2", "1", "1"]],
    } satisfies QuickCheckAnswer;

    expect(
      gradeQuickCheckAnswer(answer, {
        kind: "parametric-vector-form",
        particular: ["2", "3", "1"],
        directions: [["4", "-2", "-2"]],
      }),
    ).toMatchObject({ status: "correct", correct: true });
    expect(
      gradeQuickCheckAnswer(answer, {
        kind: "parametric-vector-form",
        particular: ["4", "2", "1"],
        directions: [["-2", "1", "1"]],
      }),
    ).toMatchObject({ status: "incorrect" });
    expect(
      gradeQuickCheckAnswer(answer, {
        kind: "parametric-vector-form",
        particular: ["4", "2", "0"],
        directions: [["1", "0", "0"]],
      }),
    ).toMatchObject({ status: "incorrect" });
  });

  it("grades a complete question through the public question API", () => {
    const question: QuickCheckSpecification = {
      id: "unit-scalar",
      moduleId: "rank-and-pivots",
      concept: "rank",
      prompt: "What is the rank?",
      answer: { kind: "exact-scalar", expected: "2" },
      feedback: {
        correct: "Correct.",
        hint: "Count pivots.",
        explanation: "There are two pivots.",
      },
    };
    expect(
      gradeQuickCheck(question, { kind: "exact-scalar", value: "4/2" }),
    ).toMatchObject({ status: "correct" });
  });
});

describe("deterministic practice selection", () => {
  const questions: readonly QuickCheckSpecification[] = Array.from(
    { length: 5 },
    (_, index) => ({
      id: `question-${index}`,
      moduleId: "vectors",
      concept: `concept-${index}`,
      prompt: `Question ${index}`,
      answer: { kind: "exact-scalar", expected: String(index) },
      feedback: { correct: "Yes", hint: "Hint", explanation: "Why" },
    }),
  );

  it("returns a stable, non-mutating permutation", () => {
    const original = questions.map(({ id }) => id);
    const first = seededQuestionOrder(questions, "salt", "student-7");
    const second = seededQuestionOrder(questions, "salt", "student-7");
    expect(first.map(({ id }) => id)).toEqual(second.map(({ id }) => id));
    expect(new Set(first.map(({ id }) => id))).toEqual(new Set(original));
    expect(questions.map(({ id }) => id)).toEqual(original);
  });

  it("visits every question once per cycle without a boundary repeat", () => {
    const draws = Array.from({ length: questions.length * 2 }, (_, draw) =>
      selectSeededQuestion(questions, "salt", 42, draw),
    );
    expect(
      new Set(draws.slice(0, questions.length).map((item) => item?.question.id))
        .size,
    ).toBe(questions.length);
    expect(draws[questions.length - 1]?.question.id).not.toBe(
      draws[questions.length]?.question.id,
    );
    const pair = questions.slice(0, 2);
    const pairDraws = Array.from({ length: 8 }, (_, draw) =>
      selectSeededQuestion(pair, "pair-salt", 42, draw),
    );
    pairDraws.slice(1).forEach((item, index) => {
      expect(item?.question.id).not.toBe(pairDraws[index]?.question.id);
    });
    expect(selectSeededQuestion([], "salt", 42, 0)).toBeNull();
  });
});
