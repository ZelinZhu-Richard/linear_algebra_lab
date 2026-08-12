import { describe, expect, it } from "vitest";

import {
  Rational,
  deserializeRational,
  serializeRational,
} from "../../lib/math/rational";

describe("Rational", () => {
  it("normalizes signs, common factors, and zero", () => {
    expect(new Rational(-2, -4).toString()).toBe("1/2");
    expect(new Rational(2, -4).toString()).toBe("-1/2");
    expect(new Rational(0, -999).toString()).toBe("0");
    expect(new Rational(0, -999).denominator).toBe(BigInt(1));
  });

  it("rejects a zero denominator", () => {
    expect(() => new Rational(1, 0)).toThrow(/denominator cannot be zero/i);
  });

  it("parses integers, fractions, and terminating decimals exactly", () => {
    expect(Rational.parse("-7/21").toString()).toBe("-1/3");
    expect(Rational.parse("0.25").toString()).toBe("1/4");
    expect(Rational.parse("-.125").toString()).toBe("-1/8");
    expect(Rational.parse("12.").toString()).toBe("12");
  });

  it("performs exact arithmetic without floating-point conversion", () => {
    const oneThird = new Rational(1, 3);
    const oneSixth = new Rational(1, 6);
    expect(oneThird.add(oneSixth).toString()).toBe("1/2");
    expect(oneThird.subtract(oneSixth).toString()).toBe("1/6");
    expect(oneThird.multiply(new Rational(-9, 2)).toString()).toBe("-3/2");
    expect(oneThird.divide(oneSixth).toString()).toBe("2");
    expect(new Rational(2, 3).pow(-2).toString()).toBe("9/4");
  });

  it("compares and identifies canonical values", () => {
    expect(new Rational(2, 4).equals(new Rational(1, 2))).toBe(true);
    expect(new Rational(-1, 3).compare(new Rational(-1, 4))).toBe(-1);
    expect(Rational.ZERO.isZero()).toBe(true);
    expect(Rational.ONE.isOne()).toBe(true);
  });

  it("serializes bigint values as JSON-safe decimal strings", () => {
    const value = new Rational(
      BigInt("9007199254740993123456789"),
      BigInt("7000000000000000000000000"),
    );
    const serialized = serializeRational(value);
    expect(() => JSON.stringify(value)).not.toThrow();
    expect(JSON.parse(JSON.stringify(value))).toEqual(serialized);
    expect(deserializeRational(serialized).equals(value)).toBe(true);
  });

  it("formats finite and repeating decimal previews", () => {
    expect(new Rational(1, 8).toDecimalString()).toBe("0.125");
    expect(new Rational(-1, 3).toDecimalString(4)).toBe("-0.3333…");
  });
});
