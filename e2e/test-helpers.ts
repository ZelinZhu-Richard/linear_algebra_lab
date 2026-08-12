import { expect, type Page } from "@playwright/test";

import type { AppRoute } from "./app-routes";

export async function gotoAppRoute(page: Page, route: AppRoute) {
  const response = await page.goto(route.path, {
    waitUntil: "domcontentloaded",
  });

  expect(
    response,
    `${route.path} should return a document response`,
  ).not.toBeNull();
  expect(
    response?.ok(),
    `${route.path} should return a successful status`,
  ).toBe(true);
  await expect(
    page.getByRole("heading", { level: 1, name: route.heading }),
  ).toBeVisible();
  await page.waitForFunction(() => document.readyState === "complete");
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.waitForFunction(() => {
    const interactive = document.querySelector("button, input, select");
    return (
      interactive !== null &&
      Object.getOwnPropertyNames(interactive).some(
        (property) =>
          property.startsWith("__reactProps$") ||
          property.startsWith("__reactFiber$"),
      )
    );
  });
}

export async function settleScreenshot(page: Page) {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-delay: 0s !important;
        animation-duration: 0s !important;
        caret-color: transparent !important;
        scroll-behavior: auto !important;
        transition-delay: 0s !important;
        transition-duration: 0s !important;
      }
      .app-header {
        position: static !important;
      }
    `,
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );
  });
  const canvas = page.locator(".three-canvas canvas").first();
  if ((await canvas.count()) > 0) {
    await expect
      .poll(async () => Number(await canvas.getAttribute("height")), {
        message: "the lazy 3D canvas should finish its responsive resize",
      })
      .toBeGreaterThanOrEqual(500);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  }
}

export function expectNoDocumentOverflow(page: Page) {
  return expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
}
