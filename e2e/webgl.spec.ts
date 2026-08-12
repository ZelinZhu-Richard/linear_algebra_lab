import { expect, test } from "@playwright/test";

import { APP_ROUTES } from "./app-routes";
import { gotoAppRoute } from "./test-helpers";

test("3D learning surfaces show controlled fallbacks without WebGL", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    const nativeGetContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      configurable: true,
      value(this: HTMLCanvasElement, contextId: string, ...args: unknown[]) {
        if (contextId === "webgl" || contextId === "webgl2") return null;
        return Reflect.apply(nativeGetContext, this, [contextId, ...args]);
      },
    });
  });

  const cases = [
    [
      "/learn/vectors",
      "Three vectors in 3D",
      "One result from weighted directions",
    ],
    ["/learn/transformations", "3D scaling", "Columns move the basis"],
    [
      "/learn/rank-and-pivots",
      "Tall, full column rank",
      "Rank, pivots, and the fundamental spaces",
    ],
    [
      "/learn/span-basis-independence",
      "Plane-spanning pair in R³",
      "Reachable directions and essential columns",
    ],
  ] as const;

  for (const [path, preset, algebraHeading] of cases) {
    const appRoute = APP_ROUTES.find((candidate) => candidate.path === path)!;
    await gotoAppRoute(page, appRoute);
    await page.getByRole("button", { name: preset, exact: true }).click();
    const fallback = page
      .getByRole("status")
      .filter({ hasText: "3D view is unavailable." });
    await expect(fallback).toBeVisible();
    const fallbackDescription = fallback.locator("p");
    await expect(fallbackDescription).not.toBeEmpty();
    const description = (await fallbackDescription.textContent())?.trim();
    expect(description?.length).toBeGreaterThan(20);
    await expect(page.locator(".three-canvas canvas")).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: algebraHeading }),
    ).toBeVisible();
    await expect(page.locator(".scene-description")).not.toBeEmpty();
  }
});
