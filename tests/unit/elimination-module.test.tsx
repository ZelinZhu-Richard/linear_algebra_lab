import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EliminationLab } from "@/components/modules/EliminationLab";
import { buildStoryboardTimeline, STORYBOARD_PAUSE_MS } from "@/lib/animation";
import { ELIMINATION_STORYBOARDS } from "@/lib/content/storyboards";
import { decodeExample, encodeExample } from "@/lib/share/examples";
import { useLabStore } from "@/lib/state/lab-store";

function sectionNamed(name: string) {
  const section = screen.getByRole("heading", { name }).closest("section");
  if (!section) throw new Error(`Could not find the ${name} section.`);
  return within(section);
}

function quickCheck() {
  const section = document.querySelector(
    '[data-practice-check-id="elimination-classify-system"]',
  );
  if (!section) throw new Error("Could not find the elimination quick check.");
  return within(section as HTMLElement);
}

function matrixValues(label: string): string[] {
  const matrix = screen.getByRole("img", { name: label });
  return Array.from(
    matrix.querySelectorAll<HTMLElement>(".display-matrix-row > span"),
  ).map((cell) => cell.textContent ?? "");
}

beforeEach(() => {
  window.history.replaceState(null, "", "/learn/elimination");
  window.localStorage.clear();
  useLabStore.getState().resetProgress();
  useLabStore.getState().setReducedMotion(false);
});

describe("EliminationLab", () => {
  it("starts with an exact, immediately solved unique system", () => {
    render(<EliminationLab />);

    expect(
      screen.getByRole("heading", { name: "Gaussian elimination stepper" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Explain/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByLabelText("Augmented matrix, row 1, column 1"),
    ).toHaveValue("1");
    expect(
      screen.getByLabelText("Augmented matrix, row 2, column 3"),
    ).toHaveValue("1");
    expect(
      screen.getByText("Exact · Exact rational arithmetic"),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "One solution" })).toBeVisible();
    expect(document.body).toHaveTextContent("Unique solution: x = (2, 3).");
    expect(document.body).toHaveTextContent("rank(A) = 2; rank([A|b]) = 2");
    expect(document.body).toHaveTextContent(
      "The original augmented matrix is shown.",
    );
  });

  it("announces invalid augmented entries and marks the cells invalid", () => {
    render(<EliminationLab />);
    const firstCell = screen.getByLabelText(
      "Augmented matrix, row 1, column 1",
    );
    fireEvent.change(firstCell, { target: { value: "." } });
    expect(firstCell).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid");
  });

  it("shows provenance and location for an approximate augmented entry", () => {
    render(<EliminationLab />);
    fireEvent.change(
      screen.getByLabelText("Augmented matrix, row 1, column 1"),
      { target: { value: "sqrt(2)" } },
    );

    const details = screen.getByLabelText("Approximation details");
    expect(details).toHaveTextContent("Augmented matrix row 1, column 1");
    expect(details).toHaveTextContent("sqrt (function, character 1)");
    expect(details).toHaveTextContent("finite floating-point precision");
  });

  it("keeps equations, A, b, [A | b], active state, REF, and RREF synchronized at time zero", () => {
    render(<EliminationLab />);

    expect(screen.getByLabelText("Original equations")).toHaveAttribute(
      "aria-label",
      "Original equations",
    );
    expect(
      screen.getByLabelText("Active row-equivalent equations"),
    ).toBeInTheDocument();
    expect(matrixValues("Original coefficient matrix A")).toEqual([
      "1",
      "1",
      "2",
      "-1",
    ]);
    expect(matrixValues("Original right-hand-side vector b")).toEqual([
      "5",
      "1",
    ]);
    expect(matrixValues("Original augmented matrix [A | b]")).toEqual([
      "1",
      "1",
      "5",
      "2",
      "-1",
      "1",
    ]);
    expect(matrixValues("Active atomic row-operation matrix")).toEqual([
      "1",
      "1",
      "5",
      "2",
      "-1",
      "1",
    ]);
    expect(matrixValues("Row echelon form (REF)")).toEqual([
      "1",
      "1",
      "5",
      "0",
      "1",
      "3",
    ]);
    expect(matrixValues("Reduced row echelon form (RREF)")).toEqual([
      "1",
      "0",
      "2",
      "0",
      "1",
      "3",
    ]);

    const activeMatrix = screen.getByRole("img", {
      name: "Active atomic row-operation matrix",
    });
    expect(activeMatrix.querySelectorAll(".pivot-cell")).toHaveLength(0);
    expect(activeMatrix.querySelectorAll(".contradiction-row")).toHaveLength(0);
    expect(screen.getByTestId("active-overlay-summary")).toHaveTextContent(
      "Confirmed variable pivots: none. Free variables: pending until RREF. Current contradictions: none.",
    );
    expect(screen.getByTestId("active-line-geometry")).toHaveAttribute(
      "data-active-lines",
      "1,1,5;2,-1,1",
    );
  });

  it("commits each atomic endpoint and derives intermediate and final line geometry from it", async () => {
    const user = userEvent.setup();
    render(<EliminationLab />);
    const timeline = within(
      screen.getByRole("region", { name: "Explanation timeline" }),
    );
    const activeStage = screen
      .getByRole("img", { name: "Active atomic row-operation matrix" })
      .closest(".matrix-stage");
    expect(activeStage).toHaveAttribute("data-transition", "endpoint");

    fireEvent.change(timeline.getByLabelText("Timeline position"), {
      target: { value: "0.999999" },
    });
    expect(matrixValues("Active atomic row-operation matrix")).toEqual([
      "1",
      "1",
      "5",
      "2",
      "-1",
      "1",
    ]);

    await user.click(timeline.getByRole("button", { name: "Next checkpoint" }));
    expect(matrixValues("Active atomic row-operation matrix")).toEqual([
      "1",
      "1",
      "5",
      "0",
      "-3",
      "-9",
    ]);
    expect(screen.getByTestId("active-line-geometry")).toHaveAttribute(
      "data-active-lines",
      "1,1,5;0,-3,-9",
    );
    expect(screen.getByTestId("active-overlay-summary")).toHaveTextContent(
      "Confirmed variable pivots: x1. Free variables: pending until RREF. Current contradictions: none.",
    );

    fireEvent.change(timeline.getByLabelText("Timeline position"), {
      target: { value: "1.99" },
    });
    expect(matrixValues("Active atomic row-operation matrix")).toEqual([
      "1",
      "1",
      "5",
      "0",
      "-3",
      "-9",
    ]);

    fireEvent.change(timeline.getByLabelText("Timeline position"), {
      target: { value: "2" },
    });
    expect(matrixValues("Active atomic row-operation matrix")).toEqual([
      "1",
      "1",
      "5",
      "0",
      "1",
      "3",
    ]);
    expect(screen.getByTestId("active-line-geometry")).toHaveAttribute(
      "data-active-lines",
      "1,1,5;0,1,3",
    );
    expect(screen.getByTestId("active-overlay-summary")).toHaveTextContent(
      "Confirmed variable pivots: x1, x2. Free variables: pending until RREF.",
    );

    await user.click(timeline.getByRole("button", { name: "Last checkpoint" }));
    expect(matrixValues("Active atomic row-operation matrix")).toEqual([
      "1",
      "0",
      "2",
      "0",
      "1",
      "3",
    ]);
    expect(screen.getByTestId("active-line-geometry")).toHaveAttribute(
      "data-active-lines",
      "1,0,2;0,1,3",
    );
    expect(screen.getByTestId("active-overlay-summary")).toHaveTextContent(
      "Confirmed variable pivots: x1, x2. Free variables: none. Current contradictions: none.",
    );
  });

  it("reveals contradiction and free-column overlays only when the active matrix earns them", async () => {
    const user = userEvent.setup();
    render(<EliminationLab />);
    await user.click(
      sectionNamed("Presets").getByRole("button", { name: "No solution" }),
    );

    const activeMatrix = () =>
      screen.getByRole("img", {
        name: "Active atomic row-operation matrix",
      });
    expect(screen.getByTestId("active-overlay-summary")).toHaveTextContent(
      "Confirmed variable pivots: none. Free variables: pending until RREF. Current contradictions: none.",
    );
    expect(activeMatrix().querySelectorAll(".contradiction-row")).toHaveLength(
      0,
    );
    expect(screen.getByTestId("active-line-geometry")).toHaveAttribute(
      "data-active-lines",
      "1,2,3;2,4,7",
    );

    const timeline = within(
      screen.getByRole("region", { name: "Explanation timeline" }),
    );
    await user.click(timeline.getByRole("button", { name: "Next checkpoint" }));
    expect(matrixValues("Active atomic row-operation matrix")).toEqual([
      "1",
      "2",
      "3",
      "0",
      "0",
      "1",
    ]);
    expect(screen.getByTestId("active-overlay-summary")).toHaveTextContent(
      "Confirmed variable pivots: x1. Free variables: pending until RREF. Current contradictions: row 2.",
    );
    expect(activeMatrix().querySelectorAll(".contradiction-row")).toHaveLength(
      1,
    );
    expect(screen.getByTestId("active-line-geometry")).toHaveAttribute(
      "data-active-lines",
      "1,2,3;0,0,1",
    );

    await user.click(timeline.getByRole("button", { name: "Last checkpoint" }));
    expect(screen.getByTestId("active-overlay-summary")).toHaveTextContent(
      "Confirmed variable pivots: x1. Free variables: x2. Current contradictions: row 2.",
    );
  });

  it("exposes every required preset and classifies representative systems", async () => {
    const user = userEvent.setup();
    render(<EliminationLab />);
    const presets = sectionNamed("Presets");

    for (const name of [
      "Unique solution",
      "Infinite solutions",
      "No solution",
      "Required row swap",
      "Fractional pivot",
      "Underdetermined system",
      "Overdetermined consistent",
      "Overdetermined inconsistent",
      "Duplicate equation",
      "Homogeneous system",
      "Free variables",
    ]) {
      expect(presets.getByRole("button", { name })).toBeInTheDocument();
    }

    await user.click(
      presets.getByRole("button", { name: "Infinite solutions" }),
    );
    expect(
      screen.getByRole("heading", { name: "A family of solutions" }),
    ).toBeVisible();
    expect(document.body).toHaveTextContent("Infinitely many solutions");
    expect(document.body).toHaveTextContent("Free variables: x2");

    await user.click(presets.getByRole("button", { name: "No solution" }));
    expect(screen.getByRole("heading", { name: "No solution" })).toBeVisible();
    expect(document.body).toHaveTextContent(
      "No solution: a contradictory row says 0 equals a nonzero number.",
    );
    expect(document.body).toHaveTextContent("rank(A) = 1; rank([A|b]) = 2");

    await user.click(
      presets.getByRole("button", { name: "Required row swap" }),
    );
    expect(
      within(
        screen.getByRole("region", { name: "Explanation timeline" }),
      ).getByRole("button", { name: /R1 ↔ R2/ }),
    ).toBeInTheDocument();
  });

  it("supports 2–6 equation and variable shapes, preserves edits across modes, and resets", async () => {
    const user = userEvent.setup();
    render(<EliminationLab />);

    await user.selectOptions(screen.getByLabelText("Variables"), "4");
    expect(
      screen.getByLabelText("Augmented matrix, row 1, column 3"),
    ).toHaveValue("0");
    expect(
      screen.getByLabelText("Augmented matrix, row 1, column 4"),
    ).toHaveValue("0");
    expect(
      screen.getByLabelText("Augmented matrix, row 1, column 5"),
    ).toHaveValue("5");

    await user.selectOptions(screen.getByLabelText("Variables"), "1");
    expect(
      screen.getByLabelText("Augmented matrix, row 1, column 2"),
    ).toHaveValue("5");

    await user.selectOptions(screen.getByLabelText("Equations"), "6");
    await user.selectOptions(screen.getByLabelText("Variables"), "6");
    const finalCell = screen.getByLabelText(
      "Augmented matrix, row 6, column 7",
    );
    expect(finalCell).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Explore/i }));
    await user.clear(finalCell);
    await user.type(finalCell, "9");
    await user.click(screen.getByRole("button", { name: /^Explain/i }));
    expect(
      screen.getByLabelText("Augmented matrix, row 6, column 7"),
    ).toHaveValue("9");

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(
      screen.getByLabelText("Augmented matrix, row 1, column 1"),
    ).toHaveValue("1");
    expect(
      screen.getByLabelText("Augmented matrix, row 2, column 3"),
    ).toHaveValue("1");
    expect(
      screen.queryByLabelText("Augmented matrix, row 3, column 1"),
    ).not.toBeInTheDocument();
  });

  it("supports direct timeline navigation and hides it in Explore mode", async () => {
    const user = userEvent.setup();
    render(<EliminationLab />);
    const timeline = within(
      screen.getByRole("region", { name: "Explanation timeline" }),
    );

    expect(timeline.getByText("0%")).toBeInTheDocument();
    expect(document.body).toHaveTextContent(
      "The original augmented matrix is shown.",
    );
    await user.click(timeline.getByRole("button", { name: "Next checkpoint" }));
    expect(document.body).toHaveTextContent("Step 1 · forward");
    expect(document.body).toHaveTextContent("The committed operation is");

    await user.click(timeline.getByRole("button", { name: "Last checkpoint" }));
    expect(timeline.getByText("100%")).toBeInTheDocument();
    await user.click(
      timeline.getByRole("button", { name: "First checkpoint" }),
    );
    expect(timeline.getByText("0%")).toBeInTheDocument();
    expect(document.body).toHaveTextContent(
      "The original augmented matrix is shown.",
    );

    const explainScene = sectionNamed("Explain scene");
    await user.selectOptions(
      explainScene.getByLabelText("Storyboard"),
      "elimination-row-swap",
    );
    expect(explainScene.getByLabelText("Storyboard")).toHaveDisplayValue(
      "Row Swap",
    );
    await user.click(
      within(explainScene.getByLabelText("Storyboard checkpoints")).getByRole(
        "button",
        { name: /Preserve solutions/ },
      ),
    );
    expect(document.body).toHaveTextContent(
      "Changing the order of two constraints cannot change which points satisfy both.",
    );

    await user.click(screen.getByRole("button", { name: /^Explore/i }));
    expect(
      screen.queryByRole("region", { name: "Explanation timeline" }),
    ).not.toBeInTheDocument();
  });

  it("samples the selected storyboard between row-operation endpoints", () => {
    render(<EliminationLab />);
    const storyboard = ELIMINATION_STORYBOARDS[0];
    const built = buildStoryboardTimeline(storyboard);
    const transitionStart =
      built.checkpointTimesMs[0] +
      (storyboard.checkpoints[0].pauseAfter ? STORYBOARD_PAUSE_MS : 0);
    const storyboardMidpoint =
      transitionStart + (built.checkpointTimesMs[1] - transitionStart) / 2;
    const slider = screen.getByLabelText<HTMLInputElement>("Timeline position");
    const moduleTime =
      (storyboardMidpoint / built.timeline.durationMs) * Number(slider.max);
    fireEvent.change(slider, { target: { value: moduleTime } });

    const stage = document.querySelector(".matrix-stage");
    expect(stage).toHaveAttribute(
      "data-target-visual-cue",
      storyboard.checkpoints[1].visualCue,
    );
    const progress = Number(stage?.getAttribute("data-transition-progress"));
    expect(progress).toBeGreaterThan(0);
    expect(progress).toBeLessThan(1);
  });

  it("records quick-check success and copies a versioned share payload", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<EliminationLab />);

    await user.click(quickCheck().getByRole("radio", { name: "No solution" }));
    await user.click(
      quickCheck().getByRole("button", { name: "Check answer" }),
    );
    expect(quickCheck().getByRole("status")).toHaveTextContent(
      "Correct—your answer matches the algebra and geometry.",
    );
    expect(useLabStore.getState().progress.elimination).toMatchObject({
      attempts: 1,
      correct: 1,
      completedChecks: ["elimination-classify-system"],
    });

    await user.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    const sharedUrl = new URL(String(writeText.mock.calls[0][0]));
    expect(sharedUrl.pathname).toBe("/learn/elimination");
    expect(
      decodeExample<{ values: string[][] }>(
        sharedUrl.searchParams.get("example") ?? "",
        "elimination",
      ),
    ).toEqual({
      values: [
        ["1", "1", "5"],
        ["2", "-1", "1"],
      ],
    });
  });

  it("hydrates a validated versioned share payload as the canonical input", async () => {
    const values = [
      ["1/2", "1", "3"],
      ["0", "2", "4"],
    ];
    const payload = encodeExample("elimination", { values });
    window.history.replaceState(
      null,
      "",
      `/learn/elimination?example=${encodeURIComponent(payload)}`,
    );

    render(<EliminationLab />);

    await waitFor(() =>
      expect(
        screen.getByText("Loaded the shared example."),
      ).toBeInTheDocument(),
    );
    expect(
      screen.getByLabelText("Augmented matrix, row 1, column 1"),
    ).toHaveValue("1/2");
    expect(matrixValues("Original coefficient matrix A")).toEqual([
      "1/2",
      "1",
      "0",
      "2",
    ]);
    expect(screen.getByTestId("active-line-geometry")).toHaveAttribute(
      "data-active-lines",
      "1/2,1,3;0,2,4",
    );
  });
});
