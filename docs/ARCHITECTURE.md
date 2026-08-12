# Architecture

## Runtime shape

Linear Algebra Visual Lab uses the Sites-native vinext runtime, which implements Next App Router conventions on Vite and emits a Cloudflare Worker-compatible ESM server bundle. Route files live under `app/`; static lesson introductions remain server-renderable, while manipulation, animation, browser storage, MathLive, SVG interaction, and WebGL are isolated in client components.

The application has no API routes, database, object storage, background jobs, native binaries, or runtime Python. `.openai/hosting.json` intentionally declares both optional bindings as `null`.

## Dependency direction

```text
app routes
  -> lesson and shell components
      -> content + animation + UI adapters
          -> pure parser and math packages

SVG / Three.js consume validated scene values only.
They never calculate authoritative algebra.
```

`lib/math` and `lib/parsing` are pure TypeScript and import neither React nor animation code. `lib/content` owns stable lesson IDs, presets, checkpoints, symbol help, and quick-check specifications. `lib/animation` samples display frames from time and validated inputs. Components turn those results into accessible controls and geometry.

## State boundaries

Each module owns one canonical example. Explain and Explore modes read and edit that same example; switching modes does not silently replace student input. Playback time is presentation state, never mathematical truth.

Preferences and progress use a versioned Zustand persistence record in `localStorage`. The record contains only reduced-motion preference, completed items, attempts, and misses. Validation and corruption recovery fall back to safe defaults. Versioned URL payloads contain module inputs only, so a shared link cannot inject animation state or executable content.

## Error boundaries

Parsing returns structured invalid results rather than throwing into the view. Module calculations show student-facing recovery messages. Route errors use the App Router error boundary. Three-dimensional rendering is wrapped independently so unsupported or lost WebGL falls back to the same numerical result and a state-derived text description.

## Content and extension points

New storyboards belong in `lib/content/storyboards.ts`; new presets and checks belong beside the existing data, not in route files. A visual adapter may interpret a checkpoint's stable `visualCue` and `cameraCue`, but should not infer mathematical results from that cue. New mathematics must first be added as a tested pure function, then exposed through a typed DTO.

## Hosting contract

The source of record is the Git commit used for the Sites version. `npm run build` must produce `dist/server/index.js`. A version is saved only from the matching packaged archive, and private deployment is the only authorized access level.
