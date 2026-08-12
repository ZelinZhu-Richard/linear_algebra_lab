"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  Eye,
  Expand,
  Lightbulb,
  RotateCcw,
  Share2,
} from "lucide-react";

interface LessonFrameProps {
  eyebrow: string;
  title: string;
  concept: string;
  mode: "explain" | "explore";
  onModeChange: (mode: "explain" | "explore") => void;
  onReset: () => void;
  onShare?: () => void;
  controls: ReactNode;
  visualization: ReactNode;
  timeline?: ReactNode;
  algebra: ReactNode;
  notice: ReactNode;
  mistake: ReactNode;
  workedExample: ReactNode;
  quickCheck: ReactNode;
  description: string;
}

export function LessonFrame(props: LessonFrameProps) {
  const [fullscreen, setFullscreen] = useState(false);
  const visualPanelRef = useRef<HTMLElement>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const toggleFullscreen = () => {
    if (!fullscreen)
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
    setFullscreen((value) => !value);
  };

  useEffect(() => {
    if (!fullscreen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    fullscreenButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setFullscreen(false);
        return;
      }
      if (event.key !== "Tab" || !visualPanelRef.current) return;

      const focusable = Array.from(
        visualPanelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute("hidden"));
      if (focusable.length === 0) {
        event.preventDefault();
        visualPanelRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable.at(-1)!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      restoreFocusRef.current?.focus();
    };
  }, [fullscreen]);

  return (
    <article className="lesson-page">
      <header className="lesson-heading">
        <div>
          <span className="eyebrow">{props.eyebrow}</span>
          <h1>{props.title}</h1>
          <p>{props.concept}</p>
        </div>
        <div className="lesson-actions">
          {props.onShare ? (
            <button
              type="button"
              className="secondary-button"
              onClick={props.onShare}
            >
              <Share2 size={16} aria-hidden="true" /> Share
            </button>
          ) : null}
          <button
            type="button"
            className="secondary-button"
            onClick={props.onReset}
          >
            <RotateCcw size={16} aria-hidden="true" /> Reset
          </button>
        </div>
      </header>
      <div className="mode-toggle" role="group" aria-label="Learning mode">
        <button
          type="button"
          className={props.mode === "explain" ? "active" : ""}
          aria-pressed={props.mode === "explain"}
          onClick={() => props.onModeChange("explain")}
        >
          Explain <small>guided timeline</small>
        </button>
        <button
          type="button"
          className={props.mode === "explore" ? "active" : ""}
          aria-pressed={props.mode === "explore"}
          onClick={() => props.onModeChange("explore")}
        >
          Explore <small>change the example</small>
        </button>
      </div>
      <div className="lesson-workbench">
        <aside className="control-panel" aria-label="Mathematical controls">
          {props.controls}
        </aside>
        <section
          ref={visualPanelRef}
          className={`visual-panel ${fullscreen ? "visual-panel--fullscreen" : ""}`}
          aria-label={
            fullscreen
              ? "Fullscreen interactive visualization"
              : "Interactive visualization"
          }
          aria-modal={fullscreen || undefined}
          role={fullscreen ? "dialog" : undefined}
          tabIndex={fullscreen ? -1 : undefined}
        >
          <div className="visual-toolbar">
            <span>Geometry view</span>
            <button
              ref={fullscreenButtonRef}
              type="button"
              className="icon-button icon-button--light"
              aria-label={
                fullscreen
                  ? "Exit fullscreen visualization"
                  : "Open fullscreen visualization"
              }
              onClick={toggleFullscreen}
            >
              <Expand />
            </button>
          </div>
          {props.visualization}
          <p className="scene-description">
            <span className="sr-only">Visualization description: </span>
            {props.description}
          </p>
        </section>
      </div>
      {props.mode === "explain" && props.timeline ? props.timeline : null}
      <section className="learning-grid">
        <article className="learning-card learning-card--wide">
          <span className="card-kicker">
            <BookMarked size={16} aria-hidden="true" /> What the algebra says
          </span>
          {props.algebra}
        </article>
        <article className="learning-card">
          <span className="card-kicker">
            <Eye size={16} aria-hidden="true" /> What to notice
          </span>
          {props.notice}
        </article>
        <article className="learning-card learning-card--mistake">
          <span className="card-kicker">
            <AlertTriangle size={16} aria-hidden="true" /> Common mistake
          </span>
          {props.mistake}
        </article>
        <article className="learning-card">
          <span className="card-kicker">
            <Lightbulb size={16} aria-hidden="true" /> Worked example
          </span>
          {props.workedExample}
        </article>
        <article className="learning-card learning-card--check">
          {props.quickCheck}
        </article>
      </section>
    </article>
  );
}
