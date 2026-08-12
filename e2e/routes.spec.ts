import { expect, test, type Page } from "@playwright/test";

import { APP_ROUTES, type AppRoutePath } from "./app-routes";
import { gotoAppRoute } from "./test-helpers";

const defaultAssertions: Record<AppRoutePath, (page: Page) => Promise<void>> = {
  "/": async (page) => {
    await expect(
      page.getByRole("link", { name: "Start with vectors" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^Show checkpoint \d+:/ }),
    ).toHaveCount(10);
  },
  "/guide/math-input": async (page) => {
    await expect(
      page.getByRole("textbox", { name: "Expression", exact: true }),
    ).toHaveValue("sqrt(2) + 1/3");
    await expect(page.getByRole("status").first()).toContainText("Approximate");
  },
  "/learn/vectors": async (page) => {
    await expect(
      page.getByRole("button", { name: "2D", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    const firstVectorX = page.getByRole("textbox", {
      name: "v₁ x component",
      exact: true,
    });
    await expect(firstVectorX).toHaveValue("1");
    await expect(
      page.getByRole("textbox", { name: "Coefficient c1", exact: true }),
    ).toHaveValue("2");
    await expect(firstVectorX).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Target linear combination" }),
    ).toHaveClass(/active/);
  },
  "/learn/transformations": async (page) => {
    await expect(
      page.getByRole("button", { name: "2D", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    const matrixEntry = page.getByRole("textbox", {
      name: "Matrix row 1 column 2",
      exact: true,
    });
    await expect(matrixEntry).toHaveValue("1");
    await expect(matrixEntry).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Horizontal shear" }),
    ).toHaveClass(/active/);
  },
  "/learn/elimination": async (page) => {
    await expect(
      page.getByRole("combobox", { name: "Equations", exact: true }),
    ).toHaveValue("2");
    await expect(
      page.getByRole("combobox", { name: "Variables", exact: true }),
    ).toHaveValue("2");
    await expect(
      page.getByRole("textbox", {
        name: "Augmented matrix, row 1, column 3",
        exact: true,
      }),
    ).toHaveValue("5");
    await expect(
      page.getByText("Unique solution: x = (2, 3).", { exact: true }),
    ).toBeVisible();
  },
  "/learn/rank-and-pivots": async (page) => {
    await expect(
      page.getByRole("combobox", { name: "Rows", exact: true }),
    ).toHaveValue("2");
    await expect(
      page.getByRole("combobox", { name: "Columns", exact: true }),
    ).toHaveValue("3");
    await expect(
      page.getByRole("textbox", {
        name: "Matrix A, row 2, column 3",
        exact: true,
      }),
    ).toHaveValue("3");
    await expect(
      page.getByRole("button", { name: "Wide, full row rank" }),
    ).toHaveClass(/active/);
    await expect(page.locator(".matrix-stage p")).toContainText(
      "Rank 2; nullity 1; pivot columns 1, 2",
    );
  },
  "/learn/span-basis-independence": async (page) => {
    await expect(
      page.getByRole("button", { name: "R²", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("combobox", { name: "Number of vectors", exact: true }),
    ).toHaveValue("2");
    await expect(
      page.getByRole("checkbox", {
        name: "Test whether b belongs to the span",
        exact: true,
      }),
    ).toBeChecked();
    await expect(
      page.getByRole("textbox", { name: "Target component 1", exact: true }),
    ).toHaveValue("3");
    await expect(
      page.getByRole("button", { name: "Target inside span" }),
    ).toHaveClass(/active/);
  },
};

for (const route of APP_ROUTES) {
  test(`${route.label} renders its authored default`, async ({ page }) => {
    test.setTimeout(60_000);
    await gotoAppRoute(page, route);
    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Linear Algebra Visual Lab home" }),
    ).toBeVisible();
    await defaultAssertions[route.path](page);
  });
}
