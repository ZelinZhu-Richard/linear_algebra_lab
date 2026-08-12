import { describe, expect, it } from "vitest";

import { parseScalar } from "@/lib/parsing";
import {
  aggregateApproximationDetails,
  APPROXIMATION_DETAIL_LIMITS,
} from "@/lib/ui/approximation-details";

describe("aggregateApproximationDetails", () => {
  it("retains the entry location, parser provenance, and precision warning", () => {
    const details = aggregateApproximationDetails([
      {
        location: "Matrix A row 1, column 2",
        result: parseScalar("sqrt(2)"),
      },
      { location: "Matrix A row 2, column 1", result: parseScalar("3/4") },
    ]);

    expect(details.locations).toEqual(["Matrix A row 1, column 2"]);
    expect(details.sources).toEqual([
      {
        location: "Matrix A row 1, column 2",
        kind: "function",
        label: "sqrt",
        position: 0,
      },
    ]);
    expect(details.warnings).toContainEqual({
      code: "finite-precision",
      message: "This result uses finite floating-point precision.",
    });
  });

  it("deduplicates warnings and bounds every rendered collection", () => {
    const entries = Array.from(
      { length: APPROXIMATION_DETAIL_LIMITS.locations + 5 },
      (_, index) => ({
        location: `Matrix row ${index + 1}, column 1`,
        result: parseScalar("sin(pi/6)"),
      }),
    );
    const details = aggregateApproximationDetails(entries);

    expect(details.locations).toHaveLength(
      APPROXIMATION_DETAIL_LIMITS.locations,
    );
    expect(details.sources).toHaveLength(APPROXIMATION_DETAIL_LIMITS.sources);
    expect(details.warnings.map(({ code }) => code)).toEqual([
      "finite-precision",
      "approximate-dependency",
    ]);
    expect(details.omittedLocationCount).toBe(5);
    expect(details.omittedSourceCount).toBeGreaterThan(0);
  });
});
