"use client";

import { useEffect } from "react";
import {
  ChevronFirst,
  ChevronLast,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";

export interface TimelineControlsProps {
  value: number;
  duration: number;
  checkpoints: Array<{ id: string; label: string; time: number }>;
  playing: boolean;
  speed: number;
  reducedMotion: boolean;
  onValueChange: (value: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onSpeedChange: (speed: number) => void;
  onReducedMotionChange: (value: boolean) => void;
}

export function TimelineControls(props: TimelineControlsProps) {
  const currentIndex = props.checkpoints.reduce(
    (found, checkpoint, index) =>
      checkpoint.time <= props.value ? index : found,
    0,
  );
  const seekCheckpoint = (offset: number) => {
    const index = Math.max(
      0,
      Math.min(props.checkpoints.length - 1, currentIndex + offset),
    );
    props.onValueChange(props.checkpoints[index]?.time ?? 0);
    props.onPlayingChange(false);
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, button, a[href], math-field, [contenteditable='true'], [role='button'], [role='link'], [role='checkbox'], [role='radio'], [role='slider'], [role='switch'], [role='tab']",
        )
      )
        return;
      if (event.code === "Space") {
        event.preventDefault();
        props.onPlayingChange(!props.playing);
      } else if (event.key === "ArrowLeft") seekCheckpoint(-1);
      else if (event.key === "ArrowRight") seekCheckpoint(1);
      else if (event.key.toLowerCase() === "r") props.onValueChange(0);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  const progress =
    props.duration > 0 ? Math.round((props.value / props.duration) * 100) : 0;
  return (
    <section className="timeline-controls" aria-label="Explanation timeline">
      <div className="timeline-main-controls">
        <button
          type="button"
          aria-label="First checkpoint"
          onClick={() => props.onValueChange(0)}
        >
          <ChevronFirst />
        </button>
        <button
          type="button"
          aria-label="Previous checkpoint"
          onClick={() => seekCheckpoint(-1)}
        >
          <SkipBack />
        </button>
        <button
          type="button"
          className="play-button"
          aria-label={props.playing ? "Pause explanation" : "Play explanation"}
          onClick={() => props.onPlayingChange(!props.playing)}
        >
          {props.playing ? <Pause /> : <Play />}
        </button>
        <button
          type="button"
          aria-label="Next checkpoint"
          onClick={() => seekCheckpoint(1)}
        >
          <SkipForward />
        </button>
        <button
          type="button"
          aria-label="Last checkpoint"
          onClick={() => props.onValueChange(props.duration)}
        >
          <ChevronLast />
        </button>
        <button
          type="button"
          aria-label="Restart explanation"
          onClick={() => {
            props.onValueChange(0);
            props.onPlayingChange(false);
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <label className="timeline-slider">
        <span className="sr-only">Timeline position</span>
        <input
          aria-label="Timeline position"
          type="range"
          min={0}
          max={props.duration}
          step={0.01}
          value={props.value}
          onChange={(event) => {
            props.onPlayingChange(false);
            props.onValueChange(Number(event.target.value));
          }}
        />
        <span>{progress}%</span>
      </label>
      <div className="timeline-options">
        <label>
          Speed{" "}
          <select
            value={props.speed}
            onChange={(event) =>
              props.onSpeedChange(Number(event.target.value))
            }
          >
            {[0.5, 1, 1.5, 2].map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={props.reducedMotion}
            onChange={(event) =>
              props.onReducedMotionChange(event.target.checked)
            }
          />{" "}
          Reduced motion
        </label>
      </div>
      <div className="checkpoint-list" aria-label="Explanation checkpoints">
        {props.checkpoints.map((checkpoint, index) => (
          <button
            key={checkpoint.id}
            className={index === currentIndex ? "active" : ""}
            type="button"
            onClick={() => {
              props.onValueChange(checkpoint.time);
              props.onPlayingChange(false);
            }}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            {checkpoint.label}
          </button>
        ))}
      </div>
    </section>
  );
}
