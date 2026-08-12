# Performance

## Budgets

- mobile LCP target: below 2.5 seconds
- CLS target: below 0.1
- normal input-to-feedback target: below 100 ms
- development Apple Silicon animation target: approximately 60 fps
- reduced mobile rendering floor: 30 fps

These are release gates to measure on the built application, not unconditional claims. The completed localhost observations and their limitations are recorded in `VERIFICATION_REPORT.md`.

## Loading strategy

The home route does not import MathLive, Three.js, React Three Fiber, or Drei. MathLive loads only when the input sandbox mounts. Three-dimensional scenes load only after a learner requests 3D. Static content, SVG scenes, controls, and mathematical results remain available without WebGL.

Locally bundled IBM Plex and MathLive fonts prevent runtime font fetches, and MathLive sounds are disabled. The social card is a static PNG. No analytics or third-party scripts occupy the critical path.

## Rendering strategy

SVG uses a fixed view box and derives visible geometry from a small validated state. WebGL uses capped device pixel ratio, demand-oriented rendering when idle, controlled teaching cameras, and component cleanup on unmount. Timelines sample absolute time; they do not accumulate animation mutations or run independent clocks for captions and geometry.

Exact arithmetic is bounded to matrices no larger than 6x6. Parser length, token, depth, digit, and exponent limits prevent hostile input from monopolizing the main thread. Deterministic results are memoized at component boundaries where useful.

## Measurement procedure

1. Build with `npm run build`.
2. Start the output on a loopback-only port that does not displace the retained development preview: `npm run start -- --port 3100 --hostname 127.0.0.1`.
3. Confirm every route with `SMOKE_BASE_URL=http://127.0.0.1:3100 npm run smoke:production`.
4. In another terminal, run the repeatable local lab measurement: `npm run measure:performance`.
5. To override the loopback production URL or reliable-metric sample count, run `PERF_BASE_URL=http://127.0.0.1:3100 PERF_SAMPLES=5 npm run measure:performance`.
6. Record the printed home mobile LCP/CLS, transformation input feedback, and informational 3D cadence observations in `VERIFICATION_REPORT.md`, including the printed profile and caveats.

The harness defaults to `http://127.0.0.1:3100`, accepts only loopback URLs, and does not start or stop a server. Home samples use a fresh mobile browser context with HTTP cache disabled. The 3D numbers are explicitly a headless animation-cadence proxy and do not replace a headed hardware/GPU review.

The production server runs in the foreground and should be stopped with `Ctrl+C` after smoke, browser, and performance review. Local measurement does not authorize deployment.

The final loopback production measurement on Chromium 151 headless produced:

| Surface      | Profile                 | Metric            |          Median | Samples | Result/caveat                                |
| ------------ | ----------------------- | ----------------- | --------------: | ------: | -------------------------------------------- |
| Home, cold   | iPhone 13 viewport      | LCP / CLS         | 108 ms / 0.0000 |       5 | reliable budgets passed                      |
| Module input | 1440 px desktop         | input-to-feedback |          6.9 ms |       5 | reliable budget passed                       |
| 3D scene     | Desktop headless        | cadence           |        13.2 FPS |       3 | informational proxy, not a hardware/GPU gate |
| 3D scene     | Reduced-mobile headless | cadence           |        12.3 FPS |       3 | informational proxy, not a hardware/GPU gate |

The approximately 60 fps Apple Silicon target and 30 fps reduced-mobile floor remain unverified by a headed hardware/GPU measurement. The production build also reports a client chunk above Vite's 500 kB warning threshold; lazy 3D loading and the reliable home metrics remain intact.

Regressions should be fixed at the import/state boundary before reducing educational content.
