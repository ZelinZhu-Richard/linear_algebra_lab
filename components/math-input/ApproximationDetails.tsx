import type { AggregatedApproximationDetails } from "@/lib/ui/approximation-details";

interface ApproximationDetailsProps {
  readonly details: AggregatedApproximationDetails;
}

function omittedSuffix(count: number): string {
  return count > 0 ? `, plus ${count} more` : "";
}

export function ApproximationDetails({ details }: ApproximationDetailsProps) {
  if (details.locations.length === 0) return null;

  return (
    <div className="approximation-details" aria-label="Approximation details">
      <p>
        <strong>Approximate inputs:</strong> {details.locations.join("; ")}
        {omittedSuffix(details.omittedLocationCount)}.
      </p>
      {details.sources.length > 0 ? (
        <>
          <p>
            <strong>Approximation sources:</strong>
          </p>
          <ul>
            {details.sources.map((source) => (
              <li
                key={`${source.location}-${source.kind}-${source.label}-${source.position}`}
              >
                {source.location}: {source.label} ({source.kind}, character{" "}
                {source.position + 1})
              </li>
            ))}
            {details.omittedSourceCount > 0 ? (
              <li>{details.omittedSourceCount} more sources are not shown.</li>
            ) : null}
          </ul>
        </>
      ) : null}
      {details.warnings.length > 0 ? (
        <>
          <p>
            <strong>Precision notes:</strong>
          </p>
          <ul>
            {details.warnings.map((warning) => (
              <li key={warning.code}>{warning.message}</li>
            ))}
            {details.omittedWarningCount > 0 ? (
              <li>{details.omittedWarningCount} more notes are not shown.</li>
            ) : null}
          </ul>
        </>
      ) : null}
    </div>
  );
}
