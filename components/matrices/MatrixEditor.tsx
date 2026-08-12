"use client";

import { useId, useState } from "react";
import { parseMatrixPaste } from "@/lib/ui/math-input";

interface MatrixEditorProps {
  values: string[][];
  onChange: (values: string[][]) => void;
  label: string;
  augmentedColumn?: number;
  maxLength?: number;
  disabled?: boolean;
  invalid?: boolean;
  cellAriaLabel?: (rowIndex: number, columnIndex: number) => string;
}

export function MatrixEditor({
  values,
  onChange,
  label,
  augmentedColumn,
  maxLength = 96,
  disabled = false,
  invalid = false,
  cellAriaLabel,
}: MatrixEditorProps) {
  const pasteStatusId = useId();
  const [pasteMessage, setPasteMessage] = useState(
    "Paste rows separated by new lines or semicolons.",
  );

  const update = (rowIndex: number, columnIndex: number, value: string) => {
    onChange(
      values.map((row, currentRow) =>
        row.map((entry, currentColumn) =>
          currentRow === rowIndex && currentColumn === columnIndex
            ? value
            : entry,
        ),
      ),
    );
  };

  const paste = (
    rowIndex: number,
    columnIndex: number,
    clipboardText: string,
  ): boolean => {
    const parsed = parseMatrixPaste(clipboardText);
    if (!parsed) {
      setPasteMessage(
        "Paste not applied. Separate rows with a new line or semicolon and entries with commas or spaces.",
      );
      return clipboardText.trim().length > 0;
    }
    if (
      parsed.entries.some((row) =>
        row.some((entry) => entry.length > maxLength),
      )
    ) {
      setPasteMessage(
        `Paste not applied. Each entry must use at most ${maxLength} characters.`,
      );
      return true;
    }

    const nextValues = values.map((row) => [...row]);
    let inserted = 0;
    let skipped = 0;
    parsed.entries.forEach((sourceRow, sourceRowIndex) => {
      sourceRow.forEach((entry, sourceColumnIndex) => {
        const targetRow = rowIndex + sourceRowIndex;
        const targetColumn = columnIndex + sourceColumnIndex;
        if (nextValues[targetRow]?.[targetColumn] === undefined) {
          skipped += 1;
          return;
        }
        nextValues[targetRow][targetColumn] = entry;
        inserted += 1;
      });
    });

    if (inserted > 0) onChange(nextValues);
    setPasteMessage(
      skipped > 0
        ? `Pasted ${inserted} ${inserted === 1 ? "entry" : "entries"}. ${skipped} outside the matrix bounds ${skipped === 1 ? "was" : "were"} ignored.`
        : `Pasted ${inserted} ${inserted === 1 ? "entry" : "entries"}.`,
    );
    return true;
  };

  return (
    <div className="matrix-editor" role="group" aria-label={label}>
      {values.map((row, rowIndex) => (
        <div className="matrix-row" key={rowIndex}>
          {row.map((value, columnIndex) => (
            <input
              key={columnIndex}
              className="matrix-cell"
              data-math-context="matrix"
              value={value}
              maxLength={maxLength}
              aria-label={
                cellAriaLabel?.(rowIndex, columnIndex) ??
                `${label}, row ${rowIndex + 1}, column ${columnIndex + 1}`
              }
              aria-describedby={pasteStatusId}
              aria-invalid={invalid || undefined}
              disabled={disabled}
              style={
                columnIndex === augmentedColumn
                  ? { borderLeftWidth: 3, borderLeftColor: "var(--ink)" }
                  : undefined
              }
              onChange={(event) =>
                update(rowIndex, columnIndex, event.target.value)
              }
              onPaste={(event) => {
                const handled = paste(
                  rowIndex,
                  columnIndex,
                  event.clipboardData.getData("text/plain"),
                );
                if (handled) event.preventDefault();
              }}
              onKeyDown={(event) => {
                if (
                  event.key !== "Enter" &&
                  event.key !== "ArrowDown" &&
                  event.key !== "ArrowUp"
                )
                  return;
                event.preventDefault();
                const form = event.currentTarget.closest(".matrix-editor");
                const cells = Array.from(
                  form?.querySelectorAll<HTMLInputElement>("input") ?? [],
                );
                const current = cells.indexOf(event.currentTarget);
                const offset =
                  event.key === "ArrowUp" ? -row.length : row.length;
                cells[current + offset]?.focus();
              }}
            />
          ))}
        </div>
      ))}
      <span id={pasteStatusId} className="sr-only" aria-live="polite">
        {pasteMessage}
      </span>
    </div>
  );
}
