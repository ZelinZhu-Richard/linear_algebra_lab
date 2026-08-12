export interface SerializedRational {
  readonly numerator: string;
  readonly denominator: string;
}

const BIGINT_ZERO = BigInt(0);
const BIGINT_ONE = BigInt(1);
const BIGINT_TEN = BigInt(10);

function scientificParts(value: bigint): {
  readonly mantissa: number;
  readonly exponent: number;
} {
  const digits = (value < BIGINT_ZERO ? -value : value).toString();
  const significantDigits = digits.slice(0, 17);
  return {
    mantissa: Number(significantDigits) / 10 ** (significantDigits.length - 1),
    exponent: digits.length - 1,
  };
}

function greatestCommonDivisor(a: bigint, b: bigint): bigint {
  let left = a < BIGINT_ZERO ? -a : a;
  let right = b < BIGINT_ZERO ? -b : b;

  while (right !== BIGINT_ZERO) {
    const remainder = left % right;
    left = right;
    right = remainder;
  }

  return left;
}

function toBigInt(value: bigint | number | string, label: string): bigint {
  if (typeof value === "bigint") {
    return value;
  }

  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(`${label} must be a safe integer.`);
    }
    return BigInt(value);
  }

  if (!/^[+-]?\d+$/.test(value)) {
    throw new SyntaxError(`${label} must be an integer string.`);
  }
  return BigInt(value);
}

/**
 * An immutable, normalized exact rational number.
 *
 * Raw bigint values never cross a JSON boundary: use `toJSON()` or
 * `serializeRational()` instead.
 */
export class Rational {
  readonly numerator: bigint;
  readonly denominator: bigint;

  constructor(
    numerator: bigint | number | string,
    denominator: bigint | number | string = BIGINT_ONE,
  ) {
    let normalizedNumerator = toBigInt(numerator, "Numerator");
    let normalizedDenominator = toBigInt(denominator, "Denominator");

    if (normalizedDenominator === BIGINT_ZERO) {
      throw new RangeError("A rational denominator cannot be zero.");
    }

    if (normalizedDenominator < BIGINT_ZERO) {
      normalizedNumerator = -normalizedNumerator;
      normalizedDenominator = -normalizedDenominator;
    }

    if (normalizedNumerator === BIGINT_ZERO) {
      this.numerator = BIGINT_ZERO;
      this.denominator = BIGINT_ONE;
      return;
    }

    const divisor = greatestCommonDivisor(
      normalizedNumerator,
      normalizedDenominator,
    );
    this.numerator = normalizedNumerator / divisor;
    this.denominator = normalizedDenominator / divisor;
  }

  static readonly ZERO = new Rational(BIGINT_ZERO);
  static readonly ONE = new Rational(BIGINT_ONE);

  static fromInteger(value: bigint | number | string): Rational {
    return new Rational(value);
  }

  static parse(input: string): Rational {
    const source = input.trim();
    const fractionMatch = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(source);
    if (fractionMatch) {
      return new Rational(fractionMatch[1], fractionMatch[2]);
    }

    return Rational.fromDecimalString(source);
  }

  static fromDecimalString(input: string): Rational {
    const source = input.trim();
    const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/.exec(source);
    if (!match) {
      throw new SyntaxError(`Invalid exact decimal: ${input}`);
    }

    const sign = match[1] === "-" ? -BIGINT_ONE : BIGINT_ONE;
    const integerPart = match[2] ?? "0";
    const fractionalPart = match[3] ?? match[4] ?? "";
    const denominator = BIGINT_TEN ** BigInt(fractionalPart.length);
    const digits = `${integerPart}${fractionalPart}`.replace(/^0+(?=\d)/, "");
    return new Rational(sign * BigInt(digits || "0"), denominator);
  }

  static fromJSON(value: SerializedRational): Rational {
    if (
      value === null ||
      typeof value !== "object" ||
      typeof value.numerator !== "string" ||
      typeof value.denominator !== "string"
    ) {
      throw new TypeError("Invalid serialized rational value.");
    }
    return new Rational(value.numerator, value.denominator);
  }

  add(other: Rational): Rational {
    return new Rational(
      this.numerator * other.denominator + other.numerator * this.denominator,
      this.denominator * other.denominator,
    );
  }

  subtract(other: Rational): Rational {
    return new Rational(
      this.numerator * other.denominator - other.numerator * this.denominator,
      this.denominator * other.denominator,
    );
  }

  multiply(other: Rational): Rational {
    return new Rational(
      this.numerator * other.numerator,
      this.denominator * other.denominator,
    );
  }

  divide(other: Rational): Rational {
    if (other.isZero()) {
      throw new RangeError("Cannot divide by zero.");
    }
    return new Rational(
      this.numerator * other.denominator,
      this.denominator * other.numerator,
    );
  }

  reciprocal(): Rational {
    if (this.isZero()) {
      throw new RangeError("Zero does not have a reciprocal.");
    }
    return new Rational(this.denominator, this.numerator);
  }

  negate(): Rational {
    return this.isZero()
      ? Rational.ZERO
      : new Rational(-this.numerator, this.denominator);
  }

  abs(): Rational {
    return this.numerator < BIGINT_ZERO ? this.negate() : this;
  }

  pow(exponent: number | bigint): Rational {
    if (typeof exponent === "number" && !Number.isSafeInteger(exponent)) {
      throw new RangeError("A rational exponent must be an integer.");
    }
    const power = typeof exponent === "bigint" ? exponent : BigInt(exponent);
    if (power === BIGINT_ZERO) {
      return Rational.ONE;
    }
    if (power < BIGINT_ZERO) {
      return this.reciprocal().pow(-power);
    }
    return new Rational(this.numerator ** power, this.denominator ** power);
  }

  equals(other: Rational): boolean {
    return (
      this.numerator === other.numerator &&
      this.denominator === other.denominator
    );
  }

  compare(other: Rational): -1 | 0 | 1 {
    const difference =
      this.numerator * other.denominator - other.numerator * this.denominator;
    return difference < BIGINT_ZERO ? -1 : difference > BIGINT_ZERO ? 1 : 0;
  }

  isZero(): boolean {
    return this.numerator === BIGINT_ZERO;
  }

  isOne(): boolean {
    return this.numerator === this.denominator;
  }

  isInteger(): boolean {
    return this.denominator === BIGINT_ONE;
  }

  toNumber(): number {
    if (this.isZero()) return 0;
    const numerator = scientificParts(this.numerator);
    const denominator = scientificParts(this.denominator);
    let mantissa = numerator.mantissa / denominator.mantissa;
    let exponent = numerator.exponent - denominator.exponent;
    if (mantissa < 1) {
      mantissa *= 10;
      exponent -= 1;
    } else if (mantissa >= 10) {
      mantissa /= 10;
      exponent += 1;
    }
    const magnitude = mantissa * 10 ** exponent;
    return this.numerator < BIGINT_ZERO ? -magnitude : magnitude;
  }

  toString(): string {
    return this.denominator === BIGINT_ONE
      ? this.numerator.toString()
      : `${this.numerator}/${this.denominator}`;
  }

  toDecimalString(maxFractionDigits = 16): string {
    if (!Number.isInteger(maxFractionDigits) || maxFractionDigits < 0) {
      throw new RangeError("maxFractionDigits must be a nonnegative integer.");
    }

    const sign = this.numerator < BIGINT_ZERO ? "-" : "";
    const magnitude =
      this.numerator < BIGINT_ZERO ? -this.numerator : this.numerator;
    const integerPart = magnitude / this.denominator;
    let remainder = magnitude % this.denominator;
    if (remainder === BIGINT_ZERO || maxFractionDigits === 0) {
      return `${sign}${integerPart}`;
    }

    let fraction = "";
    for (
      let index = 0;
      index < maxFractionDigits && remainder !== BIGINT_ZERO;
      index += 1
    ) {
      remainder *= BIGINT_TEN;
      fraction += (remainder / this.denominator).toString();
      remainder %= this.denominator;
    }

    return `${sign}${integerPart}.${fraction}${remainder === BIGINT_ZERO ? "" : "…"}`;
  }

  toJSON(): SerializedRational {
    return serializeRational(this);
  }
}

export function serializeRational(value: Rational): SerializedRational {
  return {
    numerator: value.numerator.toString(),
    denominator: value.denominator.toString(),
  };
}

export function deserializeRational(value: SerializedRational): Rational {
  return Rational.fromJSON(value);
}
