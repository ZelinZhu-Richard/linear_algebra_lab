import { parseScalar, type ScalarParseResult } from "@/lib/parsing";
import type { MathMatrix, MathVector, Numeric } from "@/lib/math";

const MAX_MATRIX_PASTE_LENGTH = 8_192;
const MAX_MATRIX_PASTE_ROWS = 6;
const MAX_MATRIX_PASTE_CELLS_PER_ROW = 7;

export interface ParsedMatrixInput {
  matrix: MathMatrix | null;
  entries: ScalarParseResult[][];
  mode: "exact" | "approximate" | "invalid";
  message: string;
}

export interface ParsedMatrixPaste {
  entries: string[][];
  /** Zero-based column immediately to the right of a pasted `|` divider. */
  augmentedColumn: number | null;
}

export interface ParsedVectorInput {
  vector: MathVector | null;
  entries: ScalarParseResult[];
  mode: "exact" | "approximate" | "invalid";
  message: string;
}

/**
 * Parse the compact, plain-text matrix formats documented in the input guide.
 * This deliberately does not evaluate entries; each destination cell remains
 * responsible for parsing its own scalar value.
 */
export function parseMatrixPaste(input: string): ParsedMatrixPaste | null {
  if (input.length > MAX_MATRIX_PASTE_LENGTH) return null;

  const normalized = input.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return null;

  const rawRows = normalized.split(/[;\n]/);
  if (rawRows.length > MAX_MATRIX_PASTE_ROWS) return null;

  const rows = rawRows.map((row) => row.trim());
  if (rows.some((row) => row.length === 0)) return null;

  let augmentedColumn: number | null = null;
  const entries: string[][] = [];

  for (const row of rows) {
    const sections = row.split("|");
    if (sections.length > 2) return null;

    const splitCells = (section: string): string[] =>
      section
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean);
    const left = splitCells(sections[0]);
    const right = sections.length === 2 ? splitCells(sections[1]) : [];

    if (left.length === 0 || (sections.length === 2 && right.length === 0)) {
      return null;
    }
    if (left.length + right.length > MAX_MATRIX_PASTE_CELLS_PER_ROW) {
      return null;
    }

    if (sections.length === 2) {
      if (augmentedColumn !== null && augmentedColumn !== left.length) {
        return null;
      }
      augmentedColumn = left.length;
    }
    entries.push([...left, ...right]);
  }

  return { entries, augmentedColumn };
}

export function parseMatrixInput(values: string[][]): ParsedMatrixInput {
  const entries = values.map((row) => row.map(parseScalar));
  const invalid = entries.flat().find((result) => result.kind === "invalid");
  if (invalid?.kind === "invalid")
    return {
      matrix: null,
      entries,
      mode: "invalid",
      message: invalid.message,
    };
  const approximate = entries
    .flat()
    .some((result) => result.kind === "approximate");
  return {
    matrix: entries.map((row) =>
      row.map((result) => (result.kind === "invalid" ? 0 : result.value)),
    ) as MathMatrix,
    entries,
    mode: approximate ? "approximate" : "exact",
    message: approximate
      ? "Approximate values use the documented scale-aware tolerance."
      : "Exact rational arithmetic",
  };
}

export function parseVectorInput(values: string[]): ParsedVectorInput {
  const results = values.map(parseScalar);
  const invalid = results.find((result) => result.kind === "invalid");
  if (invalid?.kind === "invalid")
    return {
      vector: null,
      entries: results,
      mode: "invalid",
      message: invalid.message,
    };
  return {
    vector: results.map((result) =>
      result.kind === "invalid" ? 0 : result.value,
    ) as Numeric[],
    entries: results,
    mode: results.some((result) => result.kind === "approximate")
      ? "approximate"
      : "exact",
    message: results.some((result) => result.kind === "approximate")
      ? "Approximate vector"
      : "Exact vector",
  };
}

export function resizeMatrix(
  values: string[][],
  rows: number,
  columns: number,
): string[][] {
  return Array.from({ length: rows }, (_, row) =>
    Array.from(
      { length: columns },
      (_, column) => values[row]?.[column] ?? (row === column ? "1" : "0"),
    ),
  );
}
