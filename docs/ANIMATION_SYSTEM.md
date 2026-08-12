# Animation system

## Principle

Every lesson timeline is deterministic. A rendered frame is a pure function of lesson input, normalized time, and the reduced-motion flag. Replaying, scrubbing backward, or jumping directly to a checkpoint therefore yields the same caption, highlights, geometry, annotations, and camera.

## Contracts

`lib/animation` defines checkpoints and samples them without accumulated mutation. Storyboard content supplies stable IDs, captions, equations, visual cues, and optional camera cues. The controls expose play/pause, restart, previous/next checkpoint, a seek slider, and speed selection. The home overview uses ten checkpoints; the five learning modules use the 23 required storyboards.

Authoritative algebra is calculated before timeline sampling. A scene receives validated endpoints and interpolates only display properties. It must never recompute a determinant, pivot, rank, or solution classification.

## Row-operation safety

Atomic row operations are recorded from exact elimination. The matrix shown at a checkpoint is a valid endpoint. Row swaps and replacements may use ghost rows or motion overlays while the authoritative matrix remains stable. Scaling a row by a negative number is crossfaded between valid endpoints instead of continuously passing through a zero row, which would briefly change the solution set.

## Reduced motion

Reduced motion can come from the operating system or the in-app preference. The timeline retains every checkpoint, caption, equation highlight, and result; spatial transitions become discrete or near-instant. Learning content is therefore not hidden when motion is reduced.

## Adding a scene

1. Add content with a stable ID and meaningful checkpoints.
2. Produce authoritative results in `lib/math`.
3. Map validated results and content cues into a typed frame.
4. Add a state-derived textual description.
5. Test the start, end, every checkpoint, an intermediate sample, direct seeking, restart, and reduced motion.

Animations must explain a mathematical change, not decorate the interface. Camera motion should be restrained, interruptible, and tied to a named teaching focus.
