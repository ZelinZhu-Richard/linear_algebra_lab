import Link from "next/link";

export default function NotFound() {
  return (
    <div className="guide-page">
      <span className="eyebrow">404 · Outside the current span</span>
      <h1>That lesson is not in this release.</h1>
      <p className="guide-lead">
        Return to the concept pathway and choose one of the five complete
        modules.
      </p>
      <Link className="primary-button" href="/" prefetch={false}>
        Return home
      </Link>
    </div>
  );
}
