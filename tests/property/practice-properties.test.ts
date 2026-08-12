import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { QuickCheckSpecification } from "@/lib/content";
import { gradeQuickCheckAnswer, seededQuestionOrder } from "@/lib/practice";

describe("practice properties", () => {
  it("accepts any common nonzero scaling of an exact rational", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1_000, max: 1_000 }),
        fc.integer({ min: 1, max: 1_000 }),
        fc.integer({ min: -20, max: 20 }).filter((value) => value !== 0),
        (numerator, denominator, scale) => {
          const result = gradeQuickCheckAnswer(
            { kind: "exact-scalar", expected: `${numerator}/${denominator}` },
            {
              kind: "exact-scalar",
              value: `${numerator * scale}/${denominator * scale}`,
            },
          );
          expect(result.correct).toBe(true);
        },
      ),
      { seed: 347, numRuns: 100 },
    );
  });

  it("accepts shifted particular points and nonzero-scaled affine directions", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.integer({ min: -8, max: 8 }),
          fc.integer({ min: -8, max: 8 }),
        ),
        fc
          .tuple(
            fc.integer({ min: -8, max: 8 }),
            fc.integer({ min: -8, max: 8 }),
          )
          .filter(([x, y]) => x !== 0 || y !== 0),
        fc.integer({ min: -8, max: 8 }),
        fc.integer({ min: -8, max: 8 }).filter((value) => value !== 0),
        ([px, py], [dx, dy], shift, scale) => {
          const result = gradeQuickCheckAnswer(
            {
              kind: "parametric-vector-form",
              particular: [String(px), String(py)],
              directions: [[String(dx), String(dy)]],
            },
            {
              kind: "parametric-vector-form",
              particular: [String(px + shift * dx), String(py + shift * dy)],
              directions: [[String(scale * dx), String(scale * dy)]],
            },
          );
          expect(result.correct).toBe(true);
        },
      ),
      { seed: 347, numRuns: 100 },
    );
  });

  it("always returns a full deterministic permutation", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.string({ minLength: 1, maxLength: 12 }), {
          minLength: 1,
          maxLength: 20,
        }),
        fc.string({ maxLength: 20 }),
        fc.integer(),
        (ids, seed, cycle) => {
          const questions: QuickCheckSpecification[] = ids.map((id) => ({
            id,
            moduleId: "vectors",
            concept: id,
            prompt: id,
            answer: { kind: "exact-scalar", expected: "0" },
            feedback: { correct: "", hint: "", explanation: "" },
          }));
          const first = seededQuestionOrder(
            questions,
            "property-salt",
            seed,
            cycle,
          ).map(({ id }) => id);
          const second = seededQuestionOrder(
            questions,
            "property-salt",
            seed,
            cycle,
          ).map(({ id }) => id);
          expect(first).toEqual(second);
          expect(new Set(first)).toEqual(new Set(ids));
        },
      ),
      { seed: 347, numRuns: 100 },
    );
  });
});
