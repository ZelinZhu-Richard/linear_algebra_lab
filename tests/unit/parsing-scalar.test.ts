import { describe, expect, it } from "vitest";

import {
  parseScalar,
  SCALAR_INPUT_LIMITS,
} from "../../lib/parsing/scalar-parser";
import { normalizeMathInput } from "../../lib/parsing/unicode-normalization";

function exact(input: string): string {
  const result = parseScalar(input);
  expect(result.kind).toBe("exact");
  if (result.kind !== "exact") {
    throw new Error(`Expected exact result for ${input}`);
  }
  return result.value.toString();
}

function approximate(input: string): number {
  const result = parseScalar(input);
  expect(result.kind).toBe("approximate");
  if (result.kind !== "approximate") {
    throw new Error(`Expected approximate result for ${input}`);
  }
  return result.value;
}

describe("normalizeMathInput", () => {
  it("normalizes supported Unicode without changing mathematical meaning", () => {
    expect(normalizeMathInput("−π ÷ 2")).toBe("-pi / 2");
    expect(normalizeMathInput("√(2)")).toBe("sqrt(2)");
    expect(normalizeMathInput("3² + 2×4")).toBe("3^2 + 2*4");
  });
});

describe("parseScalar", () => {
  it("keeps rational-only arithmetic exact", () => {
    expect(exact("1/3 + 0.25")).toBe("7/12");
    expect(exact("(2 - 5) * -3/9")).toBe("1");
    expect(exact("2^-3")).toBe("1/8");
    expect(exact("-2^2")).toBe("-4");
    expect(exact("sqrt(4/9)")).toBe("2/3");
  });

  it("labels irrational constants and function results approximate", () => {
    expect(approximate("sqrt(2)")).toBeCloseTo(Math.SQRT2, 12);
    expect(approximate("pi/4")).toBeCloseTo(Math.PI / 4, 12);
    expect(approximate("sin(pi/6)")).toBeCloseTo(0.5, 12);
    expect(approximate("cos(pi/3)")).toBeCloseTo(0.5, 12);
    expect(approximate("2^0.5")).toBeCloseTo(Math.SQRT2, 12);
    expect(approximate("(-8)^(1/3)")).toBeCloseTo(-2, 12);
    expect(approximate("(-8)^(2/3)")).toBeCloseTo(4, 12);
    expect(parseScalar("(-8)^(1/2)")).toMatchObject({
      kind: "invalid",
      code: "domain-error",
    });
  });

  it("records deterministic approximation provenance and warnings", () => {
    const result = parseScalar("sin(pi/6)");
    expect(result.kind).toBe("approximate");
    if (result.kind !== "approximate") return;

    expect(result.provenance).toEqual([
      { kind: "constant", label: "pi", position: 4 },
      { kind: "operation", label: "division", position: 6 },
      { kind: "function", label: "sin", position: 0 },
    ]);
    expect(result.warnings.map((warning) => warning.code)).toEqual([
      "finite-precision",
      "approximate-dependency",
    ]);
  });

  it("warns when division uses an approximate denominator", () => {
    const result = parseScalar("1/pi");
    expect(result.kind).toBe("approximate");
    if (result.kind !== "approximate") return;

    expect(
      result.provenance.map(({ kind, label }) => ({ kind, label })),
    ).toEqual([
      { kind: "constant", label: "pi" },
      { kind: "operation", label: "division" },
    ]);
    expect(result.warnings.map((warning) => warning.code)).toEqual([
      "finite-precision",
      "approximate-dependency",
      "approximate-denominator",
    ]);
  });

  it("does not attach approximation metadata to exact expressions", () => {
    expect(parseScalar("sqrt(4/9)")).toEqual(
      expect.not.objectContaining({ provenance: expect.anything() }),
    );
    expect(parseScalar("sqrt(4/9)")).toEqual(
      expect.not.objectContaining({ warnings: expect.anything() }),
    );
  });

  it("rejects unsafe identifiers and JavaScript-like syntax", () => {
    for (const input of [
      "__proto__",
      "constructor",
      "fetch(1)",
      "import(1)",
      "process",
      "window",
      "document",
      "alert(1)",
      "2;doSomething()",
      "Math.sqrt(2)",
    ]) {
      expect(parseScalar(input).kind, input).toBe("invalid");
    }
  });

  it("returns actionable domain and zero-division errors", () => {
    expect(parseScalar("1/0")).toMatchObject({
      kind: "invalid",
      code: "division-by-zero",
    });
    expect(parseScalar("sqrt(-1)")).toMatchObject({
      kind: "invalid",
      code: "domain-error",
    });
    expect(parseScalar("tan(pi/2)")).toMatchObject({
      kind: "invalid",
      code: "domain-error",
    });
    expect(parseScalar("1/sin(pi)")).toMatchObject({
      kind: "invalid",
      code: "division-by-zero",
    });
    expect(parseScalar("0^-1")).toMatchObject({
      kind: "invalid",
      code: "division-by-zero",
    });
  });

  it("enforces bounded input, literal, nesting, and exponent work", () => {
    expect(
      parseScalar("1".repeat(SCALAR_INPUT_LIMITS.maxInputLength + 1)),
    ).toMatchObject({
      kind: "invalid",
      code: "too-long",
    });
    expect(parseScalar("√".repeat(1_000))).toMatchObject({
      kind: "invalid",
      code: "too-long",
      normalizedInput: "",
    });
    expect(SCALAR_INPUT_LIMITS.maxLiteralDigits).toBe(100);
    expect(
      parseScalar(`2^${SCALAR_INPUT_LIMITS.maxExactExponent + 1}`),
    ).toMatchObject({
      kind: "invalid",
      code: "exponent-out-of-range",
    });
    const nested = `${"(".repeat(SCALAR_INPUT_LIMITS.maxDepth + 1)}1${")".repeat(
      SCALAR_INPUT_LIMITS.maxDepth + 1,
    )}`;
    expect(parseScalar(nested)).toMatchObject({
      kind: "invalid",
      code: "too-deep",
    });
    expect(parseScalar("((((9^32)^32)^32)^32)^32")).toMatchObject({
      kind: "invalid",
      code: "exact-result-too-large",
    });
    expect(SCALAR_INPUT_LIMITS.maxExactResultBits).toBe(16_384);
  });

  it("rejects implicit multiplication and malformed formulas", () => {
    expect(parseScalar("2pi")).toMatchObject({
      kind: "invalid",
      code: "unexpected-token",
    });
    expect(parseScalar("sqrt 2")).toMatchObject({
      kind: "invalid",
      code: "unexpected-token",
    });
    expect(parseScalar("1..2").kind).toBe("invalid");
    expect(parseScalar("")).toMatchObject({ kind: "invalid", code: "empty" });
  });
});
