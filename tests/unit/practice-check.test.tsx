import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { PracticeCheck } from "@/components/lesson/PracticeCheck";
import type { QuickCheckSpecification } from "@/lib/content";
import { selectSeededQuestion } from "@/lib/practice";
import { useLabStore } from "@/lib/state/lab-store";

const scalarQuestion: QuickCheckSpecification = {
  id: "practice-stable-scalar",
  moduleId: "vectors",
  concept: "exact fractions",
  prompt: "Enter one half exactly.",
  answer: { kind: "exact-scalar", expected: "1/2" },
  feedback: {
    correct: "Exactly right.",
    hint: "Use a fraction.",
    explanation: "Two fourths normalize to one half.",
  },
};

beforeEach(() => {
  localStorage.clear();
  useLabStore.getState().resetProgress();
});

describe("PracticeCheck", () => {
  it("grades keyboard-friendly exact input and records the stable check id", async () => {
    const user = userEvent.setup();
    render(<PracticeCheck questions={[scalarQuestion]} seed="student" />);

    const input = screen.getByLabelText("Exact answer");
    expect(input).toHaveAttribute("data-math-context", "numeric-cell");
    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Check the answer format.",
    );
    expect(useLabStore.getState().progress.vectors.attempts).toBe(0);

    await user.type(input, "2/4");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Exactly right. Two fourths normalize to one half.",
    );
    expect(useLabStore.getState().progress.vectors).toMatchObject({
      attempts: 1,
      correct: 1,
      completedChecks: ["practice-stable-scalar"],
    });
  });

  it("shows a hint, resets the answer, and chooses deterministic new questions", async () => {
    const user = userEvent.setup();
    const questions: QuickCheckSpecification[] = [
      scalarQuestion,
      {
        ...scalarQuestion,
        id: "practice-second",
        prompt: "Second deterministic question.",
      },
      {
        ...scalarQuestion,
        id: "practice-third",
        prompt: "Third deterministic question.",
      },
    ];
    const expectedFirst = selectSeededQuestion(
      questions,
      "unit-salt",
      "student-a",
      0,
    )!;
    const expectedSecond = selectSeededQuestion(
      questions,
      "unit-salt",
      "student-a",
      1,
    )!;

    render(
      <PracticeCheck
        questions={questions}
        selectionSalt="unit-salt"
        seed="student-a"
      />,
    );
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(
      expectedFirst.question.prompt,
    );

    await user.click(screen.getByRole("button", { name: /Hint/ }));
    expect(screen.getByRole("note")).toHaveTextContent("Use a fraction.");
    await user.type(screen.getByLabelText("Exact answer"), "1/2");
    await user.click(screen.getByRole("button", { name: /Reset answer/ }));
    expect(screen.getByLabelText("Exact answer")).toHaveValue("");
    expect(screen.queryByRole("note")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /New question/ }));
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(
      expectedSecond.question.prompt,
    );
    expect(screen.getByLabelText("Exact answer")).toHaveValue("");
  });

  it("renders every answer-control kind with a symbol-insertion context", () => {
    const cases: Array<{
      question: QuickCheckSpecification;
      label: string;
      context?: string;
    }> = [
      {
        question: {
          ...scalarQuestion,
          id: "vector",
          answer: { kind: "exact-vector", expected: ["1", "2"] },
        },
        label: "Vector component 1",
        context: "vector",
      },
      {
        question: {
          ...scalarQuestion,
          id: "coefficients",
          answer: { kind: "exact-coefficients", expected: ["1", "2"] },
        },
        label: "Coefficient 1",
        context: "vector",
      },
      {
        question: {
          ...scalarQuestion,
          id: "choice",
          answer: {
            kind: "choice",
            options: [
              { id: "yes", label: "Yes" },
              { id: "no", label: "No" },
            ],
            correctOptionIds: ["yes"],
          },
        },
        label: "Yes",
      },
      {
        question: {
          ...scalarQuestion,
          id: "row-operation",
          answer: {
            kind: "row-operation",
            expected: "R2 <- R2 - R1",
          },
        },
        label: "Row operation",
        context: "row-operation",
      },
      {
        question: {
          ...scalarQuestion,
          id: "parametric",
          answer: {
            kind: "parametric-vector-form",
            particular: ["0", "0"],
            directions: [["1", "0"]],
          },
        },
        label: "Particular 1",
        context: "vector",
      },
    ];

    for (const { question, label, context } of cases) {
      const view = render(<PracticeCheck questions={[question]} />);
      const control = screen.getByLabelText(label);
      if (context)
        expect(control).toHaveAttribute("data-math-context", context);
      view.unmount();
    }
  });

  it("accepts a bank and stores misses by concept but completion by check id", async () => {
    const user = userEvent.setup();
    render(
      <PracticeCheck
        bank={{
          moduleId: "vectors",
          version: 1,
          selectionSalt: "one-question",
          questions: [scalarQuestion],
        }}
      />,
    );
    await user.type(screen.getByLabelText("Exact answer"), "3/4");
    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(useLabStore.getState().progress.vectors).toMatchObject({
      attempts: 1,
      correct: 0,
      completedChecks: [],
      missedConcepts: ["exact fractions"],
    });

    await user.clear(screen.getByLabelText("Exact answer"));
    await user.type(screen.getByLabelText("Exact answer"), "1/2");
    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(useLabStore.getState().progress.vectors).toMatchObject({
      attempts: 2,
      correct: 1,
      completedChecks: ["practice-stable-scalar"],
      missedConcepts: [],
    });
  });

  it("handles an empty question list without interactive controls", () => {
    render(<PracticeCheck questions={[]} />);
    const practice = screen.getByRole("region", { name: "Practice check" });
    expect(within(practice).getByRole("status")).toHaveTextContent(
      "No practice questions are available.",
    );
  });
});
