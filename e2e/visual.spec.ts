import { expect, test } from "@playwright/test";

import { APP_ROUTES } from "./app-routes";
import { gotoAppRoute, settleScreenshot } from "./test-helpers";

const route = (path: (typeof APP_ROUTES)[number]["path"]) =>
  APP_ROUTES.find((candidate) => candidate.path === path)!;

test.describe("stable key-state screenshots", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "The baseline matrix uses a single controlled Chromium project.",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("vector addition", async ({ page }) => {
    await gotoAppRoute(page, route("/learn/vectors"));
    await page
      .getByRole("button", { name: "Parallelogram addition", exact: true })
      .click();
    await page.getByRole("button", { name: /^Explore/ }).click();
    await settleScreenshot(page);
    await expect(
      page.getByRole("region", { name: "Interactive visualization" }),
    ).toHaveScreenshot("vector-addition.png", { animations: "disabled" });
  });

  test("2D matrix transformation", async ({ page }) => {
    await gotoAppRoute(page, route("/learn/transformations"));
    await page.getByRole("button", { name: /^Explore/ }).click();
    await settleScreenshot(page);
    await expect(
      page.getByRole("region", { name: "Interactive visualization" }),
    ).toHaveScreenshot("matrix-transformation-2d.png", {
      animations: "disabled",
    });
  });

  test("determinant area", async ({ page }) => {
    await gotoAppRoute(page, route("/learn/transformations"));
    await page
      .getByRole("button", { name: "Negative determinant", exact: true })
      .click();
    await page
      .getByRole("button", { name: /^07\s+Negative determinant$/ })
      .click();
    await settleScreenshot(page);
    await expect(
      page.getByRole("region", { name: "Interactive visualization" }),
    ).toHaveScreenshot("determinant-area.png", { animations: "disabled" });
  });

  test("3D determinant volume", async ({ page }) => {
    test.slow();
    await gotoAppRoute(page, route("/learn/transformations"));
    await page.getByRole("button", { name: "3D scaling", exact: true }).click();
    await page.getByRole("button", { name: /^04\s+Reveal volume$/ }).click();
    await expect(page.locator(".three-canvas canvas")).toBeVisible();
    await page
      .getByRole("button", { name: "Open fullscreen visualization" })
      .click();
    const fullscreen = page.getByRole("dialog", {
      name: "Fullscreen interactive visualization",
    });
    await expect(fullscreen).toBeVisible();
    await settleScreenshot(page);
    await expect(fullscreen).toHaveScreenshot("determinant-volume-3d.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.01,
    });
  });

  test("elimination pivot step", async ({ page }) => {
    await gotoAppRoute(page, route("/learn/elimination"));
    await page.getByRole("button", { name: "Next checkpoint" }).click();
    await settleScreenshot(page);
    await expect(
      page.getByRole("region", { name: "Interactive visualization" }),
    ).toHaveScreenshot("elimination-pivot-step.png", {
      animations: "disabled",
    });
  });

  test("rank and pivots", async ({ page }) => {
    await gotoAppRoute(page, route("/learn/rank-and-pivots"));
    await page
      .getByRole("combobox", { name: "Rank storyboard" })
      .selectOption({ label: "Original Matrix to RREF" });
    await page.getByRole("button", { name: "Last checkpoint" }).click();
    await settleScreenshot(page);
    await expect(
      page.getByRole("region", { name: "Interactive visualization" }),
    ).toHaveScreenshot("rank-and-pivots.png", { animations: "disabled" });
  });

  test("span plane in 3D", async ({ page }) => {
    test.slow();
    await gotoAppRoute(page, route("/learn/span-basis-independence"));
    await page
      .getByRole("button", {
        name: "Plane-spanning pair in R³",
        exact: true,
      })
      .click();
    await page
      .getByRole("combobox", { name: "Span storyboard" })
      .selectOption({ label: "Span of Two Vectors in 3D" });
    await page.getByRole("button", { name: "Last checkpoint" }).click();
    await expect(page.locator(".three-canvas canvas")).toBeVisible();
    await page
      .getByRole("button", { name: "Open fullscreen visualization" })
      .click();
    const fullscreen = page.getByRole("dialog", {
      name: "Fullscreen interactive visualization",
    });
    await expect(fullscreen).toBeVisible();
    await settleScreenshot(page);
    await expect(fullscreen).toHaveScreenshot("span-plane-3d.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.01,
    });
  });

  test("mobile symbol keyboard", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoAppRoute(page, route("/guide/math-input"));
    await page
      .getByRole("textbox", { name: "Expression", exact: true })
      .focus();
    await page.getByRole("button", { name: "Symbols" }).click();
    await expect(
      page.getByRole("dialog", { name: "Insert a symbol" }),
    ).toBeVisible();
    await settleScreenshot(page);
    await expect(page).toHaveScreenshot("mobile-symbol-keyboard.png", {
      animations: "disabled",
    });
  });
});
