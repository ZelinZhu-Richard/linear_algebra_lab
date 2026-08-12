# Linear Algebra Visual Lab

An interactive visual companion for a mathematically capable student beginning UNC MATH 347. The lab connects exact algebra to deterministic 2D and 3D scenes across vectors, matrix transformations, Gaussian elimination, rank and pivots, span, independence, and basis. It is a learning environment rather than a general-purpose matrix calculator.

The application is local-first. Learn and review it at `http://localhost:3000`; the validated production build can then be deployed privately with OpenAI Sites.

## Learning modes

- **Explain** is a guided, captioned timeline with play/pause, checkpoint navigation, restart, scrubbing, speed controls, equation highlights, and reduced-motion sampling.
- **Explore** keeps the same example active while the learner edits vectors, matrices, and parameters, uses presets, resets the lesson, inspects exact/approximate status, and answers a deterministic quick check.

Two-dimensional scenes use accessible SVG and direct dragging where it improves the lesson. Three-dimensional scenes are client-only and lazy, with numerical controls, restrained teaching cameras, and a readable fallback when WebGL is unavailable.

## Run locally

Requirements: Node.js 22.13 or newer and npm.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No database, account, API key, or network math service is required.

## Symbols and supported input

The global **Symbols** button inserts notation at the current cursor or selection in MathLive, matrix cells, vector fields, and conceptual answers. The interactive guide at `/guide/math-input` includes templates, shortcuts, paste formats, status feedback, and plain-text/LaTeX copying.

Accepted scalar forms include integers, fractions, grouped arithmetic, powers, `sqrt`, `sin`, `cos`, `tan`, `pi`, and `e`. Rational-only expressions remain exact. Irrational roots, transcendental functions, and constants produce a visibly approximate result whose provenance follows downstream calculations. A bounded whitelist parser rejects variables, statements, property access, executable syntax, and non-finite results.

## Routes

- `/` — the five-module pathway and animated concept overview
- `/learn/vectors` — vector arithmetic, combinations, normalization, and 2D/3D exploration
- `/learn/transformations` — matrix action, determinants, orientation, collapse, and inverses
- `/learn/elimination` — exact row operations, REF/RREF, systems, and solution geometry
- `/learn/rank-and-pivots` — pivots, rank/nullity, and the fundamental spaces
- `/learn/span-basis-independence` — membership, dependence, basis, redundancy, and span dimension
- `/guide/math-input` — supported syntax, templates, shortcuts, and a live sandbox

## Verification

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:property
npm run test:a11y
npm run test:visual
npm run test:e2e
npm run verify:math
npm run verify:scenes
npm run build
npm run smoke:production
npm run measure:performance
```

`npm run test:e2e` starts or reuses the local preview. The TypeScript verifier is always available through `npm run verify:math`. The independent development-only SymPy oracle can be run separately:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-verification.txt
.venv/bin/python scripts/verify_math.py
```

The `.venv` directory is ignored. Python is never used by the application or production build.

## Production rehearsal

Keep the development preview on port 3000 and start the built application in a second terminal on a loopback-only port:

```bash
npm run build
npm run start -- --port 3100 --hostname 127.0.0.1
```

With that process running, smoke-test every route from another terminal:

```bash
SMOKE_BASE_URL=http://127.0.0.1:3100 npm run smoke:production
```

Stop the production process with `Ctrl+C` after the review. A successful local rehearsal does not deploy or change Sites access.

## Architecture at a glance

- Sites-native vinext with Next App Router conventions, React 19, strict TypeScript, and Cloudflare Worker-compatible output
- pure exact/approximate math in `lib/math` and bounded expression parsing in `lib/parsing`
- data-driven educational copy, presets, storyboards, and quick checks in `lib/content`
- time-derived scene frames in `lib/animation`
- SVG for 2D, with React Three Fiber loaded only after a 3D view is requested
- client-only MathLive for free-form input; lightweight native inputs for matrix and vector cells
- local-only, versioned preferences/progress and versioned URL example payloads

The column-vector convention `y = Ax` is used throughout. Exact rationals remain exact; any approximate input visibly taints downstream results. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/MATH_CONVENTIONS.md](docs/MATH_CONVENTIONS.md).

## Accessibility and performance

The interface targets WCAG 2.2 AA with semantic controls, visible focus, dialog focus management, keyboard/touch equivalents, non-color encodings, captions, state-derived scene descriptions, and OS plus in-app reduced motion. SVG is the default visualization layer; MathLive and the Three.js stack stay out of the home route and load only where needed. IBM Plex and MathLive fonts are self-hosted. Release performance budgets and the measurement procedure are documented in [docs/PERFORMANCE.md](docs/PERFORMANCE.md), while actual localhost results and caveats are recorded in [docs/VERIFICATION_REPORT.md](docs/VERIFICATION_REPORT.md).

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Animation system](docs/ANIMATION_SYSTEM.md)
- [Math conventions](docs/MATH_CONVENTIONS.md)
- [Math input guide](docs/MATH_INPUT_GUIDE.md)
- [Study guide](docs/STUDY_GUIDE.md)
- [Accessibility](docs/ACCESSIBILITY.md)
- [Performance](docs/PERFORMANCE.md)
- [Sites deployment](docs/SITES_DEPLOYMENT.md)
- [Verification report](docs/VERIFICATION_REPORT.md)

## Privacy and scope

The lab stores only preferences, module completion, attempts, and misses in the browser. It has no analytics, uploads, app-owned authentication, secrets, writable server storage, or runtime AI. Private access is provided by Sites at the hosting layer.

Later-course topics—eigenvalues, orthogonality, Gram–Schmidt, general projection theory, least squares, QR, SVD, and PCA—are intentionally out of scope. The matrix `diag(1, 0)` appears only as a singular dimension-collapse example.

## Known limitations and extension path

- Matrices are intentionally capped at 6×6, and scalar/parser complexity is bounded to keep browser work responsive.
- Interactive 3D requires WebGL; all important results remain available through algebra, state-derived text, and the documented fallback.
- The repeatable headless harness passes LCP, CLS, and input-feedback budgets, but its 3D cadence is only a proxy. The approximately 60 fps laptop target and 30 fps reduced-mobile floor still require a separate headed hardware/GPU measurement.
- The production build currently reports a client chunk above Vite's 500 kB warning threshold; Three.js remains lazy and the measured home loading gates pass, but further module splitting is a useful optimization.
- Progress is per browser only and is not synchronized across devices.
- Three-dimensional edits use reliable numeric or axis-constrained controls rather than unconstrained free-space dragging.

The architecture can accept later topics through new pure math operations, typed content, and scene adapters. The recommended first post-release extension is orthogonal projection followed by least squares; neither is implemented in this release.

## Sites deployment status

No deployment is implied by this repository. After every local, mathematical, browser, accessibility, interaction, performance, build, and production-smoke gate passes, follow [docs/SITES_DEPLOYMENT.md](docs/SITES_DEPLOYMENT.md). The only authorized deployment policy is owner-only; if Sites cannot verify that policy, deployment must stop for explicit approval.
# Math347_linear_algebra
