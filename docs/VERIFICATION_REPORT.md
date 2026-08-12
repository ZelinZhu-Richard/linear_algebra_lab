# Verification report

Status: localhost implementation, automated verification, and the isolated production rehearsal are complete. Sites deployment is deliberately deferred. This report records only completed checks; unchecked items are not claims.

## Automated gates

- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `npm run format:check`
- [x] `npm test -- --maxWorkers=1` — 29 files, 185 tests
- [x] `npm run test:property` — 3 files, 11 tests
- [x] `npm run test:a11y -- --workers=1` — 18 tests
- [x] `npm run test:visual -- --workers=1` — 8 approved baselines; 8 intentional cross-project skips
- [x] `npm run test:e2e -- --workers=1 --retries=0` against the production build — 82 passed; 14 intentional cross-project skips
- [x] `npm run verify:math` — 534 checks across 96 fixed-seed matrices
- [x] `npm run verify:scenes` — 2,796 checks across 23 storyboards, 135 checkpoints, and 10 home steps
- [x] development-only SymPy 1.14.0 oracle — 350 independent comparisons across 96 matrices
- [x] `npm run build`
- [x] production start and seven-route loopback smoke
- [x] final production browser regression run

## Manual reviews

- [x] desktop browser review
- [ ] tablet browser review
- [ ] mobile browser review
- [ ] keyboard-only and focus review
- [ ] touch/drag/numeric-equivalent review
- [x] mathematical typesetting review
- [x] adversarial parser and mathematics review
- [x] animation checkpoint/scrub/reduced-motion review
- [x] WebGL success and fallback review
- [x] performance measurements
- [x] full source diff review

## Findings

The final exact-source unit suite passed 185 tests. Property checks passed 11 tests, the pure scene verifier passed 2,796 assertions, and the independent SymPy oracle agreed on 350 comparisons. Confirmed numerical defects found during adversarial review included coefficient-matrix tolerance propagation, approximate RREF cleanup, inverse scaling, contradiction detection, overflow-safe formatting, negative-base rational powers, and exact tiny-vector handling; each was fixed and covered by regression tests.

The final localhost development regression completed with 78 direct passes, 14 intentional skips, and two unsuccessful first navigations after a long retained-dev-server run; both passed on retry. The corrected complete suite then ran against the isolated production build with retries disabled: 82 passed and 14 intentional skips. All eight visual baselines matched the production build. Manual review accepted the home layout and mathematical typesetting, safe parser errors, approximate status, determinant-volume endpoint, fullscreen focus restoration, and visible WebGL scene. The controlled no-WebGL fallback passed on desktop and mobile in the production suite.

During integration and final source/security review, confirmed defects in math tolerance/scaling, exact-operation resource bounds, malicious-input handling, matrix paste, modal focus, keyboard shortcuts, assistive matrix descriptions, approximate provenance, elimination timeline state, share size/hydration, home animation origin preservation, 3D geometry/framing, dev/production font mismatch, loopback metadata protocol, vinext production prefetch, and ambiguous browser locators were fixed and rerun. The final source audit found no remaining code or security release blocker. The accepted visual baselines have no blocking clipping or incorrect mathematical state; the 3D span-plane view remains a future framing-polish candidate.

### Performance observations

Final local production measurement used Chromium 151.0.7922.34 headless on loopback. Home samples used an iPhone 13 viewport, fresh contexts, disabled HTTP cache, and five unthrottled runs.

| Surface              | Metric                        | Samples                    |   Median | Result/caveat                     |
| -------------------- | ----------------------------- | -------------------------- | -------: | --------------------------------- |
| Home                 | LCP                           | 208, 108, 100, 108, 132 ms |   108 ms | pass, target below 2.5 s          |
| Home                 | CLS                           | 0, 0, 0, 0, 0              |   0.0000 | pass, target below 0.1            |
| Transformation input | input-to-visible feedback     | 6.8, 7.7, 6.9, 7.1, 5.6 ms |   6.9 ms | pass, target below 100 ms         |
| 3D desktop           | requestAnimationFrame cadence | 13.24, 10.26, 14.79 FPS    | 13.2 FPS | informational headless proxy only |
| 3D reduced mobile    | requestAnimationFrame cadence | 14.77, 12.26, 11.56 FPS    | 12.3 FPS | informational headless proxy only |

The reliable LCP, CLS, and input-feedback gates pass. Headless requestAnimationFrame cadence is not a hardware/GPU release gate and does not verify the approximately 60 fps Apple Silicon target or the 30 fps reduced-mobile floor. The production build retains a client-chunk warning above 500 kB; Three.js remains lazy and the measured home loading gates pass.

## Deployment

- Sites project: not created yet
- saved version: none
- access policy: owner-only required
- deployment URL: none
- local production smoke: all seven routes passed on `http://127.0.0.1:3100`
