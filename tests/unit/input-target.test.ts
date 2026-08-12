import { describe, expect, it, vi } from "vitest";

import type { MathSymbolDefinition } from "@/lib/content";
import {
  insertSymbolAtSelection,
  isInputTarget,
  preparePlainInsertion,
} from "@/lib/ui/input-target";

const sqrtSymbol: MathSymbolDefinition = {
  id: "sqrt",
  label: "√",
  ariaLabel: "square root template",
  plainText: "sqrt(□)",
  latex: "\\sqrt{\\placeholder{}}",
  contexts: ["numeric-cell"],
};

describe("input target adapter", () => {
  it("turns templates into text with a deterministic first cursor stop", () => {
    expect(preparePlainInsertion("sqrt(□)")).toEqual({
      text: "sqrt()",
      cursorOffset: 5,
    });
    expect(preparePlainInsertion("□/□", "3")).toEqual({
      text: "3/",
      cursorOffset: 1,
    });
    expect(preparePlainInsertion("pi")).toEqual({
      text: "pi",
      cursorOffset: 2,
    });
  });

  it("replaces a native selection, dispatches input, and keeps focus", () => {
    const input = document.createElement("input");
    input.value = "12";
    document.body.append(input);
    input.focus();
    input.setSelectionRange(0, 1);
    const onInput = vi.fn();
    input.addEventListener("input", onInput);

    insertSymbolAtSelection(input, sqrtSymbol);

    expect(input.value).toBe("sqrt(1)2");
    expect(input.selectionStart).toBe(6);
    expect(document.activeElement).toBe(input);
    expect(onInput).toHaveBeenCalledOnce();
    input.remove();
  });

  it("uses LaTeX insertion and placeholder selection for MathLive", () => {
    const insert = vi.fn();
    const field = document.createElement("math-field") as HTMLElement & {
      insert: typeof insert;
    };
    field.insert = insert;

    insertSymbolAtSelection(field, sqrtSymbol);

    expect(insert).toHaveBeenCalledWith("\\sqrt{\\placeholder{}}", {
      selectionMode: "placeholder",
    });
  });

  it("can update a target without moving focus behind an open modal", () => {
    const input = document.createElement("input");
    const modalButton = document.createElement("button");
    document.body.append(input, modalButton);
    input.value = "12";
    input.setSelectionRange(1, 1);
    modalButton.focus();

    insertSymbolAtSelection(input, sqrtSymbol, { focusTarget: false });

    expect(input.value).toBe("1sqrt()2");
    expect(document.activeElement).toBe(modalButton);
    input.remove();
    modalButton.remove();
  });

  it("does not treat number inputs as cursor-aware symbol targets", () => {
    const seed = document.createElement("input");
    seed.type = "number";
    const text = document.createElement("input");
    expect(isInputTarget(seed)).toBe(false);
    expect(isInputTarget(text)).toBe(true);
  });
});
