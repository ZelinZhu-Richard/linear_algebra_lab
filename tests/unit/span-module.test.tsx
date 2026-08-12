import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/visualizations/LazyVectorScene3D", () => ({
  LazyVectorScene3D: ({
    vectors,
    planePatches = [],
    lineSubspaces = [],
  }: {
    vectors: readonly { label: string }[];
    planePatches?: readonly unknown[];
    lineSubspaces?: readonly unknown[];
  }) => (
    <div
      data-testid="lazy-3d"
      data-plane-patches={planePatches.length}
      data-line-subspaces={lineSubspaces.length}
    >
      3D vectors: {vectors.length}
    </div>
  ),
}));

import {
  generateSeededSpanMatrix,
  SpanLab,
} from "@/components/modules/SpanLab";
import { buildStoryboardTimeline } from "@/lib/animation";
import { SPAN_STORYBOARDS } from "@/lib/content/storyboards";

describe("Span, Basis, and Independence Explorer", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/learn/span-basis-independence");
    window.localStorage.clear();
  });

  it("analyzes the default basis and reconstructs its target exactly", () => {
    render(<SpanLab />);

    expect(
      screen.getByRole("heading", {
        name: "Span, Basis, and Independence Explorer",
      }),
    ).toBeInTheDocument();
    expect(document.body).toHaveTextContent("Rank / span dimension: 2");
    expect(document.body).toHaveTextContent("Independent: yes");
    expect(document.body).toHaveTextContent("Basis for the ambient space: yes");
    expect(document.body).toHaveTextContent("Coefficients: (2, 1)");
    expect(document.body).toHaveTextContent("Reconstructed b = (3, 1)");
  });

  it("preserves vector edits across modes and supports R3 with four vectors", async () => {
    const user = userEvent.setup();
    render(<SpanLab />);
    const firstCell = screen.getByLabelText("Vector columns, row 1, column 1");

    await user.click(screen.getByRole("button", { name: /Explore/ }));
    await user.clear(firstCell);
    await user.type(firstCell, "2");
    await user.click(screen.getByRole("button", { name: /Explain/ }));
    expect(firstCell).toHaveValue("2");

    await user.click(screen.getByRole("button", { name: "R³" }));
    await user.selectOptions(screen.getByLabelText("Number of vectors"), "4");
    expect(
      screen.getByLabelText("Vector columns, row 3, column 4"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("lazy-3d")).toBeInTheDocument();
  });

  it("distinguishes an outside target without substituting least squares", async () => {
    const user = userEvent.setup();
    render(<SpanLab />);

    await user.click(
      screen.getByRole("button", { name: "Target outside span" }),
    );
    expect(
      screen.getByRole("heading", { name: "Target outside the span" }),
    ).toBeInTheDocument();
    expect(document.body).toHaveTextContent(
      "The exact system Ac = b is inconsistent",
    );
    expect(document.body).toHaveTextContent(
      "No least-squares or nearest-vector result is presented as membership",
    );

    await user.click(screen.getByRole("button", { name: /Explore/ }));
    const firstCell = screen.getByLabelText("Vector columns, row 1, column 1");
    await user.clear(firstCell);
    await user.type(firstCell, "sqrt(2)");
    expect(document.body).toHaveTextContent(
      "Under the documented tolerance, Ac = b is inconsistent",
    );
    expect(document.body).not.toHaveTextContent(
      "The exact system Ac = b is inconsistent",
    );
    const details = screen.getByLabelText("Approximation details");
    expect(details).toHaveTextContent("Vector columns row 1, column 1");
    expect(details).toHaveTextContent("sqrt (function, character 1)");
    expect(details).toHaveTextContent("finite floating-point precision");
  });

  it("marks invalid vector-matrix cells for assistive technology", () => {
    render(<SpanLab />);
    const firstCell = screen.getByLabelText("Vector columns, row 1, column 1");
    fireEvent.change(firstCell, { target: { value: "." } });
    expect(firstCell).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/^Invalid ·/u)).toHaveAttribute("role", "alert");
  });

  it("shows a verified dependence relation in the 3D dependent preset", async () => {
    const user = userEvent.setup();
    render(<SpanLab />);

    await user.click(
      screen.getByRole("button", { name: "Dependent triple in R³" }),
    );
    expect(screen.getByTestId("lazy-3d")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Verified dependence relation" }),
    ).toBeInTheDocument();
    expect(document.body).toHaveTextContent("Verification: A c = (0, 0, 0)");
    expect(document.body).toHaveTextContent("Redundant vectors: v3");
  });

  it("generates repeatable vector sets and exposes every authored storyboard", async () => {
    const user = userEvent.setup();
    render(<SpanLab />);

    expect(generateSeededSpanMatrix(347, 3, 4)).toEqual(
      generateSeededSpanMatrix(347, 3, 4),
    );
    expect(generateSeededSpanMatrix(348, 3, 4)).not.toEqual(
      generateSeededSpanMatrix(347, 3, 4),
    );

    const storyboard = screen.getByLabelText("Span storyboard");
    expect(storyboard).toHaveDisplayValue("Span of Two Vectors in 2D");
    await user.selectOptions(storyboard, "span-two-vectors-in-3d");
    expect(storyboard).toHaveDisplayValue("Span of Two Vectors in 3D");
    expect(document.body).toHaveTextContent("Two spatial directions");
    expect(screen.getByLabelText("Ambient dimension")).toHaveTextContent("R³");

    for (const authored of SPAN_STORYBOARDS) {
      await user.selectOptions(storyboard, authored.id);
      const caption = document.querySelector(".storyboard-caption");
      expect(caption).toHaveAttribute(
        "data-visual-cue",
        authored.checkpoints[0].visualCue,
      );
      expect(caption).toHaveAttribute(
        "data-camera-cue",
        authored.checkpoints[0].cameraCue ?? authored.initialCamera,
      );
    }
  });

  it("samples midpoint span growth and uses endpoint state for reduced motion", () => {
    render(<SpanLab />);
    const authored = SPAN_STORYBOARDS.find(
      ({ id }) => id === "span-two-vectors-in-2d",
    )!;
    const built = buildStoryboardTimeline(authored);
    const midpointMs =
      built.checkpointTimesMs[1] - authored.checkpoints[1].transitionMs / 2;
    const slider = screen.getByLabelText("Timeline position");

    fireEvent.change(slider, { target: { value: midpointMs / 1_000 } });
    const scene = document.querySelector(".storyboard-scene");
    expect(scene).toHaveAttribute("data-storyboard-position", "0.500");
    expect(scene).toHaveAttribute("data-transition-progress", "0.500");
    expect(scene).toHaveAttribute(
      "data-visual-cue",
      authored.checkpoints[1].visualCue,
    );
    expect(screen.queryByText("v2")).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Reduced motion/i));
    expect(scene).toHaveAttribute("data-storyboard-position", "0.000");
    expect(document.body).toHaveTextContent(
      "Show the completed state without sweeping motion",
    );
  });

  it("passes a genuine span plane and line to the shared 3D scene", async () => {
    const user = userEvent.setup();
    render(<SpanLab />);

    await user.click(
      screen.getByRole("button", { name: "Plane-spanning pair in R³" }),
    );
    expect(screen.getByTestId("lazy-3d")).toHaveAttribute(
      "data-plane-patches",
      "1",
    );
    expect(screen.getByTestId("lazy-3d")).toHaveAttribute(
      "data-line-subspaces",
      "0",
    );

    await user.click(screen.getByRole("button", { name: "One vector in R³" }));
    expect(screen.getByTestId("lazy-3d")).toHaveAttribute(
      "data-plane-patches",
      "0",
    );
    expect(screen.getByTestId("lazy-3d")).toHaveAttribute(
      "data-line-subspaces",
      "1",
    );
  });
});
