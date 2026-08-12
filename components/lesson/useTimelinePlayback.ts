"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLabStore } from "@/lib/state/lab-store";

export function useTimelinePlayback(duration: number) {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const storedReducedMotion = useLabStore((state) => state.reducedMotion);
  const setReducedMotion = useLabStore((state) => state.setReducedMotion);
  const systemReducedMotion = useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const reducedMotion = storedReducedMotion || systemReducedMotion;
  const frameRef = useRef<number | null>(null);
  const previousRef = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      previousRef.current = null;
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      return;
    }
    const tick = (now: number) => {
      const previous = previousRef.current ?? now;
      previousRef.current = now;
      setTime((value) => {
        const next = value + ((now - previous) / 1_000) * speed;
        if (next >= duration) {
          setPlaying(false);
          return duration;
        }
        return next;
      });
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, [duration, playing, speed]);

  return {
    time,
    setTime,
    playing,
    setPlaying,
    speed,
    setSpeed,
    reducedMotion,
    setReducedMotion,
  };
}
