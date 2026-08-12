import { expect, test } from "@playwright/test";

import { APP_ROUTES } from "./app-routes";
import { expectNoDocumentOverflow, gotoAppRoute } from "./test-helpers";

const rankRoute = APP_ROUTES.find(
  ({ path }) => path === "/learn/rank-and-pivots",
)!;

const viewports = [
  { label: "large desktop", width: 1440, height: 900, stacked: false },
  { label: "laptop", width: 1024, height: 768, stacked: false },
  { label: "tablet", width: 768, height: 1024, stacked: true },
  { label: "mobile portrait", width: 390, height: 844, stacked: true },
] as const;

test.describe("responsive layout", () => {
  test.beforeEach(({ page }, testInfo) => {
    void page;
    test.skip(
      testInfo.project.name !== "desktop",
      "Explicit viewport coverage runs once from the desktop project.",
    );
  });

  for (const viewport of viewports) {
    test(`${viewport.label} ${viewport.width}px layout keeps the workbench usable`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await gotoAppRoute(page, rankRoute);
      await expectNoDocumentOverflow(page);

      const controls = page.getByRole("complementary", {
        name: "Mathematical controls",
      });
      const visual = page.getByRole("region", {
        name: "Interactive visualization",
      });
      const controlsBox = await controls.boundingBox();
      const visualBox = await visual.boundingBox();
      expect(controlsBox).not.toBeNull();
      expect(visualBox).not.toBeNull();

      if (viewport.stacked) {
        expect(visualBox!.y).toBeGreaterThan(
          controlsBox!.y + controlsBox!.height - 1,
        );
        const menu = page.getByRole("button", {
          name: "Toggle module navigation",
        });
        await expect(menu).toBeVisible();
        await expect(menu).toHaveAttribute("aria-expanded", "false");
        await menu.click();
        await expect(menu).toHaveAttribute("aria-expanded", "true");
        await expect
          .poll(() =>
            page
              .getByRole("complementary", { name: "Learning pathway" })
              .evaluate((element) => getComputedStyle(element).opacity),
          )
          .toBe("1");
      } else {
        expect(visualBox!.x).toBeGreaterThan(
          controlsBox!.x + controlsBox!.width - 1,
        );
        await expect(
          page.getByRole("button", { name: "Toggle module navigation" }),
        ).toBeHidden();
      }
    });
  }

  test("all seven routes avoid document-level overflow at 390px", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const appRoute of APP_ROUTES) {
      await gotoAppRoute(page, appRoute);
      await expectNoDocumentOverflow(page);
    }
  });

  test("closed mobile navigation is skipped in tab order and Escape restores the menu button", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoAppRoute(page, rankRoute);

    const menu = page.getByRole("button", {
      name: "Toggle module navigation",
    });
    const sidebar = page.locator("#module-navigation");
    await expect(sidebar).toBeHidden();
    await menu.focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Share" })).toBeFocused();

    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(sidebar).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(sidebar.getByRole("link", { name: "Vectors" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(sidebar).toBeHidden();
    await expect(menu).toBeFocused();
  });
});
