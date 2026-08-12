"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Keyboard, Sigma, X } from "lucide-react";
import {
  CONTEXT_SYMBOL_PRIORITY,
  SYMBOL_CATEGORIES,
  type MathSymbolDefinition,
  type SymbolInputContext,
} from "@/lib/content";
import {
  insertSymbolAtSelection,
  isInputTarget,
  type InputTarget,
} from "@/lib/ui/input-target";

const INPUT_CONTEXTS = new Set<SymbolInputContext>([
  "general",
  "numeric-cell",
  "vector",
  "matrix",
  "row-operation",
  "conceptual",
]);

function toInputContext(value: string | undefined): SymbolInputContext {
  return value && INPUT_CONTEXTS.has(value as SymbolInputContext)
    ? (value as SymbolInputContext)
    : "general";
}

export function SymbolPalette() {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<SymbolInputContext>("general");
  const activeTarget = useRef<InputTarget | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  const closePalette = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    const remember = (event: FocusEvent) => {
      if (isInputTarget(event.target as Element)) {
        activeTarget.current = event.target as InputTarget;
        setContext(toInputContext(activeTarget.current.dataset.mathContext));
      } else if (event.target instanceof HTMLInputElement) {
        activeTarget.current = null;
        setContext("general");
      }
    };
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePalette();
        return;
      }
      if (event.key === "Tab") {
        const focusable = Array.from(
          dialogRef.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ) ?? [],
        );
        const first = focusable.at(0);
        const last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [closePalette, open]);

  useEffect(() => {
    const openWithKeyboard = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", openWithKeyboard);
    return () => document.removeEventListener("keydown", openWithKeyboard);
  }, []);

  const orderedGroups = useMemo(
    () =>
      [...SYMBOL_CATEGORIES].sort((a, b) => {
        const priority = CONTEXT_SYMBOL_PRIORITY[context];
        const aIndex = priority.indexOf(a.id);
        const bIndex = priority.indexOf(b.id);
        return (
          (aIndex < 0 ? priority.length : aIndex) -
          (bIndex < 0 ? priority.length : bIndex)
        );
      }),
    [context],
  );

  const insert = (symbol: MathSymbolDefinition) => {
    const target = activeTarget.current;
    if (!target) return;
    // Keep focus inside the modal until React removes it, then return the
    // learner directly to the edited field and its updated cursor position.
    insertSymbolAtSelection(target, symbol, { focusTarget: false });
    setOpen(false);
    requestAnimationFrame(() => target.focus());
  };

  return (
    <>
      <button
        ref={triggerRef}
        className="symbol-trigger"
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <Sigma aria-hidden="true" size={18} /> Symbols
      </button>
      {open
        ? createPortal(
            <div
              className="dialog-backdrop"
              role="presentation"
              onKeyDown={(event) => event.key === "Escape" && closePalette()}
              onMouseDown={(event) =>
                event.target === event.currentTarget && closePalette()
              }
            >
              <section
                ref={dialogRef}
                className="symbol-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="symbol-title"
              >
                <header className="dialog-header">
                  <div>
                    <span className="eyebrow">
                      <Keyboard size={14} aria-hidden="true" /> Math keyboard
                    </span>
                    <h2 id="symbol-title">Insert a symbol</h2>
                    <p>
                      Focused for {context.replace("-", " ")} input. Buttons
                      insert at your cursor.
                    </p>
                  </div>
                  <button
                    ref={closeRef}
                    type="button"
                    className="icon-button"
                    aria-label="Close symbol palette"
                    onClick={closePalette}
                  >
                    <X aria-hidden="true" />
                  </button>
                </header>
                <div className="symbol-groups">
                  {orderedGroups.map((group) => (
                    <section key={group.id}>
                      <h3>{group.label}</h3>
                      <div className="symbol-grid">
                        {group.symbols.map((symbol) => (
                          <button
                            key={symbol.id}
                            type="button"
                            onClick={() => insert(symbol)}
                            aria-label={`Insert ${symbol.ariaLabel}`}
                          >
                            {symbol.label}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
                <a className="dialog-guide-link" href="/guide/math-input">
                  <BookOpen size={16} aria-hidden="true" /> How to type math
                </a>
              </section>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
