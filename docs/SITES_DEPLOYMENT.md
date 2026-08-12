# Sites deployment

Deployment happens only after the localhost preview, automated gates, production smoke test, and browser reviews pass.

Current handoff: the application remains local-only. The final production build, seven-route smoke test, production browser regression, and reliable performance gates pass on loopback. No Sites project, saved version, deployment, deployed access policy, or production URL should be inferred until those operations are recorded in `VERIFICATION_REPORT.md`.

## Platform contract

The app uses the official Sites vinext starter shape and emits a Cloudflare Worker-compatible ESM bundle. `.openai/hosting.json` contains no D1 or R2 bindings. Private access is a Sites platform policy; the application does not implement authentication.

## Release procedure

1. Keep the retained localhost preview running for local review.
2. Run typecheck, lint, format check, unit/component tests, property tests, accessibility/visual/E2E tests, math verification, scene verification, production build/start/smoke, and the documented manual reviews.
3. Update `VERIFICATION_REPORT.md` with actual outcomes and limitations.
4. Create the Sites project once with preferred slug `linear-algebra-visual-lab`, then persist its opaque project ID in `.openai/hosting.json`.
5. Commit the exact validated source.
6. Push that exact commit to the source repository obtained through the Sites credential workflow, without persisting credentials.
7. Package the matching repository and save one reviewable Sites version.
8. Inspect the saved version and confirm its commit/package identity.
9. Deploy using the owner-only private operation.
10. Poll to a terminal result, open the returned URL, and smoke-test every route.

If owner-only access cannot be verified, stop before deployment and request explicit approval for any broader policy. Never infer a URL or claim success from a save operation alone.

## Local production rehearsal

Build once, then keep the production server separate from the retained port-3000 preview:

```bash
npm run build
npm run start -- --port 3100 --hostname 127.0.0.1
```

In a second terminal:

```bash
SMOKE_BASE_URL=http://127.0.0.1:3100 npm run smoke:production
```

The smoke script requests all seven application routes, requires successful HTML responses, checks route-specific server-rendered markers, and rejects common application-error markers. It does not inspect hydrated interaction or WebGL, so the real-browser review remains a separate gate.

## Rollback and reproducibility

Each Sites version is tied to one Git commit. A rollback selects a previously verified version rather than rebuilding mutable local files. Development-only Python/SymPy files are not production runtime dependencies.
