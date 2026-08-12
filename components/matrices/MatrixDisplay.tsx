import { useId } from "react";
import type { Numeric, PivotPosition } from "@/lib/math";
import { numericToString } from "@/lib/math";

interface MatrixDisplayProps {
  matrix: readonly (readonly (Numeric | string)[])[];
  label: string;
  pivots?: readonly PivotPosition[];
  augmentedColumn?: number;
  activeRow?: number;
  activeColumn?: number;
  contradictionRows?: readonly number[];
}

export function MatrixDisplay({
  matrix,
  label,
  pivots = [],
  augmentedColumn,
  activeRow,
  activeColumn,
  contradictionRows = [],
}: MatrixDisplayProps) {
  const descriptionId = useId();
  const pivotSet = new Set(
    pivots.map((pivot) => `${pivot.row}:${pivot.column}`),
  );
  const readableRows = matrix.map(
    (row, rowIndex) =>
      `row ${rowIndex + 1}: ${row
        .map((value) =>
          typeof value === "string" ? value : numericToString(value),
        )
        .join(", ")}`,
  );
  const annotations = [
    pivots.length > 0
      ? `Pivots at ${pivots
          .map((pivot) => `row ${pivot.row + 1}, column ${pivot.column + 1}`)
          .join("; ")}.`
      : "",
    augmentedColumn !== undefined
      ? `Augmented divider before column ${augmentedColumn + 1}.`
      : "",
    contradictionRows.length > 0
      ? `Contradiction ${contradictionRows.length === 1 ? "row" : "rows"}: ${contradictionRows
          .map((row) => row + 1)
          .join(", ")}.`
      : "",
    activeRow !== undefined ? `Active row ${activeRow + 1}.` : "",
    activeColumn !== undefined ? `Active column ${activeColumn + 1}.` : "",
  ].filter(Boolean);
  const description =
    `${matrix.length} by ${matrix[0]?.length ?? 0} matrix. ${readableRows.join("; ")}. ${annotations.join(" ")}`.trim();
  return (
    <>
      <span id={descriptionId} className="sr-only">
        {description}
      </span>
      <div
        className="display-matrix"
        role="img"
        aria-label={label}
        aria-describedby={descriptionId}
      >
        {matrix.map((row, rowIndex) => (
          <div
            className={`display-matrix-row ${contradictionRows.includes(rowIndex) ? "contradiction-row" : ""}`}
            key={rowIndex}
          >
            {row.map((value, columnIndex) => (
              <span
                key={columnIndex}
                className={[
                  pivotSet.has(`${rowIndex}:${columnIndex}`)
                    ? "pivot-cell"
                    : "",
                  activeRow === rowIndex ? "active-row-cell" : "",
                  activeColumn === columnIndex ? "active-column-cell" : "",
                  augmentedColumn === columnIndex ? "augmented-cell" : "",
                ].join(" ")}
              >
                {typeof value === "string" ? value : numericToString(value)}
              </span>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
