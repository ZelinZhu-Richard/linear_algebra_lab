import type { Rational } from "./rational";

export type Numeric = Rational | number;
export type MathVector = readonly Numeric[];
export type MathMatrix = readonly (readonly Numeric[])[];

export type ArithmeticMode = "exact" | "approximate";

export interface MatrixShape {
  readonly rows: number;
  readonly columns: number;
}

export interface PivotPosition {
  readonly row: number;
  readonly column: number;
}

export interface NumericalPolicy {
  /** Explicit zero threshold. When omitted, a scale-aware threshold is used. */
  readonly tolerance?: number;
}

export class LinearAlgebraError extends Error {
  readonly code:
    | "dimension-mismatch"
    | "empty-matrix"
    | "ragged-matrix"
    | "singular-matrix"
    | "zero-vector"
    | "invalid-number";

  constructor(code: LinearAlgebraError["code"], message: string) {
    super(message);
    this.name = "LinearAlgebraError";
    this.code = code;
  }
}
