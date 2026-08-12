import type { QuickCheckAnswer, QuickCheckSpecification } from "@/lib/content";
import { Rational, testSpanMembership } from "@/lib/math";
import { normalizeMathInput, parseScalar } from "@/lib/parsing";
import type { PracticeGradeResult, PracticeResponse } from "./types";

type ExactParseResult =
  | { readonly ok: true; readonly value: Rational }
  | { readonly ok: false; readonly message: string };

function correct(
  message = "The exact answer is equivalent.",
): PracticeGradeResult {
  return { correct: true, status: "correct", message };
}

function incorrect(message: string): PracticeGradeResult {
  return { correct: false, status: "incorrect", message };
}

function invalid(message: string): PracticeGradeResult {
  return { correct: false, status: "invalid", message };
}

function parseExact(value: string, label: string): ExactParseResult {
  const parsed = parseScalar(value);
  if (parsed.kind === "invalid") {
    return { ok: false, message: `${label}: ${parsed.message}` };
  }
  if (parsed.kind === "approximate") {
    return {
      ok: false,
      message: `${label}: enter an exact rational expression rather than an approximation.`,
    };
  }
  return { ok: true, value: parsed.value };
}

function parseExactVector(
  values: readonly string[],
  expectedLength: number,
  label: string,
):
  | { readonly ok: true; readonly value: readonly Rational[] }
  | { readonly ok: false; readonly message: string } {
  if (values.length !== expectedLength) {
    return {
      ok: false,
      message: `${label}: enter exactly ${expectedLength} component${expectedLength === 1 ? "" : "s"}.`,
    };
  }
  const parsed: Rational[] = [];
  for (let index = 0; index < values.length; index += 1) {
    const entry = parseExact(values[index], `${label} component ${index + 1}`);
    if (!entry.ok) return entry;
    parsed.push(entry.value);
  }
  return { ok: true, value: parsed };
}

function sameRationalVectors(
  left: readonly Rational[],
  right: readonly Rational[],
): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => value.equals(right[index]))
  );
}

function nonzeroDirections(
  directions: readonly (readonly Rational[])[],
): readonly (readonly Rational[])[] {
  return directions.filter((direction) =>
    direction.some((value) => !value.isZero()),
  );
}

function spanContains(
  directions: readonly (readonly Rational[])[],
  target: readonly Rational[],
): boolean {
  const basis = nonzeroDirections(directions);
  if (basis.length === 0) return target.every((value) => value.isZero());
  return testSpanMembership(basis, target).belongs;
}

function sameSpan(
  left: readonly (readonly Rational[])[],
  right: readonly (readonly Rational[])[],
  dimension: number,
): boolean {
  const zero = Array.from({ length: dimension }, () => Rational.ZERO);
  const leftBasis = nonzeroDirections(left);
  const rightBasis = nonzeroDirections(right);
  if (leftBasis.length === 0 && rightBasis.length === 0) return true;
  if (leftBasis.length === 0) {
    return rightBasis.every((direction) =>
      sameRationalVectors(direction, zero),
    );
  }
  if (rightBasis.length === 0) {
    return leftBasis.every((direction) => sameRationalVectors(direction, zero));
  }
  return (
    leftBasis.every((direction) => spanContains(rightBasis, direction)) &&
    rightBasis.every((direction) => spanContains(leftBasis, direction))
  );
}

export function normalizeRowOperation(value: string): string {
  const subscriptDigits: Readonly<Record<string, string>> = {
    "₀": "0",
    "₁": "1",
    "₂": "2",
    "₃": "3",
    "₄": "4",
    "₅": "5",
    "₆": "6",
    "₇": "7",
    "₈": "8",
    "₉": "9",
  };
  let normalized = Array.from(
    normalizeMathInput(value),
    (character) => subscriptDigits[character] ?? character,
  )
    .join("")
    .toLowerCase()
    .replace(/\\(?:leftrightarrow|longleftrightarrow)/g, "<->")
    .replace(/\\(?:leftarrow|longleftarrow|gets)/g, "<-")
    .replace(/[↔⟷]/g, "<->")
    .replace(/[←⟵]/g, "<-")
    .replace(/[→⟶]/g, "->")
    .replace(/<->/g, "@swap@")
    .replace(/->/g, "<-")
    .replace(/@swap@/g, "<->")
    .replace(/\\(?:cdot|,|;|!)/g, "")
    .replace(/[·*\s_{}()[\],;]/g, "");

  const swap = /^r(\d+)<->r(\d+)$/.exec(normalized);
  if (swap) {
    const rows = [Number(swap[1]), Number(swap[2])].sort((a, b) => a - b);
    normalized = `r${rows[0]}<->r${rows[1]}`;
  }
  return normalized;
}

function gradeExactScalar(
  answer: Extract<QuickCheckAnswer, { kind: "exact-scalar" }>,
  response: PracticeResponse,
): PracticeGradeResult {
  if (response.kind !== answer.kind) return invalid("Enter a scalar answer.");
  const actual = parseExact(response.value, "Answer");
  if (!actual.ok) return invalid(actual.message);
  const expected = parseExact(answer.expected, "Practice definition");
  if (!expected.ok) return invalid(expected.message);
  return actual.value.equals(expected.value)
    ? correct()
    : incorrect("That exact scalar is not equivalent to the expected value.");
}

function gradeExactVector(
  answer: Extract<
    QuickCheckAnswer,
    { kind: "exact-vector" | "exact-coefficients" }
  >,
  response: PracticeResponse,
): PracticeGradeResult {
  if (response.kind !== answer.kind) {
    return invalid("Enter every requested component.");
  }
  const actual = parseExactVector(
    response.values,
    answer.expected.length,
    "Answer",
  );
  if (!actual.ok) return invalid(actual.message);
  const expected = parseExactVector(
    answer.expected,
    answer.expected.length,
    "Practice definition",
  );
  if (!expected.ok) return invalid(expected.message);
  return sameRationalVectors(actual.value, expected.value)
    ? correct()
    : incorrect("At least one exact component does not match.");
}

function gradeChoice(
  answer: Extract<QuickCheckAnswer, { kind: "choice" }>,
  response: PracticeResponse,
): PracticeGradeResult {
  if (response.kind !== answer.kind || response.optionIds.length === 0) {
    return invalid("Choose an answer before checking.");
  }
  const available = new Set(answer.options.map((option) => option.id));
  if (response.optionIds.some((id) => !available.has(id))) {
    return invalid("The selected option is not part of this question.");
  }
  const actual = new Set(response.optionIds);
  const expected = new Set(answer.correctOptionIds);
  const matches =
    actual.size === expected.size &&
    [...actual].every((optionId) => expected.has(optionId));
  return matches
    ? correct("The selected option set is correct.")
    : incorrect("That choice does not match the mathematical conclusion.");
}

function gradeRowOperation(
  answer: Extract<QuickCheckAnswer, { kind: "row-operation" }>,
  response: PracticeResponse,
): PracticeGradeResult {
  if (response.kind !== answer.kind || response.value.trim().length === 0) {
    return invalid("Enter a complete row operation before checking.");
  }
  const actual = normalizeRowOperation(response.value);
  const accepted = [answer.expected, ...(answer.acceptedAliases ?? [])].map(
    normalizeRowOperation,
  );
  return accepted.includes(actual)
    ? correct("The normalized row operation matches.")
    : incorrect("That operation does not match the required whole-row update.");
}

function gradeParametricForm(
  answer: Extract<QuickCheckAnswer, { kind: "parametric-vector-form" }>,
  response: PracticeResponse,
): PracticeGradeResult {
  if (response.kind !== answer.kind) {
    return invalid("Enter a particular vector and the direction vectors.");
  }
  const dimension = answer.particular.length;
  const expectedParticular = parseExactVector(
    answer.particular,
    dimension,
    "Practice definition particular vector",
  );
  if (!expectedParticular.ok) return invalid(expectedParticular.message);
  const actualParticular = parseExactVector(
    response.particular,
    dimension,
    "Particular vector",
  );
  if (!actualParticular.ok) return invalid(actualParticular.message);

  const parseDirections = (
    directions: readonly (readonly string[])[],
    label: string,
  ) => {
    const parsed: Rational[][] = [];
    for (let index = 0; index < directions.length; index += 1) {
      const direction = parseExactVector(
        directions[index],
        dimension,
        `${label} ${index + 1}`,
      );
      if (!direction.ok) return direction;
      parsed.push([...direction.value]);
    }
    return { ok: true as const, value: parsed };
  };

  const expectedDirections = parseDirections(
    answer.directions,
    "Practice definition direction",
  );
  if (!expectedDirections.ok) return invalid(expectedDirections.message);
  const actualDirections = parseDirections(response.directions, "Direction");
  if (!actualDirections.ok) return invalid(actualDirections.message);

  if (!sameSpan(expectedDirections.value, actualDirections.value, dimension)) {
    return incorrect(
      "Those direction vectors do not span the same direction space.",
    );
  }
  const offset = actualParticular.value.map((value, index) =>
    value.subtract(expectedParticular.value[index]),
  );
  if (!spanContains(expectedDirections.value, offset)) {
    return incorrect(
      "The particular vector is not on the expected affine solution set.",
    );
  }
  return correct(
    "The particular point and direction span describe the same affine set.",
  );
}

export function gradeQuickCheckAnswer(
  answer: QuickCheckAnswer,
  response: PracticeResponse,
): PracticeGradeResult {
  switch (answer.kind) {
    case "exact-scalar":
      return gradeExactScalar(answer, response);
    case "exact-vector":
    case "exact-coefficients":
      return gradeExactVector(answer, response);
    case "choice":
      return gradeChoice(answer, response);
    case "row-operation":
      return gradeRowOperation(answer, response);
    case "parametric-vector-form":
      return gradeParametricForm(answer, response);
  }
}

export function gradeQuickCheck(
  question: QuickCheckSpecification,
  response: PracticeResponse,
): PracticeGradeResult {
  return gradeQuickCheckAnswer(question.answer, response);
}
