import type {
  ApproximationProvenanceKind,
  ApproximationWarningCode,
  ScalarParseResult,
} from "@/lib/parsing";

export const APPROXIMATION_DETAIL_LIMITS = Object.freeze({
  locations: 8,
  sources: 12,
  warnings: 6,
});

export interface LocatedScalarResult {
  readonly location: string;
  readonly result: ScalarParseResult;
}

export interface ApproximationSourceDetail {
  readonly location: string;
  readonly kind: ApproximationProvenanceKind;
  readonly label: string;
  /** Zero-based character position within this scalar expression. */
  readonly position: number;
}

export interface ApproximationWarningDetail {
  readonly code: ApproximationWarningCode;
  readonly message: string;
}

export interface AggregatedApproximationDetails {
  readonly locations: readonly string[];
  readonly sources: readonly ApproximationSourceDetail[];
  readonly warnings: readonly ApproximationWarningDetail[];
  readonly omittedLocationCount: number;
  readonly omittedSourceCount: number;
  readonly omittedWarningCount: number;
}

/**
 * Keep approximation disclosure deterministic and small enough for a lesson
 * control panel, even when many matrix entries contain long expressions.
 */
export function aggregateApproximationDetails(
  entries: readonly LocatedScalarResult[],
): AggregatedApproximationDetails {
  const locations: string[] = [];
  const sources: ApproximationSourceDetail[] = [];
  const warnings: ApproximationWarningDetail[] = [];
  const seenLocations = new Set<string>();
  const seenSources = new Set<string>();
  const seenWarnings = new Set<ApproximationWarningCode>();
  let totalLocations = 0;
  let totalSources = 0;
  let totalWarnings = 0;

  for (const { location, result } of entries) {
    if (result.kind !== "approximate") continue;

    if (!seenLocations.has(location)) {
      seenLocations.add(location);
      totalLocations += 1;
      if (locations.length < APPROXIMATION_DETAIL_LIMITS.locations) {
        locations.push(location);
      }
    }

    for (const source of result.provenance) {
      const key = `${location}\u0000${source.kind}\u0000${source.label}\u0000${source.position}`;
      if (seenSources.has(key)) continue;
      seenSources.add(key);
      totalSources += 1;
      if (sources.length < APPROXIMATION_DETAIL_LIMITS.sources) {
        sources.push({ location, ...source });
      }
    }

    for (const warning of result.warnings) {
      if (seenWarnings.has(warning.code)) continue;
      seenWarnings.add(warning.code);
      totalWarnings += 1;
      if (warnings.length < APPROXIMATION_DETAIL_LIMITS.warnings) {
        warnings.push(warning);
      }
    }
  }

  return {
    locations,
    sources,
    warnings,
    omittedLocationCount: Math.max(0, totalLocations - locations.length),
    omittedSourceCount: Math.max(0, totalSources - sources.length),
    omittedWarningCount: Math.max(0, totalWarnings - warnings.length),
  };
}

export function locateMatrixResults(
  entries: readonly (readonly ScalarParseResult[])[],
  matrixLabel: string,
): LocatedScalarResult[] {
  return entries.flatMap((row, rowIndex) =>
    row.map((result, columnIndex) => ({
      location: `${matrixLabel} row ${rowIndex + 1}, column ${columnIndex + 1}`,
      result,
    })),
  );
}
