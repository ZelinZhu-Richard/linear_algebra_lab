# Linear Algebra Visual Lab implementation plan

## Product objective

Build an original, responsive visual learning environment for a high-school student entering UNC MATH 347. The lab must connect algebraic procedures to deterministic 2D and 3D geometry without relying on a runtime LLM or external calculation service.

## Scope

The release covers vectors, linear combinations, matrix transformations, determinants, systems, Gaussian elimination, pivots, free variables, rank, nullity, span, independence, basis, dimension, the fundamental spaces, and one-to-one/onto classifications. Eigen topics, orthogonality, projection theory, least squares, decompositions, and machine-learning modules are out of scope. The x-axis projection matrix appears only as a singular dimension-collapse example.

## Architecture

- Sites-native vinext with Next App Router conventions, React 19, strict TypeScript, npm, and Cloudflare Worker-compatible ESM output.
- Pure `lib/math` and `lib/parsing` packages own mathematical truth and never import React, Three.js, or animation state.
- `lib/animation` samples complete scene frames from lesson input and normalized time; it never performs core mathematics.
- Content, storyboards, examples, common mistakes, presets, and practice generators remain data-driven.
- SVG renders crisp 2D scenes. Client-only, lazy React Three Fiber scenes render conceptually useful 3D views with textual and 2D fallbacks.
- Zustand coordinates lesson/example/timeline state. Versioned URL payloads share inputs, and versioned local storage keeps non-sensitive preferences and progress.

## Mathematics and input

- Exact values use normalized bigint rationals serialized as decimal strings.
- Safe approximate expressions use a bounded recursive-descent parser and a strict function/constant whitelist.
- Approximate pivot tolerance is `1e-10 * max(1, infinityNorm(A))`, with near-threshold warnings.
- Column vectors and `y = Ax` are used consistently. Column-space bases come from original pivot columns; row-space bases come from nonzero RREF rows; null-space vectors are verified with `Av = 0`.
- MathLive is reserved for free-form fields and the guide. Accessible native inputs handle matrix/vector cells through one cursor-aware symbol-insertion adapter.

## Animation and design

- Explain mode provides play/pause/restart, previous/next checkpoint, scrubbing, speed, captions, equation highlights, controlled cameras, and reduced-motion sampling.
- Explore mode manipulates the same canonical example with immediate validated geometry and algebra updates.
- A warm notebook interface frames a deep blue-green canvas. Teal, coral, gold, violet, white, and red have stable semantic roles reinforced by labels, shapes, patterns, and line styles.
- Row-operation animation never displays an invalid authoritative matrix; negative row scaling uses endpoint-preserving crossfades.

## Accessibility and performance

- Target WCAG 2.2 AA, full keyboard/touch use, focus management, text alternatives derived from current math state, non-color distinctions, captions, and operating-system plus in-app reduced motion.
- Keep Three.js and MathLive out of the home initial bundle; lazy-load module code, cap DPR, render on demand when idle, and provide controlled WebGL failure states.
- Performance targets: mobile LCP under 2.5 seconds, CLS under 0.1, normal input feedback under 100 ms, approximately 60 fps on the development laptop, and at least 30 fps in the reduced mobile profile.

## Verification strategy

1. Unit and component tests for math, parsing, input, controls, practice, persistence, and errors.
2. Fixed-seed property tests for algebraic invariants, row operations, spaces, reconstruction, and timeline endpoints.
3. Independent development-only SymPy comparisons when installable.
4. Scene verification by sampling checkpoints and intermediate frames.
5. Playwright flows for every route, desktop/mobile layouts, reduced motion, WebGL fallback, keyboard use, and visual baselines.
6. Manual browser, adversarial mathematical, animation-specific, accessibility, performance, and full-diff reviews.
7. Production build/start/smoke before any Sites version is saved.

## Sites strategy

Keep D1 and R2 unset. After every gate passes, use the accepted and visually reviewed bespoke social card, create or reuse the Sites project, persist only its project ID, commit and push the exact validated source, package the matching build, save one version, deploy it owner-only, poll to completion, and verify the returned URL.

## Phases and progress

- [x] Phase 0: inspect repository and environment; lock architecture and deployment strategy.
- [x] Phase 1: initialize the Sites-native application and start the retained local preview.
- [x] Phase 2: exact/approximate math and parser foundation.
- [x] Phase 3: input, symbol, state, shell, accessibility, and timeline foundations.
- [x] Phase 4: home and five learning modules.
- [x] Phase 5: tests, verification scripts, documentation, and social preview assets.
- [ ] Phase 6: browser, mathematical, accessibility, animation, performance, and production gates (final automated regression and localhost production rehearsal pass; a headed hardware/GPU cadence measurement and physical touch review remain unverified).
- [ ] Phase 7: private Sites save, deployment, and live verification.

## Major risks

- Exact 6x6 elimination growth is controlled by input bounds and fraction reduction.
- Approximate classifications always expose provenance and tolerance sensitivity.
- Three.js, MathLive, and browser-only APIs remain behind client boundaries.
- Timeline frames are derived rather than mutation-accumulated, preventing scrub drift.
- Scope is protected by shared foundations and data-driven lessons rather than placeholder routes or future-topic navigation.

## Definition of done

All requested routes, modes, storyboards, presets, calculations, quick checks, inputs, fallbacks, documentation, tests, production checks, adversarial reviews, and accessibility gates are complete; the exact validated source is deployed privately through Sites; and the returned URL is verified without claiming any unperformed check.
