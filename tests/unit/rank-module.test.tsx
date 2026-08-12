import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  generateSeededRankMatrix,
  RankLab,
} from "@/components/modules/RankLab";
import { buildStoryboardTimeline } from "@/lib/animation";
import { RANK_STORYBOARDS } from "@/lib/content/storyboards";
import { encodeExample } from "@/lib/share/examples";

describe("Rank and Pivot Explorer", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/learn/rank-and-pivots");
    window.localStorage.clear();
  });

  it("reports pivots, rank-nullity, original column bases, and rectangular map classifications", () => {
    render(<RankLab />);

    expect(
      screen.getByRole("heading", { name: "Rank and Pivot Explorer" }),
    ).toBeInTheDocument();
    expect(document.body).toHaveTextContent("Rank: 2");
    expect(document.body).toHaveTextContent("Nullity: 1");
    expect(document.body).toHaveTextContent("Original indices: 1, 2");
    expect(document.body).toHaveTextContent("Columns: dependent");
    expect(document.body).toHaveTextContent("One-to-one: no");
    expect(document.body).toHaveTextContent("Onto R^2: yes");
    expect(
      screen.getByRole("img", {
        name: "Reduced row echelon form of A",
      }),
    ).toBeInTheDocument();
  });

  it("preserves edited matrix state across Explain and Explore and resets cleanly", async () => {
    const user = userEvent.setup();
    render(<RankLab />);
    const firstCell = screen.getByLabelText("Matrix A, row 1, column 1");

    await user.click(screen.getByRole("button", { name: /Explore/ }));
    await user.clear(firstCell);
    await user.type(firstCell, "4");
    await user.click(screen.getByRole("button", { name: /Explain/ }));

    expect(firstCell).toHaveValue("4");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByLabelText("Matrix A, row 1, column 1")).toHaveValue("1");
  });

  it("shows a nonzero scientific tolerance for approximate matrices", async () => {
    const user = userEvent.setup();
    render(<RankLab />);

    await user.click(screen.getByRole("button", { name: /Explore/ }));
    const firstCell = screen.getByLabelText("Matrix A, row 1, column 1");
    await user.clear(firstCell);
    await user.type(firstCell, "sqrt(2)");

    expect(document.body).toHaveTextContent(/Tolerance [1-9]\d*\.\d+e-10/);
    expect(document.body).not.toHaveTextContent("Tolerance 0.");
    const details = screen.getByLabelText("Approximation details");
    expect(details).toHaveTextContent("Matrix A row 1, column 1");
    expect(details).toHaveTextContent("sqrt (function, character 1)");
    expect(details).toHaveTextContent("finite floating-point precision");
  });

  it("marks invalid matrix cells for assistive technology", () => {
    render(<RankLab />);
    const firstCell = screen.getByLabelText("Matrix A, row 1, column 1");
    fireEvent.change(firstCell, { target: { value: "." } });
    expect(firstCell).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/^Invalid ·/u)).toHaveAttribute("role", "alert");
  });

  it("supports every 1–6 matrix shape and deterministic seeded generation", async () => {
    const user = userEvent.setup();
    render(<RankLab />);

    await user.selectOptions(screen.getByLabelText("Rows"), "6");
    await user.selectOptions(screen.getByLabelText("Columns"), "6");
    expect(
      screen.getByLabelText("Matrix A, row 6, column 6"),
    ).toBeInTheDocument();

    expect(generateSeededRankMatrix(347, 3, 4)).toEqual(
      generateSeededRankMatrix(347, 3, 4),
    );
    expect(generateSeededRankMatrix(348, 3, 4)).not.toEqual(
      generateSeededRankMatrix(347, 3, 4),
    );
  });

  it("restores a valid shared example after hydration", async () => {
    const payload = encodeExample("rank", {
      values: [["5"]],
      seed: 91,
    });
    window.history.replaceState(
      {},
      "",
      `/learn/rank-and-pivots?example=${payload}`,
    );

    render(<RankLab />);
    await waitFor(() =>
      expect(screen.getByLabelText("Matrix A, row 1, column 1")).toHaveValue(
        "5",
      ),
    );
    expect(screen.getByLabelText("Random seed")).toHaveValue(91);
    expect(screen.getByText("Loaded the shared example.")).toBeInTheDocument();
  });

  it("loads required presets and all authored Explain storyboards", async () => {
    const user = userEvent.setup();
    render(<RankLab />);

    await user.click(screen.getByRole("button", { name: "Duplicate columns" }));
    expect(document.body).toHaveTextContent("Columns: dependent");
    expect(document.body).toHaveTextContent("Free columns: 2");
    expect(document.body).toHaveTextContent("Original indices: 1, 3");

    const storyboard = screen.getByLabelText("Rank storyboard");
    expect(storyboard).toHaveDisplayValue("Pivots as Independent Directions");
    await user.selectOptions(storyboard, "rank-rank-nullity");
    expect(storyboard).toHaveDisplayValue("Rank–Nullity");
    expect(document.body).toHaveTextContent("Count input directions");

    for (const authored of RANK_STORYBOARDS) {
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

  it("samples a continuous midpoint and snaps it under reduced motion", () => {
    render(<RankLab />);
    const authored = RANK_STORYBOARDS[0];
    const built = buildStoryboardTimeline(authored);
    const midpointMs =
      built.checkpointTimesMs[1] - authored.checkpoints[1].transitionMs / 2;
    const slider = screen.getByLabelText("Timeline position");

    fireEvent.change(slider, { target: { value: midpointMs / 1_000 } });
    const scene = document.querySelector(".elimination-visual");
    expect(scene).toHaveAttribute("data-storyboard-position", "0.500");
    expect(scene).toHaveAttribute("data-transition-progress", "0.500");
    expect(scene).toHaveAttribute(
      "data-visual-cue",
      authored.checkpoints[1].visualCue,
    );

    fireEvent.click(screen.getByLabelText(/Reduced motion/i));
    expect(scene).toHaveAttribute("data-storyboard-position", "0.000");
    expect(document.body).toHaveTextContent(
      "Show the completed state without sweeping motion",
    );
  });

  it("passes rank-two planes and rank-one lines to the shared 3D scene", async () => {
    const user = userEvent.setup();
    render(<RankLab />);

    await user.click(
      screen.getByRole("button", { name: "Tall, full column rank" }),
    );
    expect(screen.getByTestId("lazy-3d")).toHaveAttribute(
      "data-plane-patches",
      "1",
    );
    expect(screen.getByTestId("lazy-3d")).toHaveAttribute(
      "data-line-subspaces",
      "0",
    );

    await user.click(
      screen.getByRole("button", { name: "Tall, rank deficient" }),
    );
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
