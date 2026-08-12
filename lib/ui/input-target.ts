import type { MathSymbolDefinition } from "@/lib/content";

export type MathFieldTarget = HTMLElement & {
  insert?: (
    value: string,
    options?: { selectionMode?: "placeholder" | "item" | "after" },
  ) => void;
};

export type InputTarget =
  HTMLInputElement | HTMLTextAreaElement | MathFieldTarget;

export interface PreparedInsertion {
  text: string;
  cursorOffset: number;
}

const PLACEHOLDER = "□";

/** Convert authored plain-text templates into editable text and a cursor stop. */
export function preparePlainInsertion(
  template: string,
  selectedText = "",
): PreparedInsertion {
  const firstPlaceholder = template.indexOf(PLACEHOLDER);
  if (firstPlaceholder < 0) {
    return { text: template, cursorOffset: template.length };
  }

  let replacedFirst = false;
  let text = "";
  let cursorOffset = firstPlaceholder;
  for (const character of template) {
    if (character !== PLACEHOLDER) {
      text += character;
      continue;
    }
    if (!replacedFirst) {
      text += selectedText;
      cursorOffset = text.length;
      replacedFirst = true;
    }
  }
  return { text, cursorOffset };
}

export function isInputTarget(element: Element | null): element is InputTarget {
  return (
    (element instanceof HTMLInputElement &&
      ["text", "search", "tel", "url"].includes(element.type)) ||
    element instanceof HTMLTextAreaElement ||
    element?.tagName.toLowerCase() === "math-field"
  );
}

export function insertSymbolAtSelection(
  target: InputTarget,
  symbol: MathSymbolDefinition,
  options: { focusTarget?: boolean } = {},
): void {
  const focusTarget = options.focusTarget ?? true;
  if (
    target.tagName.toLowerCase() === "math-field" &&
    typeof (target as MathFieldTarget).insert === "function"
  ) {
    (target as MathFieldTarget).insert?.(symbol.latex, {
      selectionMode: "placeholder",
    });
    if (focusTarget) target.focus();
    return;
  }

  if (
    !(target instanceof HTMLInputElement) &&
    !(target instanceof HTMLTextAreaElement)
  ) {
    return;
  }

  const start = target.selectionStart ?? target.value.length;
  const end = target.selectionEnd ?? start;
  const selectedText = target.value.slice(start, end);
  const insertion = preparePlainInsertion(symbol.plainText, selectedText);
  target.setRangeText(insertion.text, start, end, "end");
  const cursor = start + insertion.cursorOffset;
  target.setSelectionRange(cursor, cursor);
  target.dispatchEvent(new InputEvent("input", { bubbles: true }));
  if (focusTarget) target.focus();
}
