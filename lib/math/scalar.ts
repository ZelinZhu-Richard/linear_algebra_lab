import { Rational } from "./rational";
import type { ArithmeticMode, MathMatrix, MathVector, Numeric } from "./types";
import { LinearAlgebraError } from "./types";

export function isRational(value: Numeric): value is Rational {
  return value instanceof Rational;
}

export function arithmeticMode(
  values: MathVector | MathMatrix,
): ArithmeticMode {
  for (const value of values) {
    if (Array.isArray(value)) {
      if (value.some((entry) => !isRational(entry))) {
        return "approximate";
      }
    } else if (!isRational(value as Numeric)) {
      return "approximate";
    }
  }
  return "exact";
}

export function numericToNumber(value: Numeric): number {
  const result = isRational(value) ? value.toNumber() : value;
  if (
    !Number.isFinite(result) ||
    (isRational(value) && !value.isZero() && result === 0)
  ) {
    throw new LinearAlgebraError(
      "invalid-number",
      "A numerical value is not finite.",
    );
  }
  return result;
}

export function assertFiniteNumeric(value: Numeric): void {
  if (!isRational(value) && !Number.isFinite(value)) {
    throw new LinearAlgebraError(
      "invalid-number",
      "A numerical value is not finite.",
    );
  }
}

export function numericEquals(
  left: Numeric,
  right: Numeric,
  tolerance = 1e-10,
): boolean {
  if (isRational(left) && isRational(right)) {
    return left.equals(right);
  }
  return Math.abs(numericToNumber(left) - numericToNumber(right)) <= tolerance;
}

function expandScientificNotation(mantissa: string, exponent: number): string {
  const negative = mantissa.startsWith("-");
  const unsigned = negative ? mantissa.slice(1) : mantissa;
  const [whole, fraction = ""] = unsigned.split(".");
  const digits = `${whole}${fraction}`;
  const decimalIndex = whole.length + exponent;
  const expanded =
    decimalIndex <= 0
      ? `0.${"0".repeat(-decimalIndex)}${digits}`
      : decimalIndex >= digits.length
        ? `${digits}${"0".repeat(decimalIndex - digits.length)}`
        : `${digits.slice(0, decimalIndex)}.${digits.slice(decimalIndex)}`;
  return negative ? `-${expanded}` : expanded;
}

export function numericToString(value: Numeric): string {
  if (isRational(value)) return value.toString();
  const numeric = numericToNumber(value);
  if (Object.is(numeric, -0) || numeric === 0) return "0";
  const formatted = numeric
    .toPrecision(12)
    .replace(/(\.\d*?[1-9])0+(?=e|$)/u, "$1")
    .replace(/\.0+(?=e|$)/u, "");
  const [mantissa, exponent] = formatted.split("e");
  return exponent === undefined
    ? mantissa
    : expandScientificNotation(mantissa, Number(exponent));
}
