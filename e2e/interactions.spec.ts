import { expect, test } from "@playwright/test";

import { APP_ROUTES } from "./app-routes";
import { gotoAppRoute } from "./test-helpers";

const route = (path: (typeof APP_ROUTES)[number]["path"]) => {
  const match = APP_ROUTES.find((candidate) => candidate.path === path);
  if (!match) throw new Error(`Missing route fixture for ${path}`);
  return match;
};

const encodeTestExample = (module: string, input: unknown): string =>
  Buffer.from(JSON.stringify({ version: 1, module, input }), "utf8")
    .toString("base64url")
    .replace(/=+$/u, "");

test("vector mode switching preserves edits; presets and reset restore authored state", async ({
  page,
}) => {
  await gotoAppRoute(page, route("/learn/vectors"));

  const explain = page.getByRole("button", { name: /^Explain/ });
  const explore = page.getByRole("button", { name: /^Explore/ });
  await explore.click();
  const xComponent = page.getByLabel("v₁ x component");
  await expect(xComponent).toBeEnabled();
  await xComponent.fill("7");
  await explain.click();
  await expect(xComponent).toHaveValue("7");
  await expect(xComponent).toBeDisabled();

  await page.getByRole("button", { name: "Standard basis" }).click();
  await expect(page.getByLabel("e₁ x component")).toHaveValue("1");
  await expect(
    page.getByRole("button", { name: "Standard basis" }),
  ).toHaveClass(/active/);

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(explain).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("v₁ x component")).toHaveValue("1");
  await expect(
    page.getByRole("button", { name: "Target linear combination" }),
  ).toHaveClass(/active/);
});

test("transformation mode switching preserves matrix edits and reset", async ({
  page,
}) => {
  await gotoAppRoute(page, route("/learn/transformations"));

  const explain = page.getByRole("button", { name: /^Explain/ });
  await page.getByRole("button", { name: /^Explore/ }).click();
  const matrixEntry = page.getByLabel("Matrix row 1 column 1");
  await matrixEntry.fill("5");
  await explain.click();
  await expect(matrixEntry).toHaveValue("5");
  await expect(matrixEntry).toBeDisabled();

  await page
    .getByRole("button", { name: "Negative determinant", exact: true })
    .click();
  await expect(page.getByLabel("Matrix row 2 column 2")).toHaveValue("-1");
  await expect(
    page.getByRole("button", { name: "Negative determinant", exact: true }),
  ).toHaveClass(/active/);

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(explain).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Matrix row 1 column 2")).toHaveValue("1");
  await expect(
    page.getByRole("button", { name: "Horizontal shear" }),
  ).toHaveClass(/active/);
});

test("elimination preserves edited equations across modes and resets its preset", async ({
  page,
}) => {
  await gotoAppRoute(page, route("/learn/elimination"));

  const explain = page.getByRole("button", { name: /^Explain/ });
  await page.getByRole("button", { name: /^Explore/ }).click();
  const firstCell = page.getByLabel("Augmented matrix, row 1, column 1");
  await firstCell.fill("9");
  await explain.click();
  await expect(firstCell).toHaveValue("9");

  await page
    .getByRole("button", { name: "No solution", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "No solution" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(explain).toHaveAttribute("aria-pressed", "true");
  await expect(firstCell).toHaveValue("1");
  await expect(
    page.getByLabel("Augmented matrix, row 1, column 3"),
  ).toHaveValue("5");
});

test("rank preserves edits across modes and restores shape, seed, and preset", async ({
  page,
}) => {
  await gotoAppRoute(page, route("/learn/rank-and-pivots"));

  const explain = page.getByRole("button", { name: /^Explain/ });
  await page.getByRole("button", { name: /^Explore/ }).click();
  const firstCell = page.getByLabel("Matrix A, row 1, column 1");
  await firstCell.fill("7");
  await explain.click();
  await expect(firstCell).toHaveValue("7");

  await page.getByRole("button", { name: "Wide, rank deficient" }).click();
  await expect(
    page.getByRole("button", { name: "Wide, rank deficient" }),
  ).toHaveClass(/active/);
  await expect(page.locator(".matrix-stage p")).toContainText(
    "Rank 1; nullity 2",
  );

  await page.getByLabel("Random seed").fill("912");
  await page.getByRole("button", { name: "Generate matrix" }).click();
  await expect(
    page.getByRole("button", { name: "Wide, rank deficient" }),
  ).not.toHaveClass(/active/);

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(explain).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("combobox", { name: "Rows", exact: true }),
  ).toHaveValue("2");
  await expect(
    page.getByRole("combobox", { name: "Columns", exact: true }),
  ).toHaveValue("3");
  await expect(
    page.getByRole("spinbutton", { name: "Random seed", exact: true }),
  ).toHaveValue("347");
  await expect(
    page.getByRole("button", { name: "Wide, full row rank", exact: true }),
  ).toHaveClass(/active/);
});

test("span preserves edits across modes and resets membership state", async ({
  page,
}) => {
  await gotoAppRoute(page, route("/learn/span-basis-independence"));

  const explain = page.getByRole("button", { name: /^Explain/ });
  await page.getByRole("button", { name: /^Explore/ }).click();
  const firstCell = page.getByLabel("Vector columns, row 1, column 1");
  await firstCell.fill("7");
  await explain.click();
  await expect(firstCell).toHaveValue("7");

  await page.getByRole("button", { name: "Collinear pair in R²" }).click();
  await expect(
    page.getByRole("button", { name: "Collinear pair in R²" }),
  ).toHaveClass(/active/);
  await expect(
    page.getByLabel("Test whether b belongs to the span"),
  ).not.toBeChecked();

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(explain).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "R²", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByLabel("Test whether b belongs to the span"),
  ).toBeChecked();
  await expect(page.getByLabel("Target component 1")).toHaveValue("3");
});

test("timeline supports buttons, scrubbing, speed, and keyboard shortcuts", async ({
  page,
}) => {
  await gotoAppRoute(page, route("/learn/vectors"));

  const checkpointList = page.locator(".checkpoint-list");
  const activeCheckpoint = checkpointList.locator("button.active");
  await expect(activeCheckpoint).toContainText("01");
  await page.getByRole("button", { name: "Next checkpoint" }).click();
  await expect(activeCheckpoint).toContainText("02");
  await page.getByRole("button", { name: "Previous checkpoint" }).click();
  await expect(activeCheckpoint).toContainText("01");
  await page.getByRole("button", { name: "Last checkpoint" }).click();
  await expect(checkpointList.getByRole("button").last()).toHaveClass(/active/);
  await page.getByRole("button", { name: "First checkpoint" }).click();

  const slider = page.getByRole("slider", { name: "Timeline position" });
  const maximum = Number(await slider.getAttribute("max"));
  await slider.fill(String(maximum / 2));
  await expect(slider).not.toHaveValue("0");
  await page.getByRole("combobox", { name: "Speed" }).selectOption("2");
  await expect(page.getByRole("combobox", { name: "Speed" })).toHaveValue("2");

  await page.getByRole("button", { name: "Play explanation" }).click();
  await expect(
    page.getByRole("button", { name: "Pause explanation" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pause explanation" }).click();
  await page.evaluate(() =>
    (document.activeElement as HTMLElement | null)?.blur(),
  );
  await page.keyboard.press("r");
  await expect(activeCheckpoint).toContainText("01");
  await page.keyboard.press("ArrowRight");
  await expect(activeCheckpoint).toContainText("02");
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: "Pause explanation" }),
  ).toBeVisible();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: "Play explanation" }),
  ).toBeVisible();
});

const quickChecks = [
  ["/learn/vectors", "Opposite directions", /Correct/],
  ["/learn/transformations", "No", /Correct/],
  ["/learn/elimination", "No solution", /Correct/],
  ["/learn/rank-and-pivots", "No", /Correct/],
  [
    "/learn/span-basis-independence",
    "No; they are independent but do not span R³",
    /Correct/,
  ],
] as const;

for (const [path, correctAnswer, feedback] of quickChecks) {
  test(`${path} accepts its deterministic quick-check answer`, async ({
    page,
  }) => {
    await gotoAppRoute(page, route(path));
    const card = page.locator("section[data-practice-check-id]");
    await card.getByRole("radio", { name: correctAnswer, exact: true }).click();
    await card.getByRole("button", { name: "Check answer" }).click();
    await expect(card.getByRole("status")).toContainText(feedback);
  });
}

test("practice reset, deterministic next question, and exact semantic grading", async ({
  page,
}) => {
  await gotoAppRoute(page, route("/learn/vectors"));
  const card = page.locator("section[data-practice-check-id]");
  await expect(card).toHaveAttribute(
    "data-practice-check-id",
    "vectors-same-direction",
  );

  const choice = card.getByRole("radio", { name: "Opposite directions" });
  await choice.check();
  const hint = card.getByRole("button", { name: "Hint", exact: true });
  await expect(hint).toHaveAttribute("aria-expanded", "false");
  await hint.click();
  await expect(hint).toHaveAttribute("aria-expanded", "true");
  await expect(card.getByRole("note")).toBeVisible();
  await card.getByRole("button", { name: "Reset answer" }).click();
  await expect(choice).not.toBeChecked();
  await expect(hint).toHaveAttribute("aria-expanded", "false");
  await expect(card.getByRole("note")).toHaveCount(0);

  await card.getByRole("button", { name: "New question" }).click();
  await expect(card).toHaveAttribute(
    "data-practice-check-id",
    "vectors-identify-component",
  );
  const exactAnswer = card.getByLabel("Exact answer");
  await exactAnswer.fill("not a scalar");
  await exactAnswer.press("Enter");
  await expect(card.getByRole("status")).toContainText(
    "Check the answer format.",
  );
  await card.getByRole("button", { name: "Reset answer" }).click();
  await expect(exactAnswer).toHaveValue("");
  await expect(card.getByRole("status")).toHaveCount(0);
  await exactAnswer.fill("10/2");
  await exactAnswer.press("Enter");
  await expect(card.getByRole("status")).toContainText(/Correct/);
});

test("matrix editor supports structured paste and vertical keyboard navigation", async ({
  page,
  context,
}) => {
  await gotoAppRoute(page, route("/learn/elimination"));
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: new URL(page.url()).origin,
  });
  await page.evaluate(() => navigator.clipboard.writeText("1 2 | 5\n3 -1 | 4"));

  const editor = page.getByRole("group", { name: "Augmented matrix" });
  const firstCell = editor.getByLabel("Augmented matrix, row 1, column 1");
  await firstCell.focus();
  await page.keyboard.press("ControlOrMeta+V");

  await expect(firstCell).toHaveValue("1");
  await expect(
    editor.getByLabel("Augmented matrix, row 1, column 2"),
  ).toHaveValue("2");
  await expect(
    editor.getByLabel("Augmented matrix, row 1, column 3"),
  ).toHaveValue("5");
  await expect(
    editor.getByLabel("Augmented matrix, row 2, column 1"),
  ).toHaveValue("3");
  const pasteStatusId = await firstCell.getAttribute("aria-describedby");
  expect(pasteStatusId).not.toBeNull();
  await expect(page.locator(`[id="${pasteStatusId}"]`)).toHaveText(
    "Pasted 6 entries.",
  );

  await firstCell.press("ArrowDown");
  const lowerCell = editor.getByLabel("Augmented matrix, row 2, column 1");
  await expect(lowerCell).toBeFocused();
  await lowerCell.press("ArrowUp");
  await expect(firstCell).toBeFocused();
  await firstCell.press("Enter");
  await expect(lowerCell).toBeFocused();
});

test("fullscreen visualization traps focus and Escape restores its opener", async ({
  page,
}) => {
  await gotoAppRoute(page, route("/learn/vectors"));
  await page.getByRole("button", { name: /^Explore/ }).click();
  const open = page.getByRole("button", {
    name: "Open fullscreen visualization",
  });
  await open.click();

  const dialog = page.getByRole("dialog", {
    name: "Fullscreen interactive visualization",
  });
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .toBe("hidden");
  const exit = dialog.getByRole("button", {
    name: "Exit fullscreen visualization",
  });
  const lastVectorHandle = dialog
    .getByRole("button", { name: /^Move / })
    .last();
  await expect(exit).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(lastVectorHandle).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(exit).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Interactive visualization" }),
  ).toBeVisible();
  await expect(open).toBeFocused();
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .toBe("");
});

test("symbol palette inserts at the cursor, traps focus, and restores focus", async ({
  page,
}) => {
  await gotoAppRoute(page, route("/guide/math-input"));
  const input = page.getByRole("textbox", {
    name: "Expression",
    exact: true,
  });
  await input.fill("12");
  await input.focus();
  await input.evaluate((element) => {
    (element as HTMLInputElement).setSelectionRange(1, 1);
  });

  await page.keyboard.press("Control+K");
  const dialog = page.getByRole("dialog", { name: "Insert a symbol" });
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole("button", { name: "Close symbol palette" });
  await expect(close).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(
    dialog.getByRole("link", { name: "How to type math" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();

  await dialog.getByRole("button", { name: "Insert pi" }).click();
  await expect(input).toHaveValue("1pi2");
  await expect(dialog).toBeHidden();
  await expect(input).toBeFocused();
});

test("the skip link is first in keyboard order", async ({ page }) => {
  await gotoAppRoute(page, route("/"));
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to lesson" });
  await expect(skipLink).toBeFocused();
  await skipLink.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
  await expect(page.locator("main#main-content")).toBeVisible();
});

test("shared URLs hydrate canonical rank, span, and elimination inputs without errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  const examples = [
    {
      path: "/learn/rank-and-pivots",
      module: "rank",
      input: { values: [["5"]], seed: 91 },
      label: "Matrix A, row 1, column 1",
      value: "5",
    },
    {
      path: "/learn/span-basis-independence",
      module: "span",
      input: {
        dimension: 2,
        values: [
          ["2", "0"],
          ["0", "3"],
        ],
        targetEnabled: true,
        target: ["4", "6", "0"],
        seed: 17,
      },
      label: "Vector columns, row 1, column 1",
      value: "2",
    },
    {
      path: "/learn/elimination",
      module: "elimination",
      input: {
        values: [
          ["1/2", "1", "3"],
          ["0", "2", "4"],
        ],
      },
      label: "Augmented matrix, row 1, column 1",
      value: "1/2",
    },
  ] as const;

  for (const example of examples) {
    const payload = encodeTestExample(example.module, example.input);
    const response = await page.goto(
      `${example.path}?example=${encodeURIComponent(payload)}`,
      { waitUntil: "domcontentloaded" },
    );
    expect(response?.ok(), `${example.path} should load`).toBe(true);
    await expect(page.getByLabel(example.label)).toHaveValue(example.value);
    await expect(page.getByText("Loaded the shared example.")).toBeVisible();
  }

  expect(errors).toEqual([]);
});
