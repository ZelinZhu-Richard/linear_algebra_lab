# Accessibility

The target is WCAG 2.2 AA across desktop, tablet, and mobile layouts.

## Interaction

All controls use native buttons, links, selects, sliders, and labeled inputs. Matrix cells include row/column context. The global symbol interface is an accessible dialog with focus restoration and keyboard dismissal. Drag-based 2D vector input always has equivalent numeric controls; 3D input uses reliable numeric or axis-constrained controls rather than requiring free-space dragging.

Visible focus rings meet contrast requirements. Touch targets are sized for mobile use. Fullscreen, reset, timeline, preset, mode, and practice actions remain reachable without a pointer.

## Visual communication

Color is never the only carrier: vector roles also use labels, arrow shapes, line styles, and annotations. Mathematical canvases have state-derived text descriptions. Animated explanations provide synchronized captions and equation highlights. WebGL failure leaves numerical output and a readable alternative.

## Motion

The app observes `prefers-reduced-motion` and exposes an in-app preference. Reduced motion keeps all checkpoints and learning content while replacing continuous travel and camera sweeps with discrete state changes.

## Typography and math

Text uses readable IBM Plex faces, responsive line lengths, and zoom-friendly rem sizing. KaTeX output is paired with surrounding semantic text. MathLive is reserved for a small free-form sandbox; dense matrices use labeled native fields to avoid an inaccessible forest of custom elements.

## Verification checklist

- axe checks on every route at representative desktop and mobile sizes
- keyboard-only navigation, dialog focus trap/restore, sliders, selects, quick checks, reset, and fullscreen
- 200% zoom and narrow reflow without two-dimensional page scrolling
- screen-reader spot checks of headings, landmarks, field names, captions, result status, and scene descriptions
- contrast checks for default, focus, invalid, approximate, and canvas states
- reduced-motion flow with no missing explanation

Any remaining manual findings belong in `VERIFICATION_REPORT.md`; automated success alone is not treated as proof of complete accessibility.
