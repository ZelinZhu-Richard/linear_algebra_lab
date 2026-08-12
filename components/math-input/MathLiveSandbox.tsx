"use client";

import { createElement, useEffect, useId, useState } from "react";

type MathFieldLike = HTMLElement & {
  value: string;
  getValue: (format?: string) => string;
  virtualKeyboardMode?: string;
};

function applyAccessibleMathFieldSemantics(element: MathFieldLike) {
  // MathLive makes both the host and its delegated keyboard sink editable.
  // Keeping only the sink editable and tabbable avoids a nested-interactive
  // accessibility tree while preserving the editor's native keyboard target.
  element.removeAttribute("contenteditable");
  element.removeAttribute("tabindex");
  element.setAttribute("role", "group");
  element.setAttribute(
    "aria-label",
    "Interactive mathematical expression sandbox",
  );
  element.shadowRoot
    ?.querySelector<HTMLElement>(".ML__keyboard-sink")
    ?.setAttribute("aria-label", "Mathematical expression editor");
}

export function MathLiveSandbox({
  onChange,
}: {
  onChange: (latex: string, plain: string) => void;
}) {
  const fieldId = useId();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void import("mathlive").then(({ MathfieldElement }) => {
      MathfieldElement.fontsDirectory = "/mathlive/fonts";
      MathfieldElement.soundsDirectory = null;
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const element = document.getElementById(fieldId) as MathFieldLike | null;
    if (!element || !ready) return;
    element.value = String.raw`\frac{1}{2}\begin{bmatrix}2\\4\end{bmatrix}`;
    applyAccessibleMathFieldSemantics(element);
    element.dataset.mathContext = "conceptual";
    const emit = () =>
      onChange(element.getValue("latex"), element.getValue("ascii-math"));
    element.addEventListener("input", emit);
    emit();
    return () => element.removeEventListener("input", emit);
  }, [fieldId, onChange, ready]);

  return ready ? (
    createElement("math-field", {
      id: fieldId,
      className: "mathlive-field",
      role: "group",
      "aria-label": "Interactive mathematical expression sandbox",
      contentEditable: false,
      tabIndex: -1,
    })
  ) : (
    <div className="scene-loading" aria-live="polite">
      Preparing the math field…
    </div>
  );
}
