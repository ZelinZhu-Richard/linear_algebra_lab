# Linear Algebra Visual Lab

Purpose: deterministic visual explanations and exploration for early UNC MATH 347 topics.

## Commands

- Setup: `npm install`
- Development: `npm run dev`
- Type check: `npm run typecheck`
- Lint: `npm run lint`
- Format check: `npm run format:check`
- Unit/component tests: `npm test`
- Property tests: `npm run test:property`
- Browser tests: `npm run test:e2e`
- Math verification: `npm run verify:math`
- Scene verification: `npm run verify:scenes`
- Production: `npm run build && npm run start`
- Production smoke: `npm run smoke:production`

## Boundaries

- `lib/math` is pure and imports no React, animation, or Three.js code.
- Use column vectors and `y = Ax`; matrix columns are transformed basis vectors.
- Column-space bases use original pivot columns. Null-space basis vectors must satisfy `Av = 0`. Rank-nullity uses the number of columns.
- Exact input stays rational. Approximate provenance and tolerance warnings must remain visible.
- Animation renders valid math states and is never the source of mathematical truth.
- Symbol insertion is cursor-aware, context-aware, keyboard accessible, and centralized.
- Keep 3D client-only and lazy; every important scene needs a textual fallback.
- Do not add runtime LLMs, databases, analytics, app-owned auth, later-course topics, placeholder controls, `eval`, `new Function`, or hardcoded calculated answers.
- Preserve the Sites Vite plugin and Worker-compatible ESM output. Deploy only after all local, browser, mathematical, accessibility, interaction, and production gates pass, and use owner-only access.
