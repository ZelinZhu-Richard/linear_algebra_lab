import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { APP_ROUTES } from "./app-routes";
import { gotoAppRoute } from "./test-helpers";

test.setTimeout(60_000);

for (const route of APP_ROUTES) {
  test(`${route.label} has no automated WCAG A/AA violations`, async ({
    page,
  }) => {
    await gotoAppRoute(page, route);
    if (route.path === "/guide/math-input") {
      await expect(
        page.getByRole("group", {
          name: "Interactive mathematical expression sandbox",
        }),
      ).toBeVisible();
    }
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violations = results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.map((node) => node.target),
    }));

    expect(
      violations,
      `axe violations on ${route.path}:\n${JSON.stringify(violations, null, 2)}`,
    ).toEqual([]);
  });
}

test("system reduced-motion preference is reflected in controls and CSS", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const vectorRoute = APP_ROUTES.find(({ path }) => path === "/learn/vectors")!;
  await gotoAppRoute(page, vectorRoute);

  await expect(page.getByLabel("Reduced motion")).toBeChecked();
  const transitionDurations = await page
    .getByRole("button", { name: /^Explore/ })
    .evaluate((element) => getComputedStyle(element).transitionDuration);
  const longestDuration = Math.max(
    ...transitionDurations
      .split(",")
      .map((duration) => Number.parseFloat(duration) || 0),
  );
  expect(longestDuration).toBeLessThanOrEqual(0.001);
});

test("user reduced-motion preference persists across navigation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const vectorRoute = APP_ROUTES.find(({ path }) => path === "/learn/vectors")!;
  const rankRoute = APP_ROUTES.find(
    ({ path }) => path === "/learn/rank-and-pivots",
  )!;
  await gotoAppRoute(page, vectorRoute);
  await page.getByLabel("Reduced motion").check();
  await expect(page.getByLabel("Reduced motion")).toBeChecked();
  await gotoAppRoute(page, rankRoute);
  await expect(page.getByLabel("Reduced motion")).toBeChecked();
});
