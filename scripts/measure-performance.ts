import {
  chromium,
  devices,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";

const DEFAULT_BASE_URL = "http://127.0.0.1:3100";
const DEFAULT_SAMPLE_COUNT = 5;
const FRAME_SAMPLE_COUNT = 3;
const FRAME_SAMPLE_DURATION_MS = 1_200;
const NAVIGATION_TIMEOUT_MS = 30_000;

const LCP_TARGET_MS = 2_500;
const CLS_TARGET = 0.1;
const INPUT_FEEDBACK_TARGET_MS = 100;

interface HomeSample {
  readonly lcpMs: number;
  readonly cls: number;
}

interface FrameCadenceSample {
  readonly fps: number;
  readonly medianFrameMs: number;
  readonly slowFramePercent: number;
}

interface FrameProfileResult {
  readonly label: string;
  readonly targetDescription: string;
  readonly samples?: readonly FrameCadenceSample[];
  readonly caveat?: string;
}

interface Summary {
  readonly minimum: number;
  readonly median: number;
  readonly maximum: number;
}

type ContextOptions = Parameters<Browser["newContext"]>[0];

function parseBaseURL(): URL {
  const configured = process.env.PERF_BASE_URL ?? DEFAULT_BASE_URL;
  const url = new URL(configured);
  const loopbackHosts = new Set(["127.0.0.1", "localhost", "[::1]"]);

  if (!loopbackHosts.has(url.hostname)) {
    throw new Error(
      "PERF_BASE_URL must be a loopback address (127.0.0.1, localhost, or [::1]).",
    );
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("PERF_BASE_URL must use http: or https:.");
  }
  if (url.username || url.password) {
    throw new Error("PERF_BASE_URL must not contain credentials.");
  }

  url.pathname = `${url.pathname.replace(/\/$/u, "")}/`;
  url.search = "";
  url.hash = "";
  return url;
}

function parseSampleCount(): number {
  const configured = process.env.PERF_SAMPLES;
  if (configured === undefined) return DEFAULT_SAMPLE_COUNT;
  if (!/^\d+$/u.test(configured)) {
    throw new Error("PERF_SAMPLES must be an integer from 3 through 10.");
  }
  const sampleCount = Number(configured);
  if (sampleCount < 3 || sampleCount > 10) {
    throw new Error("PERF_SAMPLES must be an integer from 3 through 10.");
  }
  return sampleCount;
}

function routeURL(baseURL: URL, path: string): URL {
  return new URL(path.replace(/^\//u, ""), baseURL);
}

function summarize(values: readonly number[]): Summary {
  if (values.length === 0) throw new Error("Cannot summarize zero samples.");
  const sorted = [...values].sort((left, right) => left - right);
  const midpoint = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0
      ? (sorted[midpoint - 1] + sorted[midpoint]) / 2
      : sorted[midpoint];
  return {
    minimum: sorted[0],
    median,
    maximum: sorted.at(-1)!,
  };
}

async function confirmServer(baseURL: URL): Promise<void> {
  let response: Response;
  try {
    response = await fetch(baseURL, {
      headers: { accept: "text/html" },
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw new Error(
      `No production server responded at ${baseURL.toString()} Start it separately before running this measurement.`,
      { cause: error },
    );
  }
  if (!response.ok) {
    if (response.status >= 300 && response.status < 400) {
      throw new Error(
        `The loopback server redirected the measurement request (HTTP ${response.status}); redirects are not followed by this local-only harness.`,
      );
    }
    throw new Error(
      `The production server returned HTTP ${response.status} at ${baseURL.toString()}.`,
    );
  }
}

async function createLoopbackContext(
  browser: Browser,
  baseURL: URL,
  options: ContextOptions,
): Promise<BrowserContext> {
  const context = await browser.newContext({
    ...options,
    serviceWorkers: "block",
  });
  await context.route("**/*", async (route) => {
    const requestURL = new URL(route.request().url());
    if (requestURL.protocol !== "http:" && requestURL.protocol !== "https:") {
      await route.continue();
      return;
    }
    if (requestURL.origin === baseURL.origin) {
      await route.continue();
      return;
    }
    await route.abort("blockedbyclient");
  });
  return context;
}

async function waitForReadyPage(page: Page): Promise<void> {
  await page.locator("h1").first().waitFor({
    state: "visible",
    timeout: NAVIGATION_TIMEOUT_MS,
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
}

async function measureHomeSample(
  browser: Browser,
  baseURL: URL,
  sampleIndex: number,
): Promise<HomeSample> {
  const context = await createLoopbackContext(browser, baseURL, {
    ...devices["iPhone 13"],
    reducedMotion: "no-preference",
  });

  try {
    const page = await context.newPage();
    page.setDefaultTimeout(NAVIGATION_TIMEOUT_MS);
    await page.addInitScript(() => {
      type MetricsWindow = typeof window & {
        __linearAlgebraLabMetrics?: {
          cls: number;
          lcpMs: number | null;
          observers: PerformanceObserver[];
        };
      };
      const metrics = {
        cls: 0,
        lcpMs: null as number | null,
        observers: [] as PerformanceObserver[],
      };
      (window as MetricsWindow).__linearAlgebraLabMetrics = metrics;

      if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const shift = entry as PerformanceEntry & {
              hadRecentInput: boolean;
              value: number;
            };
            if (!shift.hadRecentInput) metrics.cls += shift.value;
          }
        });
        observer.observe({ type: "layout-shift", buffered: true });
        metrics.observers.push(observer);
      }

      if (
        PerformanceObserver.supportedEntryTypes.includes(
          "largest-contentful-paint",
        )
      ) {
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const latest = entries.at(-1);
          if (latest) metrics.lcpMs = latest.startTime;
        });
        observer.observe({ type: "largest-contentful-paint", buffered: true });
        metrics.observers.push(observer);
      }
    });

    const session = await context.newCDPSession(page);
    await session.send("Network.enable");
    await session.send("Network.setCacheDisabled", { cacheDisabled: true });

    const url = routeURL(baseURL, `?perf-sample=${sampleIndex + 1}`);
    const response = await page.goto(url.toString(), {
      waitUntil: "load",
      timeout: NAVIGATION_TIMEOUT_MS,
    });
    if (!response?.ok()) {
      throw new Error(
        `Home navigation returned ${response?.status() ?? "no response"}.`,
      );
    }
    await waitForReadyPage(page);
    await page.waitForTimeout(750);

    const metrics = await page.evaluate(() => {
      type MetricsWindow = typeof window & {
        __linearAlgebraLabMetrics?: {
          cls: number;
          lcpMs: number | null;
        };
      };
      return (window as MetricsWindow).__linearAlgebraLabMetrics;
    });
    if (!metrics || metrics.lcpMs === null || metrics.lcpMs <= 0) {
      throw new Error("Chromium did not report a Largest Contentful Paint.");
    }
    if (!Number.isFinite(metrics.cls) || metrics.cls < 0) {
      throw new Error("Chromium reported an invalid Cumulative Layout Shift.");
    }
    return { lcpMs: metrics.lcpMs, cls: metrics.cls };
  } finally {
    await context.close();
  }
}

async function measureInputFeedback(
  browser: Browser,
  baseURL: URL,
  sampleCount: number,
): Promise<readonly number[]> {
  const context = await createLoopbackContext(browser, baseURL, {
    viewport: { width: 1_440, height: 1_000 },
    reducedMotion: "no-preference",
  });

  try {
    const page = await context.newPage();
    page.setDefaultTimeout(NAVIGATION_TIMEOUT_MS);
    const response = await page.goto(
      routeURL(baseURL, "/learn/transformations").toString(),
      { waitUntil: "load", timeout: NAVIGATION_TIMEOUT_MS },
    );
    if (!response?.ok()) {
      throw new Error(
        `Transformation navigation returned ${response?.status() ?? "no response"}.`,
      );
    }
    await waitForReadyPage(page);
    await page.getByRole("button", { name: /^Explore/u }).click();
    const input = page.getByLabel("Matrix row 1 column 1");
    if (!(await input.isEnabled())) {
      throw new Error("The representative transformation input is disabled.");
    }

    const samples: number[] = [];
    for (let index = 0; index < sampleCount; index += 1) {
      await page.waitForTimeout(50);
      const nextValue = JSON.stringify(String(index + 2));
      const duration = await page.evaluate<number>(`
        new Promise((resolve, reject) => {
          const matrixInput = document.querySelector(
            'input[aria-label="Matrix row 1 column 1"]'
          );
          const section = matrixInput?.closest(".control-section");
          const visibleStatus = section?.querySelector('p[role="status"]');
          const valueSetter = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value"
          )?.set;
          if (!matrixInput || !visibleStatus || !valueSetter) {
            reject(new Error("Could not instrument the transformation feedback."));
            return;
          }

          const previousText = visibleStatus.textContent;
          let finished = false;
          let observer;
          const startedAt = performance.now();
          const timeout = window.setTimeout(() => {
            if (finished) return;
            finished = true;
            observer?.disconnect();
            reject(new Error("Visible transformation feedback did not update."));
          }, 2000);
          observer = new MutationObserver(() => {
            if (finished || visibleStatus.textContent === previousText) return;
            requestAnimationFrame(() => requestAnimationFrame(() => {
              if (finished) return;
              finished = true;
              window.clearTimeout(timeout);
              observer.disconnect();
              resolve(performance.now() - startedAt);
            }));
          });
          observer.observe(visibleStatus, {
            characterData: true,
            childList: true,
            subtree: true,
          });

          valueSetter.call(matrixInput, ${nextValue});
          matrixInput.dispatchEvent(
            new Event("input", { bubbles: true, composed: true })
          );
        })
      `);
      samples.push(duration);
    }
    return samples;
  } finally {
    await context.close();
  }
}

async function sampleAnimationCadence(page: Page): Promise<FrameCadenceSample> {
  return page.evaluate<FrameCadenceSample>(`
      new Promise((resolve, reject) => {
        const timestamps = [];
        const timeout = window.setTimeout(
          () => reject(new Error("Animation-frame sampling timed out.")),
          ${FRAME_SAMPLE_DURATION_MS + 5_000},
        );
        const tick = (timestamp) => {
          timestamps.push(timestamp);
          if (
            timestamps.length === 1 ||
            timestamp - timestamps[0] < ${FRAME_SAMPLE_DURATION_MS}
          ) {
            requestAnimationFrame(tick);
            return;
          }

          window.clearTimeout(timeout);
          const intervals = timestamps
            .slice(1)
            .map((value, index) => value - timestamps[index]);
          const elapsed = timestamps.at(-1) - timestamps[0];
          const intervalSummary = [...intervals].sort(
            (left, right) => left - right,
          );
          const medianFrameMs =
            intervalSummary[Math.floor(intervalSummary.length / 2)];
          const slowFrames = intervals.filter(
            (interval) => interval > 34,
          ).length;
          resolve({
            fps: (intervals.length * 1_000) / elapsed,
            medianFrameMs,
            slowFramePercent: (slowFrames / intervals.length) * 100,
          });
        };
        requestAnimationFrame(tick);
      })
    `);
}

async function measure3DProfile(
  browser: Browser,
  baseURL: URL,
  label: string,
  targetDescription: string,
  options: ContextOptions,
): Promise<FrameProfileResult> {
  const context = await createLoopbackContext(browser, baseURL, options);

  try {
    const page = await context.newPage();
    page.setDefaultTimeout(NAVIGATION_TIMEOUT_MS);
    const response = await page.goto(
      routeURL(baseURL, "/learn/transformations").toString(),
      { waitUntil: "load", timeout: NAVIGATION_TIMEOUT_MS },
    );
    if (!response?.ok()) {
      throw new Error(
        `Transformation navigation returned ${response?.status() ?? "no response"}.`,
      );
    }
    await waitForReadyPage(page);
    await page.getByRole("button", { name: "3D scaling", exact: true }).click();
    const canvas = page.locator(".three-canvas canvas").first();
    await canvas.waitFor({ state: "visible", timeout: NAVIGATION_TIMEOUT_MS });
    const hasWebGL = await canvas.evaluate((element) => {
      const canvasElement = element as HTMLCanvasElement;
      return Boolean(
        canvasElement.getContext("webgl2") ?? canvasElement.getContext("webgl"),
      );
    });
    if (!hasWebGL) {
      throw new Error("Chromium did not provide a WebGL context.");
    }

    await page
      .getByRole("button", { name: "Play explanation", exact: true })
      .click();
    await canvas.scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);

    const samples: FrameCadenceSample[] = [];
    for (let index = 0; index < FRAME_SAMPLE_COUNT; index += 1) {
      samples.push(await sampleAnimationCadence(page));
    }
    return { label, targetDescription, samples };
  } catch (error) {
    return {
      label,
      targetDescription,
      caveat: error instanceof Error ? error.message : String(error),
    };
  } finally {
    await context.close();
  }
}

function printSamples(label: string, values: readonly number[], unit: string) {
  console.log(
    `${label}: ${values.map((value) => `${value.toFixed(2)}${unit}`).join(", ")}`,
  );
}

function printReliableGate(
  label: string,
  summary: Summary,
  target: number,
  unit: string,
  decimals: number,
): boolean {
  const passed = summary.median < target;
  console.log(
    `${passed ? "PASS" : "FAIL"} ${label}: median ${summary.median.toFixed(decimals)}${unit} ` +
      `(range ${summary.minimum.toFixed(decimals)}–${summary.maximum.toFixed(decimals)}${unit}; target < ${target}${unit})`,
  );
  return passed;
}

function printFrameProfile(result: FrameProfileResult): void {
  console.log(`\n${result.label} (${result.targetDescription})`);
  if (!result.samples) {
    console.log(
      `UNAVAILABLE: ${result.caveat ?? "No cadence samples were recorded."}`,
    );
    return;
  }
  const fps = summarize(result.samples.map((sample) => sample.fps));
  const frameTime = summarize(
    result.samples.map((sample) => sample.medianFrameMs),
  );
  const slowFrames = summarize(
    result.samples.map((sample) => sample.slowFramePercent),
  );
  printSamples(
    "FPS samples",
    result.samples.map((sample) => sample.fps),
    "",
  );
  console.log(
    `OBSERVED median ${fps.median.toFixed(1)} FPS; median frame interval ${frameTime.median.toFixed(2)}ms; ` +
      `median share over 34ms ${slowFrames.median.toFixed(1)}%.`,
  );
  console.log(
    "Informational only: headless requestAnimationFrame cadence with the WebGL scene visible is a proxy, not a hardware/GPU release gate.",
  );
}

async function main(): Promise<void> {
  const baseURL = parseBaseURL();
  const sampleCount = parseSampleCount();
  await confirmServer(baseURL);

  const browser = await chromium.launch({ headless: true });
  try {
    console.log("Linear Algebra Visual Lab — local production performance lab");
    console.log(`Base URL: ${baseURL.toString()}`);
    console.log(`Browser: Chromium ${browser.version()} (headless)`);
    console.log(
      `Samples: ${sampleCount} reliable-metric runs; ${FRAME_SAMPLE_COUNT} cadence runs per 3D profile.`,
    );
    console.log(
      "Scope: loopback-only. The harness does not start, stop, deploy, or contact an external service.",
    );

    const homeSamples: HomeSample[] = [];
    for (let index = 0; index < sampleCount; index += 1) {
      homeSamples.push(await measureHomeSample(browser, baseURL, index));
    }
    const lcpValues = homeSamples.map((sample) => sample.lcpMs);
    const clsValues = homeSamples.map((sample) => sample.cls);
    console.log(
      "\nHome mobile cold-ish navigation (iPhone 13 viewport; fresh context; HTTP cache disabled; unthrottled loopback)",
    );
    printSamples("LCP samples", lcpValues, "ms");
    printSamples("CLS samples", clsValues, "");
    const lcpPassed = printReliableGate(
      "Largest Contentful Paint",
      summarize(lcpValues),
      LCP_TARGET_MS,
      "ms",
      1,
    );
    const clsPassed = printReliableGate(
      "Cumulative Layout Shift",
      summarize(clsValues),
      CLS_TARGET,
      "",
      4,
    );

    const inputValues = await measureInputFeedback(
      browser,
      baseURL,
      sampleCount,
    );
    console.log(
      "\nTransformation matrix input (input event → determinant status update → two animation frames)",
    );
    printSamples("Latency samples", inputValues, "ms");
    const inputPassed = printReliableGate(
      "Input-to-visible-feedback",
      summarize(inputValues),
      INPUT_FEEDBACK_TARGET_MS,
      "ms",
      1,
    );

    console.log("\n3D scene cadence diagnostics");
    const desktop3D = await measure3DProfile(
      browser,
      baseURL,
      "Desktop",
      "reference target: approximately 60 FPS",
      {
        viewport: { width: 1_440, height: 1_000 },
        reducedMotion: "no-preference",
      },
    );
    printFrameProfile(desktop3D);
    const mobile3D = await measure3DProfile(
      browser,
      baseURL,
      "Reduced-motion mobile",
      "reference floor: 30 FPS",
      {
        ...devices["iPhone 13"],
        reducedMotion: "reduce",
      },
    );
    printFrameProfile(mobile3D);

    const reliableGatesPassed = lcpPassed && clsPassed && inputPassed;
    console.log(
      `\n${reliableGatesPassed ? "PASS" : "FAIL"} local reliable performance gates (median LCP, CLS, and input feedback).`,
    );
    if (!reliableGatesPassed) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

void main().catch((error: unknown) => {
  console.error(
    `Performance measurement could not complete: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
});
