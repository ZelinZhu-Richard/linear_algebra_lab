"use client";

import { useState } from "react";
import { CheckCircle2, CircleHelp, RefreshCcw } from "lucide-react";
import { useLabStore, type ModuleSlug } from "@/lib/state/lab-store";

interface QuickCheckProps {
  module: ModuleSlug;
  concept: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function QuickCheck({
  module,
  concept,
  question,
  options,
  correctIndex,
  explanation,
}: QuickCheckProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const recordAttempt = useLabStore((state) => state.recordAttempt);
  const correct = selected === correctIndex;
  return (
    <>
      <span className="card-kicker">
        <CircleHelp size={16} aria-hidden="true" /> Quick check
      </span>
      <h3>{question}</h3>
      <div className="quick-check-options">
        {options.map((option, index) => (
          <button
            key={option}
            type="button"
            disabled={selected !== null}
            onClick={() => {
              setSelected(index);
              recordAttempt(module, concept, index === correctIndex);
            }}
            aria-pressed={selected === index}
          >
            {option}
          </button>
        ))}
      </div>
      {selected !== null ? (
        <div
          className={`feedback ${correct ? "" : "feedback--wrong"}`}
          role="status"
        >
          <strong>{correct ? "Exactly." : "Not quite yet."}</strong>{" "}
          {explanation}
        </div>
      ) : null}
      {selected !== null ? (
        <button
          className="secondary-button"
          type="button"
          onClick={() => setSelected(null)}
        >
          <RefreshCcw size={14} aria-hidden="true" /> Try again
        </button>
      ) : null}
      {correct ? (
        <span className="sr-only">
          <CheckCircle2 /> Check completed
        </span>
      ) : null}
    </>
  );
}
