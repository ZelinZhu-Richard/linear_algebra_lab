import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { SymbolPalette } from "@/components/math-input/SymbolPalette";

function Harness() {
  const [value, setValue] = useState("12");
  return (
    <>
      <label>
        Matrix value
        <input
          data-math-context="numeric-cell"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      <label>
        Seed
        <input type="number" defaultValue={347} />
      </label>
      <SymbolPalette />
    </>
  );
}

describe("SymbolPalette", () => {
  it("opens from the keyboard, prioritizes context, and inserts at a selection", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByLabelText("Matrix value");
    input.focus();
    (input as HTMLInputElement).setSelectionRange(0, 1);

    await user.keyboard("{Control>}k{/Control}");
    expect(
      screen.getByRole("dialog", { name: "Insert a symbol" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 })[0]).toHaveTextContent(
      "Numbers & operations",
    );

    await user.click(
      screen.getByRole("button", { name: "Insert square root template" }),
    );
    expect(input).toHaveValue("sqrt(1)2");
    expect(
      screen.queryByRole("dialog", { name: "Insert a symbol" }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(input).toHaveFocus());
  });

  it("traps focus and restores it to the trigger when closed", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Symbols" });
    await user.click(trigger);
    const close = screen.getByRole("button", { name: "Close symbol palette" });
    expect(close).toHaveFocus();

    await user.tab({ shift: true });
    expect(
      screen.getByRole("link", { name: "How to type math" }),
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("does not crash or reuse a stale target after a number input is focused", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const matrixInput = screen.getByLabelText("Matrix value");
    await user.click(matrixInput);
    await user.click(screen.getByLabelText("Seed"));
    await user.click(screen.getByRole("button", { name: "Symbols" }));
    await user.click(screen.getByRole("button", { name: "Insert pi" }));
    expect(matrixInput).toHaveValue("12");
    expect(
      screen.getByRole("dialog", { name: "Insert a symbol" }),
    ).toBeInTheDocument();
  });
});
