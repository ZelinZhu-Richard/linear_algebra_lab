import { Rational } from "../math/rational";
import { normalizeMathInput } from "./unicode-normalization";

export const SCALAR_INPUT_LIMITS = Object.freeze({
  maxInputLength: 96,
  maxLiteralDigits: 100,
  maxTokens: 128,
  maxDepth: 16,
  maxExactExponent: 32,
  maxApproximateExponent: 64,
  maxExactResultBits: 16_384,
});

export type ScalarParseErrorCode =
  | "empty"
  | "too-long"
  | "literal-too-long"
  | "too-many-tokens"
  | "too-deep"
  | "unexpected-token"
  | "unsupported-identifier"
  | "division-by-zero"
  | "domain-error"
  | "exponent-out-of-range"
  | "exact-result-too-large"
  | "non-finite";

export interface ExactScalarResult {
  readonly kind: "exact";
  readonly value: Rational;
  readonly input: string;
  readonly normalizedInput: string;
}

export type ApproximationProvenanceKind =
  "constant" | "function" | "power" | "operation";

export interface ApproximationProvenance {
  readonly kind: ApproximationProvenanceKind;
  readonly label: string;
  readonly position: number;
}

export type ApproximationWarningCode =
  "finite-precision" | "approximate-dependency" | "approximate-denominator";

export interface ApproximationWarning {
  readonly code: ApproximationWarningCode;
  readonly message: string;
}

export interface ApproximateScalarResult {
  readonly kind: "approximate";
  readonly value: number;
  readonly input: string;
  readonly normalizedInput: string;
  readonly provenance: readonly ApproximationProvenance[];
  readonly warnings: readonly ApproximationWarning[];
}

export interface InvalidScalarResult {
  readonly kind: "invalid";
  readonly input: string;
  readonly normalizedInput: string;
  readonly code: ScalarParseErrorCode;
  readonly message: string;
  readonly position?: number;
}

export type ScalarParseResult =
  ExactScalarResult | ApproximateScalarResult | InvalidScalarResult;

type TokenType =
  | "number"
  | "identifier"
  | "plus"
  | "minus"
  | "multiply"
  | "divide"
  | "power"
  | "left-parenthesis"
  | "right-parenthesis"
  | "end";

interface Token {
  readonly type: TokenType;
  readonly text: string;
  readonly position: number;
}

type EvaluatedValue =
  | { readonly kind: "exact"; readonly value: Rational }
  | {
      readonly kind: "approximate";
      readonly value: number;
      readonly provenance: readonly ApproximationProvenance[];
      readonly warnings: readonly ApproximationWarning[];
    };

const BIGINT_ZERO = BigInt(0);
const BIGINT_ONE = BigInt(1);
const BIGINT_TWO = BigInt(2);

const FINITE_PRECISION_WARNING: ApproximationWarning = Object.freeze({
  code: "finite-precision",
  message: "This result uses finite floating-point precision.",
});
const APPROXIMATE_DEPENDENCY_WARNING: ApproximationWarning = Object.freeze({
  code: "approximate-dependency",
  message:
    "This operation depends on an approximate value, so rounding error can propagate.",
});
const APPROXIMATE_DENOMINATOR_WARNING: ApproximationWarning = Object.freeze({
  code: "approximate-denominator",
  message:
    "Division uses an approximate denominator, which can amplify rounding error.",
});

class ScalarParseException extends Error {
  constructor(
    readonly code: ScalarParseErrorCode,
    message: string,
    readonly position?: number,
  ) {
    super(message);
    this.name = "ScalarParseException";
  }
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;

  const push = (token: Token): void => {
    tokens.push(token);
    if (tokens.length > SCALAR_INPUT_LIMITS.maxTokens) {
      throw new ScalarParseException(
        "too-many-tokens",
        `Use at most ${SCALAR_INPUT_LIMITS.maxTokens} mathematical tokens.`,
        token.position,
      );
    }
  };

  while (index < source.length) {
    const character = source[index];
    if (/\s/.test(character)) {
      index += 1;
      continue;
    }

    const singleCharacterTypes: Readonly<Record<string, TokenType>> = {
      "+": "plus",
      "-": "minus",
      "*": "multiply",
      "/": "divide",
      "^": "power",
      "(": "left-parenthesis",
      ")": "right-parenthesis",
    };
    const singleType = singleCharacterTypes[character];
    if (singleType) {
      push({ type: singleType, text: character, position: index });
      index += 1;
      continue;
    }

    if (
      /\d/.test(character) ||
      (character === "." && /\d/.test(source[index + 1] ?? ""))
    ) {
      const start = index;
      let seenDecimalPoint = false;
      let digits = 0;
      while (index < source.length) {
        const current = source[index];
        if (/\d/.test(current)) {
          digits += 1;
          index += 1;
          continue;
        }
        if (current === "." && !seenDecimalPoint) {
          seenDecimalPoint = true;
          index += 1;
          continue;
        }
        break;
      }
      if (digits > SCALAR_INPUT_LIMITS.maxLiteralDigits) {
        throw new ScalarParseException(
          "literal-too-long",
          `Each number may contain at most ${SCALAR_INPUT_LIMITS.maxLiteralDigits} digits.`,
          start,
        );
      }
      push({
        type: "number",
        text: source.slice(start, index),
        position: start,
      });
      continue;
    }

    if (/[A-Za-z]/.test(character)) {
      const start = index;
      while (index < source.length && /[A-Za-z]/.test(source[index])) {
        index += 1;
      }
      push({
        type: "identifier",
        text: source.slice(start, index),
        position: start,
      });
      continue;
    }

    throw new ScalarParseException(
      "unexpected-token",
      `Unsupported character “${character}”. Use numbers and the listed math symbols only.`,
      index,
    );
  }

  tokens.push({ type: "end", text: "", position: source.length });
  return tokens;
}

function approximate(value: EvaluatedValue): number {
  return value.kind === "exact" ? value.value.toNumber() : value.value;
}

function uniqueWarnings(
  warnings: readonly ApproximationWarning[],
): readonly ApproximationWarning[] {
  const seen = new Set<ApproximationWarningCode>();
  return warnings.filter((warning) => {
    if (seen.has(warning.code)) return false;
    seen.add(warning.code);
    return true;
  });
}

function checkedApproximate(
  value: number,
  position: number,
  provenance: readonly ApproximationProvenance[],
  warnings: readonly ApproximationWarning[],
): EvaluatedValue {
  if (!Number.isFinite(value)) {
    throw new ScalarParseException(
      "non-finite",
      "The expression does not produce a finite number.",
      position,
    );
  }
  return {
    kind: "approximate",
    value,
    provenance,
    warnings: uniqueWarnings(warnings),
  };
}

function derivedApproximation(
  value: number,
  position: number,
  step: ApproximationProvenance,
  dependencies: readonly EvaluatedValue[],
  additionalWarnings: readonly ApproximationWarning[] = [],
): EvaluatedValue {
  const approximateDependencies = dependencies.filter(
    (
      dependency,
    ): dependency is Extract<EvaluatedValue, { kind: "approximate" }> =>
      dependency.kind === "approximate",
  );
  return checkedApproximate(
    value,
    position,
    [
      ...approximateDependencies.flatMap((dependency) => dependency.provenance),
      step,
    ],
    [
      ...approximateDependencies.flatMap((dependency) => dependency.warnings),
      FINITE_PRECISION_WARNING,
      ...(approximateDependencies.length > 0
        ? [APPROXIMATE_DEPENDENCY_WARNING]
        : []),
      ...additionalWarnings,
    ],
  );
}

function integerSquareRoot(value: bigint): bigint {
  if (value < BIGINT_ZERO) {
    throw new RangeError("Square root requires a nonnegative integer.");
  }
  if (value < BIGINT_TWO) {
    return value;
  }
  let estimate = BIGINT_ONE << BigInt(Math.ceil(value.toString(2).length / 2));
  while (true) {
    const next = (estimate + value / estimate) >> BIGINT_ONE;
    if (next >= estimate) {
      return estimate;
    }
    estimate = next;
  }
}

function exactSquareRoot(value: Rational): Rational | null {
  if (value.numerator < BIGINT_ZERO) {
    return null;
  }
  const numeratorRoot = integerSquareRoot(value.numerator);
  const denominatorRoot = integerSquareRoot(value.denominator);
  return numeratorRoot * numeratorRoot === value.numerator &&
    denominatorRoot * denominatorRoot === value.denominator
    ? new Rational(numeratorRoot, denominatorRoot)
    : null;
}

function bigintBitLength(value: bigint): number {
  const magnitude = value < BIGINT_ZERO ? -value : value;
  return magnitude === BIGINT_ZERO ? 1 : magnitude.toString(2).length;
}

function assertExactResultSize(value: Rational, position: number): Rational {
  if (
    bigintBitLength(value.numerator) > SCALAR_INPUT_LIMITS.maxExactResultBits ||
    bigintBitLength(value.denominator) > SCALAR_INPUT_LIMITS.maxExactResultBits
  ) {
    throw new ScalarParseException(
      "exact-result-too-large",
      "That exact expression grows too large to evaluate safely. Use smaller values or fewer repeated powers.",
      position,
    );
  }
  return value;
}

function assertPowerResultSize(
  base: Rational,
  exponent: bigint,
  position: number,
): void {
  const magnitude = exponent < BIGINT_ZERO ? -exponent : exponent;
  const numeratorBits = bigintBitLength(base.numerator);
  const denominatorBits = bigintBitLength(base.denominator);
  const estimatedNumeratorBits =
    BigInt(exponent < BIGINT_ZERO ? denominatorBits : numeratorBits) *
    magnitude;
  const estimatedDenominatorBits =
    BigInt(exponent < BIGINT_ZERO ? numeratorBits : denominatorBits) *
    magnitude;
  const limit = BigInt(SCALAR_INPUT_LIMITS.maxExactResultBits);
  if (estimatedNumeratorBits > limit || estimatedDenominatorBits > limit) {
    throw new ScalarParseException(
      "exact-result-too-large",
      "That exact power grows too large to evaluate safely. Use a smaller base or fewer repeated powers.",
      position,
    );
  }
}

class Parser {
  private cursor = 0;
  private depth = 0;

  constructor(private readonly tokens: readonly Token[]) {}

  parse(): EvaluatedValue {
    const result = this.parseAdditive();
    const trailing = this.peek();
    if (trailing.type !== "end") {
      throw new ScalarParseException(
        "unexpected-token",
        `Unexpected “${trailing.text}”. Check for a missing operator.`,
        trailing.position,
      );
    }
    return result;
  }

  private peek(): Token {
    return this.tokens[this.cursor];
  }

  private consume(type?: TokenType): Token {
    const token = this.peek();
    if (type && token.type !== type) {
      throw new ScalarParseException(
        "unexpected-token",
        `Expected ${type.replaceAll("-", " ")}, but found ${token.text || "the end of the expression"}.`,
        token.position,
      );
    }
    this.cursor += 1;
    return token;
  }

  private withDepth<T>(position: number, callback: () => T): T {
    this.depth += 1;
    if (this.depth > SCALAR_INPUT_LIMITS.maxDepth) {
      throw new ScalarParseException(
        "too-deep",
        `Use at most ${SCALAR_INPUT_LIMITS.maxDepth} nested operations or groups.`,
        position,
      );
    }
    try {
      return callback();
    } finally {
      this.depth -= 1;
    }
  }

  private parseAdditive(): EvaluatedValue {
    let left = this.parseMultiplicative();
    while (this.peek().type === "plus" || this.peek().type === "minus") {
      const operator = this.consume();
      const right = this.parseMultiplicative();
      if (left.kind === "exact" && right.kind === "exact") {
        left = {
          kind: "exact",
          value: assertExactResultSize(
            operator.type === "plus"
              ? left.value.add(right.value)
              : left.value.subtract(right.value),
            operator.position,
          ),
        };
      } else {
        left = derivedApproximation(
          operator.type === "plus"
            ? approximate(left) + approximate(right)
            : approximate(left) - approximate(right),
          operator.position,
          {
            kind: "operation",
            label: operator.type === "plus" ? "addition" : "subtraction",
            position: operator.position,
          },
          [left, right],
        );
      }
    }
    return left;
  }

  private parseMultiplicative(): EvaluatedValue {
    let left = this.parseUnary();
    while (this.peek().type === "multiply" || this.peek().type === "divide") {
      const operator = this.consume();
      const right = this.parseUnary();
      const denominatorIsZero =
        right.kind === "exact"
          ? right.value.isZero()
          : Math.abs(right.value) <= 1e-15;
      if (operator.type === "divide" && denominatorIsZero) {
        throw new ScalarParseException(
          "division-by-zero",
          "Division by zero is undefined. Change the denominator.",
          operator.position,
        );
      }
      if (left.kind === "exact" && right.kind === "exact") {
        left = {
          kind: "exact",
          value: assertExactResultSize(
            operator.type === "multiply"
              ? left.value.multiply(right.value)
              : left.value.divide(right.value),
            operator.position,
          ),
        };
      } else {
        left = derivedApproximation(
          operator.type === "multiply"
            ? approximate(left) * approximate(right)
            : approximate(left) / approximate(right),
          operator.position,
          {
            kind: "operation",
            label: operator.type === "multiply" ? "multiplication" : "division",
            position: operator.position,
          },
          [left, right],
          operator.type === "divide" && right.kind === "approximate"
            ? [APPROXIMATE_DENOMINATOR_WARNING]
            : [],
        );
      }
    }
    return left;
  }

  private parseUnary(): EvaluatedValue {
    const token = this.peek();
    if (token.type === "plus" || token.type === "minus") {
      this.consume();
      return this.withDepth(token.position, () => {
        const value = this.parseUnary();
        if (token.type === "plus") {
          return value;
        }
        return value.kind === "exact"
          ? { kind: "exact", value: value.value.negate() }
          : derivedApproximation(
              -value.value,
              token.position,
              {
                kind: "operation",
                label: "negation",
                position: token.position,
              },
              [value],
            );
      });
    }
    return this.parsePower();
  }

  private parsePower(): EvaluatedValue {
    const base = this.parsePrimary();
    if (this.peek().type !== "power") {
      return base;
    }
    const operator = this.consume("power");
    const exponent = this.withDepth(operator.position, () => this.parseUnary());
    const numericExponent = approximate(exponent);
    if (
      !Number.isFinite(numericExponent) ||
      Math.abs(numericExponent) > SCALAR_INPUT_LIMITS.maxApproximateExponent
    ) {
      throw new ScalarParseException(
        "exponent-out-of-range",
        `Exponents must have absolute value at most ${SCALAR_INPUT_LIMITS.maxApproximateExponent}.`,
        operator.position,
      );
    }

    if (
      base.kind === "exact" &&
      exponent.kind === "exact" &&
      exponent.value.isInteger()
    ) {
      const exactExponent = exponent.value.numerator;
      if (base.value.isZero() && exactExponent < BIGINT_ZERO) {
        throw new ScalarParseException(
          "division-by-zero",
          "Zero cannot be raised to a negative power.",
          operator.position,
        );
      }
      if (
        exactExponent > BigInt(SCALAR_INPUT_LIMITS.maxExactExponent) ||
        exactExponent < -BigInt(SCALAR_INPUT_LIMITS.maxExactExponent)
      ) {
        throw new ScalarParseException(
          "exponent-out-of-range",
          `Exact integer exponents must have absolute value at most ${SCALAR_INPUT_LIMITS.maxExactExponent}.`,
          operator.position,
        );
      }
      assertPowerResultSize(base.value, exactExponent, operator.position);
      return {
        kind: "exact",
        value: assertExactResultSize(
          base.value.pow(exactExponent),
          operator.position,
        ),
      };
    }

    const numericBase = approximate(base);
    let result: number;
    if (
      numericBase < 0 &&
      exponent.kind === "exact" &&
      exponent.value.denominator % BIGINT_TWO !== BIGINT_ZERO
    ) {
      const numeratorIsOdd =
        (exponent.value.numerator < BIGINT_ZERO
          ? -exponent.value.numerator
          : exponent.value.numerator) %
          BIGINT_TWO !==
        BIGINT_ZERO;
      const magnitude = Math.pow(-numericBase, numericExponent);
      result = numeratorIsOdd ? -magnitude : magnitude;
    } else {
      result = Math.pow(numericBase, numericExponent);
    }
    if (Number.isNaN(result)) {
      throw new ScalarParseException(
        "domain-error",
        "That power is not a real number. Check the base and exponent.",
        operator.position,
      );
    }
    return derivedApproximation(
      result,
      operator.position,
      {
        kind: "power",
        label: "exponentiation",
        position: operator.position,
      },
      [base, exponent],
    );
  }

  private parsePrimary(): EvaluatedValue {
    const token = this.peek();
    if (token.type === "number") {
      this.consume();
      return { kind: "exact", value: Rational.fromDecimalString(token.text) };
    }
    if (token.type === "left-parenthesis") {
      this.consume();
      return this.withDepth(token.position, () => {
        const value = this.parseAdditive();
        this.consume("right-parenthesis");
        return value;
      });
    }
    if (token.type === "identifier") {
      this.consume();
      if (token.text === "pi") {
        return derivedApproximation(
          Math.PI,
          token.position,
          { kind: "constant", label: "pi", position: token.position },
          [],
        );
      }
      if (token.text === "e") {
        return derivedApproximation(
          Math.E,
          token.position,
          { kind: "constant", label: "e", position: token.position },
          [],
        );
      }
      if (["sqrt", "sin", "cos", "tan"].includes(token.text)) {
        return this.parseFunction(token);
      }
      throw new ScalarParseException(
        "unsupported-identifier",
        `“${token.text}” is not supported. Use sqrt, sin, cos, tan, pi, or e.`,
        token.position,
      );
    }
    throw new ScalarParseException(
      "unexpected-token",
      token.type === "end"
        ? "The expression ends before a value was provided."
        : `Unexpected “${token.text}”. Enter a number or supported function.`,
      token.position,
    );
  }

  private parseFunction(functionToken: Token): EvaluatedValue {
    this.consume("left-parenthesis");
    const argument = this.withDepth(functionToken.position, () =>
      this.parseAdditive(),
    );
    this.consume("right-parenthesis");

    if (functionToken.text === "sqrt") {
      if (argument.kind === "exact") {
        if (argument.value.numerator < BIGINT_ZERO) {
          throw new ScalarParseException(
            "domain-error",
            "Square root requires a nonnegative real input.",
            functionToken.position,
          );
        }
        const root = exactSquareRoot(argument.value);
        if (root) {
          return { kind: "exact", value: root };
        }
      }
      const input = approximate(argument);
      if (input < 0) {
        throw new ScalarParseException(
          "domain-error",
          "Square root requires a nonnegative real input.",
          functionToken.position,
        );
      }
      return derivedApproximation(
        Math.sqrt(input),
        functionToken.position,
        {
          kind: "function",
          label: "sqrt",
          position: functionToken.position,
        },
        [argument],
      );
    }

    const input = approximate(argument);
    if (functionToken.text === "tan" && Math.abs(Math.cos(input)) <= 1e-12) {
      throw new ScalarParseException(
        "domain-error",
        "tan is undefined at this angle.",
        functionToken.position,
      );
    }
    const functions: Readonly<Record<string, (value: number) => number>> = {
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
    };
    return derivedApproximation(
      functions[functionToken.text](input),
      functionToken.position,
      {
        kind: "function",
        label: functionToken.text,
        position: functionToken.position,
      },
      [argument],
    );
  }
}

export function parseScalar(input: string): ScalarParseResult {
  if (input.length > SCALAR_INPUT_LIMITS.maxInputLength) {
    return {
      kind: "invalid",
      input,
      normalizedInput: "",
      code: "too-long",
      message: `Use at most ${SCALAR_INPUT_LIMITS.maxInputLength} characters.`,
    };
  }
  const normalizedInput = normalizeMathInput(input);
  if (normalizedInput.length === 0) {
    return {
      kind: "invalid",
      input,
      normalizedInput,
      code: "empty",
      message: "Enter a number or supported mathematical expression.",
    };
  }
  if (normalizedInput.length > SCALAR_INPUT_LIMITS.maxInputLength) {
    return {
      kind: "invalid",
      input,
      normalizedInput,
      code: "too-long",
      message: `Use at most ${SCALAR_INPUT_LIMITS.maxInputLength} characters.`,
    };
  }

  try {
    const value = new Parser(tokenize(normalizedInput)).parse();
    if (value.kind === "exact") {
      return {
        kind: "exact",
        value: value.value,
        input,
        normalizedInput,
      };
    }
    return {
      kind: "approximate",
      value: value.value,
      input,
      normalizedInput,
      provenance: value.provenance,
      warnings: value.warnings,
    };
  } catch (error) {
    if (error instanceof ScalarParseException) {
      return {
        kind: "invalid",
        input,
        normalizedInput,
        code: error.code,
        message: error.message,
        position: error.position,
      };
    }
    return {
      kind: "invalid",
      input,
      normalizedInput,
      code: "unexpected-token",
      message: "The expression could not be parsed. Check its syntax.",
    };
  }
}
