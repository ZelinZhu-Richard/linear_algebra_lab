import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { MatrixEditor } from "@/components/matrices/MatrixEditor";
import { parseMatrixPaste } from "@/lib/ui/math-input";

function MatrixHarness({
  initial,
  maxLength,
}: {
  initial: string[][];
  maxLength?: number;
}) {
  const [values, setValues] = useState(initial);
  return (
    <>
      <MatrixEditor
        values={values}
        onChange={setValues}
        label="Test matrix"
        augmentedColumn={2}
        maxLength={maxLength}
      />
      <output data-testid="matrix-value">{JSON.stringify(values)}</output>
    </>
  );
}

function paste(target: HTMLElement, text: string): void {
  fireEvent.paste(target, {
    clipboardData: { getData: () => text },
  });
}

describe("parseMatrixPaste", () => {
  it("parses comma, whitespace, line, semicolon, and augmented separators", () => {
    expect(parseMatrixPaste("1, 2; 3, 4")).toEqual({
      entries: [
        ["1", "2"],
        ["3", "4"],
      ],
      augmentedColumn: null,
    });
    expect(parseMatrixPaste("1 2 | 5\r\n3 -1 | 4")).toEqual({
      entries: [
        ["1", "2", "5"],
        ["3", "-1", "4"],
      ],
      augmentedColumn: 2,
    });
  });

  it("rejects empty rows and inconsistent augmented dividers", () => {
    expect(parseMatrixPaste("  ")).toBeNull();
    expect(parseMatrixPaste("1 2;;3 4")).toBeNull();
    expect(parseMatrixPaste("1 | 2\n3 4 | 5")).toBeNull();
    expect(parseMatrixPaste("1 | | 2")).toBeNull();
  });

  it("accepts the maximum supported 6 by 7 augmented shape", () => {
    const input = Array.from({ length: 6 }, () => "1, 2, 3, 4, 5, 6 | 7").join(
      "\n",
    );

    expect(parseMatrixPaste(input)).toEqual({
      entries: Array.from({ length: 6 }, () => [
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
      ]),
      augmentedColumn: 6,
    });

    const maximumLengthEntry = "1".repeat(96);
    const maximumLengthInput = Array.from(
      { length: 6 },
      () =>
        Array.from({ length: 6 }, () => maximumLengthEntry).join(", ") +
        ` | ${maximumLengthEntry}`,
    ).join("\r\n");
    expect(parseMatrixPaste(maximumLengthInput)?.entries).toHaveLength(6);
  });

  it("rejects oversized text, row counts, and cell counts", () => {
    expect(parseMatrixPaste("1".repeat(8_193))).toBeNull();
    expect(
      parseMatrixPaste(Array.from({ length: 7 }, () => "1").join("\n")),
    ).toBeNull();
    expect(parseMatrixPaste("1 2 3 4 5 6 7 8")).toBeNull();
    expect(parseMatrixPaste("1 2 3 4 5 6 | 7 8")).toBeNull();
  });
});

describe("MatrixEditor paste", () => {
  it("fills from the focused cell and leaves values outside the bounds alone", () => {
    render(
      <MatrixHarness
        initial={[
          ["a", "b", "c"],
          ["d", "e", "f"],
        ]}
      />,
    );

    paste(
      screen.getByLabelText("Test matrix, row 1, column 2"),
      "1 2 3\n4 5 6",
    );

    expect(screen.getByTestId("matrix-value")).toHaveTextContent(
      JSON.stringify([
        ["a", "1", "2"],
        ["d", "4", "5"],
      ]),
    );
    expect(screen.getByText(/Pasted 4 entries.*2 outside/)).toBeInTheDocument();
  });

  it("strips an augmented divider and rejects overlong entries", () => {
    render(
      <MatrixHarness
        initial={[
          ["0", "0", "0"],
          ["0", "0", "0"],
        ]}
        maxLength={3}
      />,
    );
    const firstCell = screen.getByLabelText("Test matrix, row 1, column 1");

    paste(firstCell, "1 2 | 5\n3 -1 | 4");
    expect(screen.getByTestId("matrix-value")).toHaveTextContent(
      JSON.stringify([
        ["1", "2", "5"],
        ["3", "-1", "4"],
      ]),
    );

    paste(firstCell, "1234");
    expect(
      screen.getByText(/Paste not applied.*at most 3/),
    ).toBeInTheDocument();
    expect(screen.getByTestId("matrix-value")).toHaveTextContent(
      JSON.stringify([
        ["1", "2", "5"],
        ["3", "-1", "4"],
      ]),
    );
  });

  it("routes structurally oversized pastes through the accessible failure message", () => {
    render(
      <MatrixHarness
        initial={[
          ["a", "b", "c"],
          ["d", "e", "f"],
        ]}
      />,
    );
    const firstCell = screen.getByLabelText("Test matrix, row 1, column 1");

    paste(firstCell, "1 2 3 4 5 6 7 8");

    expect(screen.getByText(/Paste not applied/)).toBeInTheDocument();
    expect(screen.getByTestId("matrix-value")).toHaveTextContent(
      JSON.stringify([
        ["a", "b", "c"],
        ["d", "e", "f"],
      ]),
    );
  });
});
