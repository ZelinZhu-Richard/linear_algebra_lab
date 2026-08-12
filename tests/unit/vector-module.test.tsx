import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { VectorLab } from "@/components/modules/VectorLab";
import { buildStoryboardTimeline, STORYBOARD_PAUSE_MS } from "@/lib/animation";
import { VECTOR_STORYBOARDS } from "@/lib/content/storyboards";
import { useLabStore } from "@/lib/state/lab-store";

vi.mock("@/components/visualizations/LazyVectorScene3D", () => ({
  LazyVectorScene3D: ({ vectors }: { vectors: readonly unknown[] }) => (
    <div data-testid="vector-scene-3d">3D vectors: {vectors.length}</div>
  ),
}));

beforeEach(() => {
  window.history.replaceState(null, "", "/learn/vectors");
  window.localStorage.clear();
  useLabStore.getState().setReducedMotion(false);
});

describe("VectorLab", () => {
  it("renders a deterministic explanation with exact algebra", async () => {
    const user = userEvent.setup();
    render(<VectorLab />);

    expect(
      screen.getByRole("heading", { name: "Vector Explorer" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Exact rational state")).toBeInTheDocument();
    expect(
      screen.getByText(/current linear combination ends at \(0, 5\)/i),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Available vectors").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /Scale v₁/i }));
    expect(
      screen.getAllByText(/first coefficient stretches v₁/i).length,
    ).toBeGreaterThan(0);

    await user.click(screen.getByRole("checkbox", { name: /Reduced motion/i }));
    expect(
      screen.getByText(/Show the completed state without sweeping motion/i),
    ).toBeInTheDocument();
  });

  it("preserves editable values between modes and restores defaults on reset", async () => {
    const user = userEvent.setup();
    render(<VectorLab />);

    await user.click(screen.getByRole("button", { name: /^Explore/i }));
    const coefficient = screen.getByLabelText("Coefficient c1");
    await user.clear(coefficient);
    await user.type(coefficient, "3");

    expect(coefficient).toHaveValue("3");
    expect(
      screen.getByText(/current linear combination ends at \(1, 7\)/i),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /Move .* arrow keys/i }).length,
    ).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole("button", { name: /^Explain/i }));
    expect(screen.getByLabelText("Coefficient c1")).toHaveValue("3");
    await user.click(screen.getByRole("button", { name: /^Explore/i }));
    expect(screen.getByLabelText("Coefficient c1")).toHaveValue("3");

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByLabelText("Coefficient c1")).toHaveValue("2");
    expect(screen.getByRole("button", { name: /^Explain/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("applies pedagogical presets and switches to the 3D scene", async () => {
    const user = userEvent.setup();
    render(<VectorLab />);

    await user.click(screen.getByRole("button", { name: "Zero vector" }));
    expect(screen.getByLabelText("0 x component")).toHaveValue("0");
    expect(screen.getByText(/Current lengths: 0,/)).toBeInTheDocument();
    expect(
      screen.getByText(/zero vector has no unique direction/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "3D" }));
    expect(screen.getByTestId("vector-scene-3d")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Fractional coefficients" }),
    );
    expect(screen.getByLabelText("Coefficient c1")).toHaveValue("1/2");
    expect(screen.getByText("Exact rational state")).toBeInTheDocument();
  });

  it("does not call an exact tiny nonzero vector the zero vector", async () => {
    const user = userEvent.setup();
    render(<VectorLab />);

    await user.click(screen.getByRole("button", { name: "Zero vector" }));
    await user.click(screen.getByRole("button", { name: /^Explore/i }));
    const tinyComponent = screen.getByLabelText("0 x component");
    await user.clear(tinyComponent);
    await user.type(tinyComponent, "0.0000000000001");

    expect(screen.getByText(/unit direction \(1, 0\)/i)).toBeInTheDocument();
  });

  it("shows where an approximate vector expression came from", async () => {
    const user = userEvent.setup();
    render(<VectorLab />);

    await user.click(screen.getByRole("button", { name: /^Explore/i }));
    fireEvent.change(screen.getByLabelText("v₁ x component"), {
      target: { value: "sqrt(2)" },
    });

    const details = screen.getByLabelText("Approximation details");
    expect(details).toHaveTextContent("v₁ x component");
    expect(details).toHaveTextContent("sqrt (function, character 1)");
    expect(details).toHaveTextContent("finite floating-point precision");
  });

  it("grades the seeded quick check", async () => {
    const user = userEvent.setup();
    render(<VectorLab />);

    await user.click(
      screen.getByRole("radio", { name: "Opposite directions" }),
    );
    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(
      screen.getByText(/Correct—your answer matches the algebra and geometry/i),
    ).toBeInTheDocument();
  });

  it("samples authored visual cues at arbitrary timeline times", () => {
    render(<VectorLab />);
    fireEvent.click(screen.getByText("Vector Addition").closest("button")!);

    const storyboard = VECTOR_STORYBOARDS.find(
      ({ id }) => id === "vector-addition",
    )!;
    const built = buildStoryboardTimeline(storyboard);
    const transitionStart =
      built.checkpointTimesMs[0] +
      (storyboard.checkpoints[0].pauseAfter ? STORYBOARD_PAUSE_MS : 0);
    const midpoint =
      transitionStart + (built.checkpointTimesMs[1] - transitionStart) / 2;
    fireEvent.change(screen.getByLabelText("Timeline position"), {
      target: { value: midpoint / 1_000 },
    });

    const scene = document.querySelector(".sampled-scene");
    expect(scene).toHaveAttribute(
      "data-target-visual-cue",
      storyboard.checkpoints[1].visualCue,
    );
    const progress = Number(scene?.getAttribute("data-transition-progress"));
    expect(progress).toBeGreaterThan(0);
    expect(progress).toBeLessThan(1);
  });

  it("copies a versioned share link for the active example", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<VectorLab />);

    await user.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    expect(writeText.mock.calls[0][0]).toContain("/learn/vectors?example=");
    expect(
      screen.getByText("Share link copied to the clipboard."),
    ).toBeInTheDocument();
  });
});
