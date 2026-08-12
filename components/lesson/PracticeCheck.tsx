"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  CircleHelp,
  Lightbulb,
  RefreshCcw,
  Shuffle,
} from "lucide-react";
import type {
  LearningModuleId,
  QuickCheckAnswer,
  QuickCheckBank,
  QuickCheckSpecification,
} from "@/lib/content";
import {
  emptyPracticeResponse,
  gradeQuickCheck,
  selectSeededQuestion,
  type PracticeGradeResult,
  type PracticeResponse,
} from "@/lib/practice";
import { useLabStore, type ModuleSlug } from "@/lib/state/lab-store";

const MODULE_PROGRESS_SLUG: Readonly<Record<LearningModuleId, ModuleSlug>> = {
  vectors: "vectors",
  transformations: "transformations",
  elimination: "elimination",
  "rank-and-pivots": "rank",
  "span-basis-independence": "span",
};

const NO_QUESTIONS: readonly QuickCheckSpecification[] = [];

interface SharedPracticeCheckProps {
  /** Stable per-student or per-session seed. */
  seed?: string | number;
  title?: string;
  className?: string;
}

export type PracticeCheckProps = SharedPracticeCheckProps &
  (
    | {
        bank: QuickCheckBank;
        questions?: never;
        selectionSalt?: never;
      }
    | {
        bank?: never;
        questions: readonly QuickCheckSpecification[];
        selectionSalt?: string;
      }
  );

interface AnswerFieldsProps {
  answer: QuickCheckAnswer;
  response: PracticeResponse;
  choiceName: string;
  onChange: (response: PracticeResponse) => void;
}

interface QuestionResponseState {
  readonly questionId: string;
  readonly response: PracticeResponse;
}

interface QuestionGradeState {
  readonly questionId: string;
  readonly grade: PracticeGradeResult;
}

function updateEntry(
  values: readonly string[],
  index: number,
  value: string,
): string[] {
  return values.map((entry, entryIndex) =>
    entryIndex === index ? value : entry,
  );
}

function AnswerFields({
  answer,
  response,
  choiceName,
  onChange,
}: AnswerFieldsProps) {
  if (answer.kind === "exact-scalar" && response.kind === answer.kind) {
    return (
      <label className="control-field">
        Exact answer
        <input
          autoComplete="off"
          data-math-context="numeric-cell"
          maxLength={96}
          spellCheck={false}
          value={response.value}
          onChange={(event) =>
            onChange({ kind: answer.kind, value: event.target.value })
          }
        />
      </label>
    );
  }

  if (
    (answer.kind === "exact-vector" || answer.kind === "exact-coefficients") &&
    response.kind === answer.kind
  ) {
    const noun =
      answer.kind === "exact-vector" ? "Vector component" : "Coefficient";
    return (
      <fieldset>
        <legend className="sr-only">{noun} entries</legend>
        <div className="control-row">
          {response.values.map((value, index) => (
            <label className="control-field" key={index}>
              {noun} {index + 1}
              <input
                autoComplete="off"
                data-math-context="vector"
                maxLength={96}
                spellCheck={false}
                value={value}
                onChange={(event) =>
                  onChange({
                    kind: answer.kind,
                    values: updateEntry(
                      response.values,
                      index,
                      event.target.value,
                    ),
                  })
                }
              />
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  if (answer.kind === "choice" && response.kind === answer.kind) {
    const multiple = answer.correctOptionIds.length > 1;
    return (
      <fieldset>
        <legend className="sr-only">Answer choices</legend>
        <div className="quick-check-options">
          {answer.options.map((option) => {
            const checked = response.optionIds.includes(option.id);
            return (
              <label key={option.id}>
                <input
                  type={multiple ? "checkbox" : "radio"}
                  name={choiceName}
                  value={option.id}
                  checked={checked}
                  onChange={(event) => {
                    const optionIds = multiple
                      ? event.target.checked
                        ? [...response.optionIds, option.id]
                        : response.optionIds.filter((id) => id !== option.id)
                      : [option.id];
                    onChange({ kind: answer.kind, optionIds });
                  }}
                />{" "}
                {option.label}
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }

  if (answer.kind === "row-operation" && response.kind === answer.kind) {
    return (
      <label className="control-field">
        Row operation
        <input
          autoComplete="off"
          data-math-context="row-operation"
          maxLength={96}
          placeholder="R2 <- R2 - 3R1"
          spellCheck={false}
          value={response.value}
          onChange={(event) =>
            onChange({ kind: answer.kind, value: event.target.value })
          }
        />
      </label>
    );
  }

  if (
    answer.kind === "parametric-vector-form" &&
    response.kind === answer.kind
  ) {
    return (
      <fieldset>
        <legend>Affine vector form</legend>
        <div className="control-row">
          {response.particular.map((value, index) => (
            <label className="control-field" key={`particular-${index}`}>
              Particular {index + 1}
              <input
                autoComplete="off"
                data-math-context="vector"
                maxLength={96}
                spellCheck={false}
                value={value}
                onChange={(event) =>
                  onChange({
                    kind: answer.kind,
                    particular: updateEntry(
                      response.particular,
                      index,
                      event.target.value,
                    ),
                    directions: response.directions,
                  })
                }
              />
            </label>
          ))}
        </div>
        {response.directions.map((direction, directionIndex) => (
          <div className="control-row" key={`direction-${directionIndex}`}>
            {direction.map((value, componentIndex) => (
              <label
                className="control-field"
                key={`direction-${directionIndex}-${componentIndex}`}
              >
                Direction {directionIndex + 1}, component {componentIndex + 1}
                <input
                  autoComplete="off"
                  data-math-context="vector"
                  maxLength={96}
                  spellCheck={false}
                  value={value}
                  onChange={(event) =>
                    onChange({
                      kind: answer.kind,
                      particular: response.particular,
                      directions: response.directions.map(
                        (currentDirection, currentIndex) =>
                          currentIndex === directionIndex
                            ? updateEntry(
                                currentDirection,
                                componentIndex,
                                event.target.value,
                              )
                            : currentDirection,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </div>
        ))}
      </fieldset>
    );
  }

  return null;
}

export function PracticeCheck(props: PracticeCheckProps) {
  const bank: QuickCheckBank | undefined = props.bank;
  const questions = useMemo(
    () => bank?.questions ?? props.questions ?? NO_QUESTIONS,
    [bank, props.questions],
  );
  const selectionSalt =
    bank?.selectionSalt ?? props.selectionSalt ?? "lavl:practice-list:v1";
  const seed = props.seed ?? "default";
  const [draw, setDraw] = useState(0);
  const selection = useMemo(
    () => selectSeededQuestion(questions, selectionSalt, seed, draw),
    [draw, questions, seed, selectionSalt],
  );
  const [responseState, setResponseState] =
    useState<QuestionResponseState | null>(() =>
      selection
        ? {
            questionId: selection.question.id,
            response: emptyPracticeResponse(selection.question.answer),
          }
        : null,
    );
  const [gradeState, setGradeState] = useState<QuestionGradeState | null>(null);
  const [showHint, setShowHint] = useState(false);
  const choiceName = useId();
  const headingId = useId();
  const recordAttempt = useLabStore((state) => state.recordAttempt);

  if (!selection) {
    return (
      <section className={props.className} aria-label="Practice check">
        <span className="card-kicker">
          <CircleHelp size={16} aria-hidden="true" /> Practice
        </span>
        <p role="status">No practice questions are available.</p>
      </section>
    );
  }

  const { question } = selection;
  const grade =
    gradeState?.questionId === question.id ? gradeState.grade : null;
  const activeResponse =
    responseState?.questionId === question.id &&
    responseState.response.kind === question.answer.kind
      ? responseState.response
      : emptyPracticeResponse(question.answer);

  const changeResponse = (nextResponse: PracticeResponse) => {
    setResponseState({ questionId: question.id, response: nextResponse });
    setGradeState(null);
  };

  const resetAnswer = () => {
    setResponseState({
      questionId: question.id,
      response: emptyPracticeResponse(question.answer),
    });
    setGradeState(null);
    setShowHint(false);
  };

  const newQuestion = () => {
    const nextDraw = draw + 1;
    const next = selectSeededQuestion(questions, selectionSalt, seed, nextDraw);
    setDraw(nextDraw);
    setResponseState(
      next
        ? {
            questionId: next.question.id,
            response: emptyPracticeResponse(next.question.answer),
          }
        : null,
    );
    setGradeState(null);
    setShowHint(false);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = gradeQuickCheck(question, activeResponse);
    setGradeState({ questionId: question.id, grade: result });
    if (result.status !== "invalid") {
      recordAttempt(
        MODULE_PROGRESS_SLUG[question.moduleId],
        question.concept,
        result.correct,
        question.id,
      );
    }
  };

  return (
    <section
      className={props.className}
      aria-labelledby={headingId}
      data-practice-check-id={question.id}
    >
      <span className="card-kicker">
        <CircleHelp size={16} aria-hidden="true" />{" "}
        {props.title ?? "Practice check"}
      </span>
      <form onSubmit={submit}>
        <h3 id={headingId}>{question.prompt}</h3>
        {question.givens?.length ? (
          <ul>
            {question.givens.map((given) => (
              <li key={given}>{given}</li>
            ))}
          </ul>
        ) : null}
        <AnswerFields
          answer={question.answer}
          response={activeResponse}
          choiceName={choiceName}
          onChange={changeResponse}
        />
        <div className="lesson-actions">
          <button type="submit" className="secondary-button">
            Check answer
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowHint((visible) => !visible)}
            aria-expanded={showHint}
          >
            <Lightbulb size={14} aria-hidden="true" /> Hint
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={resetAnswer}
          >
            <RefreshCcw size={14} aria-hidden="true" /> Reset answer
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={newQuestion}
          >
            <Shuffle size={14} aria-hidden="true" /> New question
          </button>
        </div>
      </form>
      {showHint ? <p role="note">{question.feedback.hint}</p> : null}
      {grade ? (
        <div
          className={`feedback ${grade.correct ? "" : "feedback--wrong"}`}
          role="status"
        >
          <strong>
            {grade.correct
              ? question.feedback.correct
              : grade.status === "invalid"
                ? "Check the answer format."
                : "Not quite yet."}
          </strong>{" "}
          {grade.status === "invalid"
            ? grade.message
            : grade.correct
              ? question.feedback.explanation
              : `${grade.message} ${question.feedback.explanation}`}
        </div>
      ) : null}
      {grade?.correct ? (
        <span className="sr-only">
          <CheckCircle2 aria-hidden="true" /> Check completed
        </span>
      ) : null}
    </section>
  );
}
