import { MathText } from "@/components/math/MathText";
import type { SampledStoryboardFrame } from "@/lib/animation";

export function StoryboardCaption({
  sample,
  caption: captionOverride,
  equation: equationOverride,
}: {
  sample: SampledStoryboardFrame;
  caption?: string;
  equation?: string | null;
}) {
  const caption =
    captionOverride ??
    (sample.frame.reducedMotion
      ? sample.checkpoint.reducedMotion
      : (sample.frame.caption?.text ?? sample.checkpoint.caption));
  const equation =
    equationOverride === undefined
      ? sample.checkpoint.equation
      : equationOverride;

  return (
    <div
      className="storyboard-caption"
      aria-live="polite"
      data-visual-cue={sample.visualCue}
      data-target-visual-cue={sample.targetVisualCue}
      data-camera-cue={sample.cameraCue}
    >
      <strong>{sample.checkpoint.label}</strong>
      <p>{caption}</p>
      {equation ? (
        <MathText
          expression={equation}
          block
          label={`Storyboard equation for ${sample.checkpoint.label}`}
        />
      ) : null}
      {sample.highlightTokens.length ? (
        <div
          className="equation-highlights"
          aria-label="Highlighted equation terms"
        >
          <span>Focus</span>
          {sample.highlightTokens.map((token) => (
            <MathText key={token} expression={token} />
          ))}
        </div>
      ) : null}
      <span className="sr-only">
        Visual cue {sample.targetVisualCue}. Camera cue {sample.cameraCue}.
      </span>
    </div>
  );
}
