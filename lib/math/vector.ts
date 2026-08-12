import { Rational } from "./rational";
import { arithmeticMode, assertFiniteNumeric, numericToNumber } from "./scalar";
import type { MathVector, Numeric } from "./types";
import { LinearAlgebraError } from "./types";

function assertSameDimension(left: MathVector, right: MathVector): void {
  if (left.length !== right.length) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      `Vector dimensions differ (${left.length} and ${right.length}).`,
    );
  }
}

function assertFiniteVector(vector: MathVector): void {
  vector.forEach(assertFiniteNumeric);
}

export function addVectors(left: MathVector, right: MathVector): Numeric[] {
  assertSameDimension(left, right);
  assertFiniteVector(left);
  assertFiniteVector(right);
  const exact =
    arithmeticMode(left) === "exact" && arithmeticMode(right) === "exact";
  return left.map((value, index) =>
    exact
      ? (value as Rational).add(right[index] as Rational)
      : numericToNumber(value) + numericToNumber(right[index]),
  );
}

export function subtractVectors(
  left: MathVector,
  right: MathVector,
): Numeric[] {
  assertSameDimension(left, right);
  const exact =
    arithmeticMode(left) === "exact" && arithmeticMode(right) === "exact";
  return left.map((value, index) =>
    exact
      ? (value as Rational).subtract(right[index] as Rational)
      : numericToNumber(value) - numericToNumber(right[index]),
  );
}

export function scaleVector(scalar: Numeric, vector: MathVector): Numeric[] {
  const exact =
    scalar instanceof Rational && arithmeticMode(vector) === "exact";
  return vector.map((value) =>
    exact
      ? scalar.multiply(value as Rational)
      : numericToNumber(scalar) * numericToNumber(value),
  );
}

export function dotProduct(left: MathVector, right: MathVector): Numeric {
  assertSameDimension(left, right);
  const exact =
    arithmeticMode(left) === "exact" && arithmeticMode(right) === "exact";
  if (exact) {
    let total = Rational.ZERO;
    for (let index = 0; index < left.length; index += 1) {
      total = total.add(
        (left[index] as Rational).multiply(right[index] as Rational),
      );
    }
    return total;
  }
  let total = 0;
  for (let index = 0; index < left.length; index += 1) {
    total += numericToNumber(left[index]) * numericToNumber(right[index]);
  }
  return total;
}

export function vectorMagnitude(vector: MathVector): number {
  assertFiniteVector(vector);
  const magnitude = Math.hypot(...vector.map(numericToNumber));
  if (!Number.isFinite(magnitude)) {
    throw new LinearAlgebraError(
      "invalid-number",
      "The vector magnitude exceeds the finite numerical range.",
    );
  }
  return magnitude;
}

export function normalizeVector(vector: MathVector): number[] {
  const magnitude = vectorMagnitude(vector);
  if (magnitude === 0) {
    throw new LinearAlgebraError(
      "zero-vector",
      "The zero vector has no unique direction and cannot be normalized.",
    );
  }
  return vector.map((value) => numericToNumber(value) / magnitude);
}

export function linearCombination(
  coefficients: MathVector,
  vectors: readonly MathVector[],
): Numeric[] {
  if (coefficients.length !== vectors.length) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      "There must be one coefficient for each vector.",
    );
  }
  if (vectors.length === 0) {
    return [];
  }
  const dimension = vectors[0].length;
  if (vectors.some((vector) => vector.length !== dimension)) {
    throw new LinearAlgebraError(
      "dimension-mismatch",
      "All vectors in a linear combination must have the same dimension.",
    );
  }

  const exact =
    arithmeticMode(coefficients) === "exact" &&
    vectors.every((vector) => arithmeticMode(vector) === "exact");
  const result: Numeric[] = Array.from({ length: dimension }, () =>
    exact ? Rational.ZERO : 0,
  );

  vectors.forEach((vector, vectorIndex) => {
    vector.forEach((value, componentIndex) => {
      result[componentIndex] = exact
        ? (result[componentIndex] as Rational).add(
            (coefficients[vectorIndex] as Rational).multiply(value as Rational),
          )
        : numericToNumber(result[componentIndex]) +
          numericToNumber(coefficients[vectorIndex]) * numericToNumber(value);
    });
  });

  return result;
}
