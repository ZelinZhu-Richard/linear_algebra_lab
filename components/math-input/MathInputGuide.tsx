"use client";

import { useCallback, useMemo, useState } from "react";
import { Check, Clipboard, Code2 } from "lucide-react";
import { MathLiveSandbox } from "./MathLiveSandbox";
import { MathText } from "@/components/math/MathText";
import { MATH_INPUT_HELP } from "@/lib/content";
import { parseScalar } from "@/lib/parsing";

function matchingParenthesis(source: string, opening: number): number {
  let depth = 0;
  for (let index = opening; index < source.length; index += 1) {
    if (source[index] === "(") depth += 1;
    if (source[index] === ")") depth -= 1;
    if (depth === 0) return index;
  }
  return -1;
}

function toLatex(source: string): string {
  let output = "";
  let index = 0;
  while (index < source.length) {
    const character = source[index];
    if (/[A-Za-z]/u.test(character)) {
      const start = index;
      while (/[A-Za-z]/u.test(source[index] ?? "")) index += 1;
      const identifier = source.slice(start, index);
      if (
        ["sqrt", "sin", "cos", "tan"].includes(identifier) &&
        source[index] === "("
      ) {
        const closing = matchingParenthesis(source, index);
        if (closing > index) {
          const inner = toLatex(source.slice(index + 1, closing));
          output +=
            identifier === "sqrt"
              ? `\\sqrt{${inner}}`
              : `\\${identifier}\\left(${inner}\\right)`;
          index = closing + 1;
          continue;
        }
      }
      output += identifier === "pi" ? "\\pi" : identifier;
      continue;
    }
    output += character === "*" ? "\\cdot " : character;
    index += 1;
  }
  return output;
}

export function MathInputGuide() {
  const [plain, setPlain] = useState("sqrt(2) + 1/3");
  const [liveLatex, setLiveLatex] = useState("");
  const [livePlain, setLivePlain] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState("");
  const parsed = useMemo(() => parseScalar(plain), [plain]);
  const handleLiveChange = useCallback((latex: string, ascii: string) => {
    setLiveLatex(latex);
    setLivePlain(ascii);
  }, []);
  const copy = async (label: string, value: string) => {
    if (!value) return;
    try {
      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setCopyMessage(
        label === "plain" ? "Plain text copied." : "LaTeX copied.",
      );
      window.setTimeout(() => {
        setCopied(null);
        setCopyMessage("");
      }, 1_500);
    } catch {
      setCopyMessage(
        "Copy is unavailable in this browser. Select the expression and copy it manually.",
      );
    }
  };
  return (
    <>
      <section className="guide-sandbox" aria-labelledby="plain-sandbox-title">
        <article className="guide-card">
          <span className="eyebrow">
            <Code2 size={14} aria-hidden="true" /> Safe plain syntax
          </span>
          <h2 id="plain-sandbox-title">Type what you mean</h2>
          <label className="control-field">
            Expression
            <input
              className="guide-input"
              data-math-context="numeric-cell"
              value={plain}
              maxLength={96}
              onChange={(event) => setPlain(event.target.value)}
              spellCheck={false}
            />
          </label>
          <div
            className={`input-status ${parsed.kind === "invalid" ? "input-status--error" : parsed.kind === "approximate" ? "input-status--approx" : ""}`}
            role="status"
          >
            {parsed.kind === "exact"
              ? `Exact · ${parsed.value.toString()}`
              : parsed.kind === "approximate"
                ? `Approximate · ${parsed.value.toPrecision(8)}`
                : parsed.message}
          </div>
          {parsed.kind === "approximate" ? (
            <div className="approximation-details">
              <p>
                <strong>Approximation source:</strong>{" "}
                {parsed.provenance.map(({ label }) => label).join(" → ")}
              </p>
              <ul>
                {parsed.warnings.map((warning) => (
                  <li key={warning.code}>{warning.message}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="guide-preview">
            <MathText
              block
              expression={
                parsed.kind === "invalid"
                  ? String.raw`\text{Fix the expression to preview it.}`
                  : toLatex(parsed.normalizedInput)
              }
            />
          </div>
        </article>
        <article className="guide-card">
          <span className="eyebrow">Structured templates</span>
          <h2>Edit a rendered expression</h2>
          <MathLiveSandbox onChange={handleLiveChange} />
          <div className="hero-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={!livePlain}
              onClick={() => void copy("plain", livePlain)}
            >
              {copied === "plain" ? (
                <Check size={15} aria-hidden="true" />
              ) : (
                <Clipboard size={15} aria-hidden="true" />
              )}{" "}
              {copied === "plain" ? "Plain text copied" : "Copy plain text"}
            </button>
            <button
              className="secondary-button"
              type="button"
              disabled={!liveLatex}
              onClick={() => void copy("latex", liveLatex)}
            >
              {copied === "latex" ? (
                <Check size={15} aria-hidden="true" />
              ) : (
                <Clipboard size={15} aria-hidden="true" />
              )}{" "}
              {copied === "latex" ? "LaTeX copied" : "Copy LaTeX"}
            </button>
          </div>
          {copyMessage ? (
            <p className="input-status" role="status">
              {copyMessage}
            </p>
          ) : null}
          <p className="input-status">
            Use Tab or arrow keys to move between template slots.
          </p>
        </article>
      </section>
      <section className="section-block">
        <div className="section-heading">
          <span className="eyebrow">Supported syntax</span>
          <h2>Exact when possible. Explicit when approximate.</h2>
        </div>
        <div className="guide-sandbox">
          <article className="guide-card">
            <h2>Numbers and functions</h2>
            <table className="syntax-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Meaning</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["3", "integer", "Exact"],
                  ["-7/3", "fraction", "Exact"],
                  ["0.25", "terminating decimal = 1/4", "Exact"],
                  ["sqrt(2)", "square root", "Approximate"],
                  ["sin(pi/6)", "trigonometric expression", "Approximate"],
                  ["2^3", "power", "Exact"],
                ].map(([input, meaning, status]) => (
                  <tr key={input}>
                    <td>
                      <code>{input}</code>
                    </td>
                    <td>{meaning}</td>
                    <td>{status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
          <article className="guide-card">
            <h2>Matrices and vectors</h2>
            <ul>
              <li>
                Vector paste: <code>1, -2, 3/4</code>
              </li>
              <li>
                Matrix rows: <code>1, 2; 3, 4</code>
              </li>
              <li>
                Augmented rows: <code>1, 2 | 3; 4, 5 | 6</code>
              </li>
              <li>Use Tab and Shift+Tab to move between cells.</li>
              <li>
                Resize with the row/column controls, never by pasting more than
                6×6.
              </li>
            </ul>
          </article>
        </div>
      </section>
      <section className="section-block">
        <div className="section-heading">
          <span className="eyebrow">Reference and recovery</span>
          <h2>Templates, shortcuts, paste formats, and helpful failures.</h2>
        </div>
        <div className="convention-grid">
          {MATH_INPUT_HELP.map((section) => (
            <article className="convention-card" key={section.id}>
              <h3>{section.title}</h3>
              <p>{section.summary}</p>
              <ul>
                {section.examples.map((example) => (
                  <li key={example.input}>
                    <code>{example.input}</code> — {example.meaning}
                  </li>
                ))}
              </ul>
              {section.tips?.map((tip) => (
                <p key={tip}>
                  <strong>Tip:</strong> {tip}
                </p>
              ))}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
