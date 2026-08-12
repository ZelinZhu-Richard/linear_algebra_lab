# Math input guide

The in-app guide at `/guide/math-input` is the authoritative interactive reference. Matrix and vector cells accept concise plain syntax; the free-form sandbox uses MathLive client-side with fonts bundled in `public/mathlive/fonts` and sounds disabled.

## Supported forms

- integers: `-3`, `0`, `42`
- fractions and arithmetic: `2/3`, `(1+2)/5`, `3*(4-1)`
- powers: `2^5`, `(-3)^2`
- roots: `sqrt(2)`, `sqrt(9)`
- functions: `sin(pi/6)`, `cos(0)`, `tan(pi/4)`
- constants: `pi`, `e`

Unicode minus signs, multiplication signs, division signs, and common fraction forms are normalized before parsing. Pasted matrix rows should still be placed one value per visible cell.

## Exact and approximate status

Rational-only expressions stay exact. Transcendental constants/functions and irrational roots produce finite approximate values with provenance. Any calculation depending on an approximate value remains marked approximate.

## Safety limits

Input is parsed by a whitelist-based recursive-descent parser—never `eval` or `new Function`. Each scalar is limited to 96 characters, 128 tokens, parser depth 16, and numeric literals of at most 100 digits. Exponents are bounded. Variables, assignments, statements, arrays, property access, prototype keys, comments, executable syntax, and non-finite results are rejected with a structured message.

## Symbol palette

The global Symbols button opens a context-aware palette. Inserting a symbol replaces the active selection or inserts at the cursor in a MathLive field, native matrix/vector cell, or conceptual answer. Closing the dialog restores focus to its trigger. The palette is keyboard navigable and appears as a drawer on wide screens and a sheet on small screens.

## Common corrections

- Write `sqrt(2)`, not `√(2` with a missing parenthesis.
- Use explicit multiplication in ambiguous cases: `2*pi`, not `2pi`.
- Keep each matrix entry scalar; do not paste executable or variable-bearing expressions.
- A red invalid status means the previous valid mathematical scene remains protected until the entry is corrected.
