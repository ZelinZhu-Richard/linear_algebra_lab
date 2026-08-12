import { APP_ROUTES } from "../e2e/app-routes";

const configuredBaseURL = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3100";
const baseURL = new URL(configuredBaseURL);

if (baseURL.protocol !== "http:" && baseURL.protocol !== "https:") {
  throw new Error("SMOKE_BASE_URL must use http: or https:.");
}
if (baseURL.username || baseURL.password) {
  throw new Error("SMOKE_BASE_URL must not contain credentials.");
}

baseURL.pathname = `${baseURL.pathname.replace(/\/$/u, "")}/`;
baseURL.search = "";
baseURL.hash = "";

interface SmokeResult {
  readonly label: string;
  readonly url: string;
  readonly status?: number;
  readonly elapsedMs: number;
  readonly error?: string;
}

async function checkRoute(
  route: (typeof APP_ROUTES)[number],
): Promise<SmokeResult> {
  const url = new URL(route.path.replace(/^\//u, ""), baseURL);
  const startedAt = performance.now();

  try {
    const response = await fetch(url, {
      headers: { accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
    });
    const elapsedMs = Math.round(performance.now() - startedAt);
    const contentType = response.headers.get("content-type") ?? "";
    const body = await response.text();

    if (!response.ok) {
      return {
        label: route.label,
        url: url.toString(),
        status: response.status,
        elapsedMs,
        error: `HTTP ${response.status}`,
      };
    }
    if (!contentType.toLowerCase().includes("text/html")) {
      return {
        label: route.label,
        url: url.toString(),
        status: response.status,
        elapsedMs,
        error: `expected text/html, received ${contentType || "no content type"}`,
      };
    }
    if (!body.includes(route.smokeMarker)) {
      return {
        label: route.label,
        url: url.toString(),
        status: response.status,
        elapsedMs,
        error: `missing rendered marker ${JSON.stringify(route.smokeMarker)}`,
      };
    }
    if (
      /Internal Server Error|Application error|This page could not be found/iu.test(
        body,
      )
    ) {
      return {
        label: route.label,
        url: url.toString(),
        status: response.status,
        elapsedMs,
        error: "response contains an application error marker",
      };
    }

    return {
      label: route.label,
      url: url.toString(),
      status: response.status,
      elapsedMs,
    };
  } catch (error) {
    return {
      label: route.label,
      url: url.toString(),
      elapsedMs: Math.round(performance.now() - startedAt),
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

const results = await Promise.all(APP_ROUTES.map(checkRoute));

for (const result of results) {
  if (result.error) {
    console.error(
      `FAIL ${result.label} ${result.url} (${result.elapsedMs}ms): ${result.error}`,
    );
  } else {
    console.log(
      `PASS ${result.label} ${result.url} (${result.status}, ${result.elapsedMs}ms)`,
    );
  }
}

const failures = results.filter((result) => result.error);
if (failures.length > 0) {
  throw new Error(
    `Production smoke failed for ${failures.length} of ${results.length} routes.`,
  );
}

console.log(`Production smoke passed for all ${results.length} routes.`);
