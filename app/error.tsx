"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="guide-page">
      <span className="eyebrow">Controlled recovery</span>
      <h1>This lesson hit an unexpected problem.</h1>
      <p className="guide-lead">
        Your mathematical inputs stay in this browser. Reload the lesson state
        and try the last action again.
      </p>
      <button className="primary-button" type="button" onClick={reset}>
        Reload the lesson
      </button>
    </div>
  );
}
