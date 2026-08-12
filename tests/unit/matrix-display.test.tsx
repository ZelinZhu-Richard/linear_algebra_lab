import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MatrixDisplay } from "@/components/matrices/MatrixDisplay";

describe("MatrixDisplay", () => {
  it("exposes every entry and structural annotation as an accessible description", () => {
    render(
      <MatrixDisplay
        matrix={[
          ["1", "0", "2"],
          ["0", "0", "1"],
        ]}
        label="Reduced row echelon form"
        pivots={[{ row: 0, column: 0 }]}
        augmentedColumn={2}
        contradictionRows={[1]}
      />,
    );

    expect(
      screen.getByRole("img", { name: "Reduced row echelon form" }),
    ).toHaveAccessibleDescription(
      "2 by 3 matrix. row 1: 1, 0, 2; row 2: 0, 0, 1. Pivots at row 1, column 1. Augmented divider before column 3. Contradiction row: 2.",
    );
  });
});
