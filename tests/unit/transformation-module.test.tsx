import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  isTransformationMatrixSingular,
  TransformationLab,
} from "@/components/modules/TransformationLab";

vi.mock("@/components/visualizations/LazyVectorScene3D", () => ({
  LazyVectorScene3D: ({
    vectors,
    planePatches = [],
  }: {
    vectors: readonly unknown[];
    planePatches?: readonly unknown[];
  }) => (
    <div
      data-testid="transformation-scene-3d"
      data-plane-patches={planePatches.length}
    >
      3D transformation vectors: {vectors.length}
    </div>
  ),
}));

beforeEach(() => {
  window.history.replaceState(null, "", "/learn/transformations");
  window.localStorage.clear();
});

describe("TransformationLab", () => {
  it("uses matrix rank rather than determinant magnitude for 3D collapse", () => {
    expect(
      isTransformationMatrixSingular([
        [1e-6, 0, 0],
        [0, 1e-6, 0],
        [0, 0, 1e-6],
      ]),
    ).toBe(false);
    expect(
      isTransformationMatrixSingular([
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ]),
    ).toBe(true);
  });

  it("connects exact matrix multiplication to determinant area geometry", async () => {
    const user = userEvent.setup();
    render(<TransformationLab />);

    expect(
      screen.getByRole("heading", {
        name: "Matrix Transformation and Determinant Lab",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Exact rational state")).toBeInTheDocument();
    expect(
      screen.getAllByText(/Orientation preserved; area scale 1/i).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Unit square").length).toBeGreaterThan(0);

    await user.click(
      screen.getByRole("button", { name: /Form parallelogram/i }),
    );
    expect(
      screen.getAllByText(/transformed basis vectors form the sides/i).length,
    ).toBeGreaterThan(0);
  });

  it("updates Ax and reports singular dimension collapse", async () => {
    const user = userEvent.setup();
    render(<TransformationLab />);

    await user.click(screen.getByRole("button", { name: /^Explore/i }));
    const lowerRight = screen.getByLabelText("Matrix row 2 column 2");
    await user.clear(lowerRight);
    await user.type(lowerRight, "0");

    expect(screen.getAllByText(/Singular: rank 1/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/current input \(2, 1\) maps to \(3, 0\)/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/A⁻¹ unavailable:/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/operatorname\{rank\}\(A\)=1/i),
    ).toBeInTheDocument();
  });

  it("exposes an exact inverse and keeps comparison overlays separate", async () => {
    const user = userEvent.setup();
    render(<TransformationLab />);

    expect(screen.getByLabelText("Exact inverse matrix")).toBeInTheDocument();
    expect(screen.getByLabelText("Matrix row 1 column 2")).toHaveValue("1");

    await user.click(screen.getByRole("button", { name: /Collapse to zero/i }));
    expect(screen.getByLabelText("Matrix row 1 column 2")).toHaveValue("1");
    expect(
      screen.getByText(/Overlay: Singular comparison B/i),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/editable matrix A stays unchanged/i).length,
    ).toBeGreaterThan(0);
  });

  it("reports approximate and invalid inputs without inventing exact output", async () => {
    const user = userEvent.setup();
    render(<TransformationLab />);

    await user.click(screen.getByRole("button", { name: /^Explore/i }));
    const upperLeft = screen.getByLabelText("Matrix row 1 column 1");
    await user.clear(upperLeft);
    await user.type(upperLeft, "sqrt(2)");
    expect(upperLeft).toHaveValue("sqrt(2)");
    expect(document.querySelector(".input-status")?.textContent).toBe(
      "Approximate expression state",
    );
    const details = screen.getByLabelText("Approximation details");
    expect(details).toHaveTextContent("Matrix A row 1, column 1");
    expect(details).toHaveTextContent("sqrt (function, character 1)");
    expect(details).toHaveTextContent("finite floating-point precision");
    expect(
      screen.getByLabelText("Approximate inverse matrix"),
    ).toBeInTheDocument();

    await user.clear(upperLeft);
    await user.type(upperLeft, "x");
    expect(document.querySelectorAll('[role="alert"]').length).toBeGreaterThan(
      0,
    );
    expect(
      screen.queryByLabelText("Approximate inverse matrix"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Approximation details"),
    ).not.toBeInTheDocument();
  });

  it("preserves edits across modes and reset restores the shear example", async () => {
    const user = userEvent.setup();
    render(<TransformationLab />);

    await user.click(screen.getByRole("button", { name: /^Explore/i }));
    const upperRight = screen.getByLabelText("Matrix row 1 column 2");
    await user.clear(upperRight);
    await user.type(upperRight, "3");
    expect(upperRight).toHaveValue("3");

    await user.click(screen.getByRole("button", { name: /^Explain/i }));
    expect(screen.getByLabelText("Matrix row 1 column 2")).toHaveValue("3");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByLabelText("Matrix row 1 column 2")).toHaveValue("1");
  });

  it("distinguishes negative determinant from physical area and supports 3D volume", async () => {
    const user = userEvent.setup();
    render(<TransformationLab />);

    await user.click(
      screen.getByRole("button", { name: "Negative determinant" }),
    );
    expect(
      screen.getAllByText(/Orientation reversed; area scale 2/i).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(/physical area scales by 2/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "3D scaling" }));
    expect(screen.getByTestId("transformation-scene-3d")).toBeInTheDocument();
    expect(screen.getAllByText("Unit cube").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Orientation preserved; volume scale 1/i).length,
    ).toBeGreaterThan(0);

    await user.click(
      screen.getByRole("button", { name: "3D singular transformation" }),
    );
    expect(screen.getAllByText(/Singular: rank 2/i).length).toBeGreaterThan(0);

    await user.click(
      screen.getByRole("button", { name: /Collapse dimension/i }),
    );
    expect(screen.getByTestId("transformation-scene-3d")).toHaveAttribute(
      "data-plane-patches",
      "1",
    );
  });

  it("checks invertibility and copies the current share link", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<TransformationLab />);

    await user.click(screen.getByRole("radio", { name: "No" }));
    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(
      screen.getByText(/Correct—your answer matches the algebra and geometry/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    expect(writeText.mock.calls[0][0]).toContain(
      "/learn/transformations?example=",
    );
    expect(
      screen.getByText("Share link copied to the clipboard."),
    ).toBeInTheDocument();
  });
});
