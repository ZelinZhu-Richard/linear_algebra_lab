import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MathInputGuide } from "@/components/math-input/MathInputGuide";

vi.mock("@/components/math-input/MathLiveSandbox", () => ({
  MathLiveSandbox: ({
    onChange,
  }: {
    onChange: (latex: string, plain: string) => void;
  }) => (
    <button
      type="button"
      onClick={() => onChange(String.raw`\frac{1}{2}`, "1/2")}
    >
      Load structured sample
    </button>
  ),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MathInputGuide", () => {
  it("distinguishes exact, approximate, and invalid expressions", async () => {
    const user = userEvent.setup();
    render(<MathInputGuide />);
    const input = screen.getByRole("textbox", { name: "Expression" });
    const status = screen.getByRole("status");

    expect(input).toHaveAttribute("maxlength", "96");
    expect(status).toHaveTextContent(/^Approximate · 1\.7475469$/);
    expect(status).toHaveClass("input-status--approx");

    await user.clear(input);
    await user.type(input, "1/3 + 2/3");
    expect(status).toHaveTextContent(/^Exact · 1$/);
    expect(status).not.toHaveClass("input-status--approx");

    await user.clear(input);
    await user.type(input, "sqrt(2)");
    expect(status).toHaveTextContent(/^Approximate · 1\.4142136$/);

    await user.clear(input);
    await user.type(input, "1/0");
    expect(status).toHaveTextContent(
      "Division by zero is undefined. Change the denominator.",
    );
    expect(status).toHaveClass("input-status--error");
  });

  it("rejects JavaScript-like input without executing browser capabilities", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    render(<MathInputGuide />);
    const input = screen.getByRole("textbox", { name: "Expression" });

    await user.clear(input);
    await user.type(input, "fetch(1)");
    expect(screen.getByRole("status")).toHaveTextContent(
      "“fetch” is not supported. Use sqrt, sin, cos, tan, pi, or e.",
    );
    expect(fetchSpy).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "alert(1)");
    expect(screen.getByRole("status")).toHaveTextContent(
      "“alert” is not supported. Use sqrt, sin, cos, tan, pi, or e.",
    );
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it("copies both plain text and LaTeX emitted by the structured editor", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<MathInputGuide />);

    await user.click(
      screen.getByRole("button", { name: "Load structured sample" }),
    );
    await user.click(screen.getByRole("button", { name: "Copy plain text" }));
    await waitFor(() => expect(writeText).toHaveBeenNthCalledWith(1, "1/2"));

    await user.click(screen.getByRole("button", { name: "Copy LaTeX" }));
    await waitFor(() =>
      expect(writeText).toHaveBeenNthCalledWith(2, String.raw`\frac{1}{2}`),
    );
  });
});
