import type { QuickCheckAnswer } from "@/lib/content";

export type PracticeResponse =
  | {
      readonly kind: "exact-scalar";
      readonly value: string;
    }
  | {
      readonly kind: "exact-vector";
      readonly values: readonly string[];
    }
  | {
      readonly kind: "exact-coefficients";
      readonly values: readonly string[];
    }
  | {
      readonly kind: "choice";
      readonly optionIds: readonly string[];
    }
  | {
      readonly kind: "row-operation";
      readonly value: string;
    }
  | {
      readonly kind: "parametric-vector-form";
      readonly particular: readonly string[];
      readonly directions: readonly (readonly string[])[];
    };

export interface PracticeGradeResult {
  readonly correct: boolean;
  readonly status: "correct" | "incorrect" | "invalid";
  readonly message: string;
}

export function emptyPracticeResponse(
  answer: QuickCheckAnswer,
): PracticeResponse {
  switch (answer.kind) {
    case "exact-scalar":
      return { kind: answer.kind, value: "" };
    case "exact-vector":
    case "exact-coefficients":
      return {
        kind: answer.kind,
        values: answer.expected.map(() => ""),
      };
    case "choice":
      return { kind: answer.kind, optionIds: [] };
    case "row-operation":
      return { kind: answer.kind, value: "" };
    case "parametric-vector-form":
      return {
        kind: answer.kind,
        particular: answer.particular.map(() => ""),
        directions: answer.directions.map((direction) =>
          direction.map(() => ""),
        ),
      };
  }
}
