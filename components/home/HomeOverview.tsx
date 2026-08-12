"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";

import { MathText } from "@/components/math/MathText";
import { sampleTimeline } from "@/lib/animation/timeline";
import type { Timeline, TimelineFrame } from "@/lib/animation/types";
import { HOME_OVERVIEW } from "@/lib/content";
import type { HomeOverviewStep } from "@/lib/content/types";
import { useLabStore } from "@/lib/state/lab-store";

export const HOME_OVERVIEW_STAGE_MS = 2_800;

export interface HomeGridLinearMap {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
}

interface HomeOverviewSceneState {
  readonly grid: HomeGridLinearMap & { readonly opacity: number };
  readonly vectorOneOpacity: number;
  readonly vectorTwoOpacity: number;
  readonly combinationOpacity: number;
  readonly columnsOpacity: number;
  readonly systemOpacity: number;
  readonly augmentedOpacity: number;
  readonly pivotsOpacity: number;
  readonly rankOpacity: number;
  readonly basisOpacity: number;
}

interface HomeOverviewObjects {
  readonly scene: HomeOverviewSceneState;
}

const IDENTITY_GRID: HomeGridLinearMap = { a: 1, b: 0, c: 0, d: 1 };
const TRANSFORMED_GRID: HomeGridLinearMap = {
  a: 1,
  b: 0.25,
  c: -0.18,
  d: 0.82,
};

function sceneStateForStep(step: number): HomeOverviewSceneState {
  return {
    grid: {
      ...(step >= 4 ? TRANSFORMED_GRID : IDENTITY_GRID),
      opacity: step >= 4 ? 0.44 : 0.18,
    },
    vectorOneOpacity: step < 6 ? 1 : 0.25,
    vectorTwoOpacity: step < 1 ? 0 : step < 7 ? 1 : 0.25,
    combinationOpacity: step >= 2 && step < 7 ? 1 : 0,
    columnsOpacity: step >= 3 && step < 6 ? 1 : 0,
    systemOpacity: step >= 5 && step < 7 ? 1 : 0,
    augmentedOpacity: step >= 6 ? 1 : 0,
    pivotsOpacity: step >= 7 ? 1 : 0,
    rankOpacity: step >= 8 ? 1 : 0,
    basisOpacity: step >= 9 ? 1 : 0,
  };
}

export function applyHomeGridLinearMap(
  map: HomeGridLinearMap,
  point: readonly [number, number],
): readonly [number, number] {
  return [
    map.a * point[0] + map.c * point[1],
    map.b * point[0] + map.d * point[1],
  ];
}

export function homeOverviewStageStart(index: number): number {
  return (
    Math.max(0, Math.min(HOME_OVERVIEW.length - 1, index)) *
    HOME_OVERVIEW_STAGE_MS
  );
}

export function homeOverviewStageEndpoint(index: number): number {
  const boundedIndex = Math.max(0, Math.min(HOME_OVERVIEW.length - 1, index));
  if (boundedIndex === 0) return 0;
  return (
    homeOverviewStageStart(boundedIndex) +
    HOME_OVERVIEW[boundedIndex].transitionMs
  );
}

export function buildHomeOverviewTimeline(
  steps: readonly HomeOverviewStep[] = HOME_OVERVIEW,
): Timeline<HomeOverviewObjects, never> {
  const durationMs = steps.length * HOME_OVERVIEW_STAGE_MS;
  const sceneKeyframes: Array<{
    readonly timeMs: number;
    readonly value: HomeOverviewSceneState;
    readonly easing?: "smoothstep";
  }> = [{ timeMs: 0, value: sceneStateForStep(0) }];

  for (let index = 1; index < steps.length; index += 1) {
    const stageStart = index * HOME_OVERVIEW_STAGE_MS;
    sceneKeyframes.push({
      timeMs: stageStart,
      value: sceneStateForStep(index - 1),
      easing: "smoothstep",
    });
    sceneKeyframes.push({
      timeMs: stageStart + steps[index].transitionMs,
      value: sceneStateForStep(index),
    });
  }
  sceneKeyframes.push({
    timeMs: durationMs,
    value: sceneStateForStep(steps.length - 1),
  });

  return {
    id: "home-overview",
    durationMs,
    checkpoints: steps.map((step, index) => ({
      id: step.id,
      label: step.label,
      description: step.caption,
      timeMs: index * HOME_OVERVIEW_STAGE_MS,
    })),
    tracks: {
      captions: steps.map((step, index) => ({
        timeMs: index * HOME_OVERVIEW_STAGE_MS,
        value: { id: step.id, text: step.caption, ariaLive: "polite" },
      })),
      equationHighlights: steps.map((step, index) => ({
        timeMs: index * HOME_OVERVIEW_STAGE_MS,
        value: [
          {
            equationId: step.equation ?? step.id,
            targets: [step.visualCue],
            emphasis: "primary" as const,
          },
        ],
      })),
      objects: { scene: sceneKeyframes },
    },
  };
}

export const HOME_OVERVIEW_TIMELINE = buildHomeOverviewTimeline();

export function sampleHomeOverviewFrame(
  timeMs: number,
  reducedMotion: boolean,
): TimelineFrame<HomeOverviewObjects, never> {
  if (!reducedMotion) {
    return sampleTimeline(HOME_OVERVIEW_TIMELINE, timeMs);
  }

  const clampedTime = Math.max(
    0,
    Math.min(HOME_OVERVIEW_TIMELINE.durationMs, timeMs),
  );
  const stageIndex = Math.min(
    HOME_OVERVIEW.length - 1,
    Math.floor(clampedTime / HOME_OVERVIEW_STAGE_MS),
  );
  const endpointTime = Math.max(
    clampedTime,
    homeOverviewStageEndpoint(stageIndex),
  );
  return sampleTimeline(HOME_OVERVIEW_TIMELINE, endpointTime, {
    reducedMotion: true,
  });
}

function Scene({
  frame,
  step,
}: {
  frame: TimelineFrame<HomeOverviewObjects, never>;
  step: (typeof HOME_OVERVIEW)[number];
}) {
  const scene = frame.objects.scene ?? sceneStateForStep(0);
  const { a, b, c, d } = scene.grid;
  const gridTransform = `translate(120 350) matrix(${a} ${b} ${c} ${d} 0 0) translate(-120 -350)`;

  return (
    <svg
      viewBox="0 0 560 450"
      role="img"
      aria-label={`${step.label}. ${step.caption}`}
      data-reduced-motion={frame.reducedMotion ? "true" : "false"}
    >
      <defs>
        <pattern
          id="overview-grid"
          width="44"
          height="44"
          patternUnits="userSpaceOnUse"
        >
          <path d="M44 0H0V44" fill="none" stroke="#31545a" strokeWidth="1" />
        </pattern>
        <marker
          id="overview-arrow-teal"
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
        >
          <path d="M0 0L8 4 0 8Z" fill="#44d6bf" />
        </marker>
        <marker
          id="overview-arrow-violet"
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
        >
          <path d="M0 0L8 4 0 8Z" fill="#a991ff" />
        </marker>
        <marker
          id="overview-arrow-coral"
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
        >
          <path d="M0 0L8 4 0 8Z" fill="#ff7d61" />
        </marker>
      </defs>
      <g
        data-testid="overview-linear-grid"
        data-linear-map={`${a},${b},${c},${d}`}
        opacity={scene.grid.opacity}
        transform={gridTransform}
      >
        <rect
          x="-420"
          y="-350"
          width="1400"
          height="1200"
          fill="url(#overview-grid)"
        />
      </g>
      <line x1="45" y1="350" x2="520" y2="350" stroke="#718f92" />
      <line x1="120" y1="410" x2="120" y2="42" stroke="#718f92" />
      <g opacity={scene.vectorOneOpacity}>
        <line
          x1="120"
          y1="350"
          x2="272"
          y2="188"
          stroke="#44d6bf"
          strokeWidth="5"
          markerEnd="url(#overview-arrow-teal)"
        />
        <text x="284" y="182" fill="#44d6bf" fontFamily="monospace">
          v₁
        </text>
      </g>
      <g opacity={scene.vectorTwoOpacity}>
        <line
          x1="120"
          y1="350"
          x2="232"
          y2="276"
          stroke="#a991ff"
          strokeWidth="5"
          markerEnd="url(#overview-arrow-violet)"
        />
        <text x="238" y="276" fill="#a991ff" fontFamily="monospace">
          v₂
        </text>
      </g>
      <g opacity={scene.combinationOpacity}>
        <line
          x1="120"
          y1="350"
          x2="360"
          y2="112"
          stroke="#ff7d61"
          strokeWidth="6"
          markerEnd="url(#overview-arrow-coral)"
        />
        <text x="374" y="106" fill="#ff7d61" fontFamily="monospace">
          2v₁ − v₂
        </text>
      </g>
      <g opacity={scene.columnsOpacity} transform="translate(350 265)">
        <path d="M0 0v100M82 0v100" stroke="#f5f1e7" strokeWidth="2" />
        <text x="13" y="28" fill="#44d6bf" fontSize="23" fontFamily="monospace">
          2 1
        </text>
        <text x="13" y="68" fill="#a991ff" fontSize="23" fontFamily="monospace">
          3 1
        </text>
        <text
          x="-2"
          y="119"
          fill="#9bb1b1"
          fontSize="12"
          fontFamily="monospace"
        >
          A = [ v₁ v₂ ]
        </text>
      </g>
      <g opacity={scene.systemOpacity}>
        <rect
          x="285"
          y="292"
          width="198"
          height="72"
          rx="15"
          fill="#0d2a30"
          stroke="#31545a"
        />
        <text
          x="314"
          y="336"
          fill="#fff6d6"
          fontSize="27"
          fontFamily="monospace"
        >
          Ax = b
        </text>
      </g>
      <g opacity={scene.augmentedOpacity} transform="translate(276 122)">
        <path d="M0 0v150M215 0v150" stroke="#f5f1e7" strokeWidth="2" />
        {[0, 1, 2].map((row) => (
          <g key={row}>
            <text
              x="20"
              y={35 + row * 44}
              fill="#d4e0df"
              fontSize="22"
              fontFamily="monospace"
            >
              {row === 0 ? "2 1 │ 5" : row === 1 ? "0 1 │ 1" : "0 0 │ 0"}
            </text>
            {row < 2 ? (
              <circle
                cx={27 + row * 42}
                cy={28 + row * 44}
                r="16"
                fill="none"
                stroke="#f3c759"
                strokeWidth="3"
                opacity={scene.pivotsOpacity}
              />
            ) : null}
          </g>
        ))}
        <text
          x="18"
          y="178"
          fill="#f3c759"
          fontFamily="monospace"
          opacity={scene.rankOpacity}
        >
          rank(A) = 2
        </text>
      </g>
      <g opacity={scene.basisOpacity}>
        <rect
          x="38"
          y="68"
          width="192"
          height="76"
          rx="18"
          fill="#102f35"
          stroke="#44d6bf"
        />
        <text x="62" y="99" fill="#fff" fontFamily="monospace">
          basis = &#123;v₁,v₂&#125;
        </text>
        <text x="62" y="124" fill="#9bb1b1" fontSize="12">
          independent + spanning
        </text>
      </g>
    </svg>
  );
}

export function HomeOverview() {
  const [timeMs, setTimeMs] = useState(0);
  const [playing, setPlaying] = useState(true);
  const previousTickRef = useRef<number | null>(null);
  const storedReducedMotion = useLabStore((state) => state.reducedMotion);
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
  const frame = useMemo(
    () => sampleHomeOverviewFrame(timeMs, reducedMotion),
    [reducedMotion, timeMs],
  );
  const activeStepIndex = Math.max(
    0,
    HOME_OVERVIEW.findIndex(({ id }) => id === frame.caption?.id),
  );
  const activeStep = HOME_OVERVIEW[activeStepIndex];

  useEffect(() => {
    if (!playing) {
      previousTickRef.current = null;
      return;
    }

    previousTickRef.current = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const previous = previousTickRef.current ?? now;
      previousTickRef.current = now;
      const elapsed = Math.max(0, now - previous);
      setTimeMs((current) => {
        const next = current + elapsed;
        return next >= HOME_OVERVIEW_TIMELINE.durationMs
          ? next % HOME_OVERVIEW_TIMELINE.durationMs
          : next;
      });
    }, 16);

    return () => window.clearInterval(id);
  }, [playing]);

  const seekToStep = (index: number) => {
    const boundedIndex = Math.max(0, Math.min(HOME_OVERVIEW.length - 1, index));
    setTimeMs(homeOverviewStageEndpoint(boundedIndex));
    setPlaying(false);
  };

  return (
    <div className="overview-card">
      <div className="overview-header">
        <span>
          One connected story · {activeStepIndex + 1}/{HOME_OVERVIEW.length}
        </span>
        <div>
          <button type="button" onClick={() => seekToStep(0)}>
            <RotateCcw size={13} aria-hidden="true" /> Restart
          </button>
          <button type="button" onClick={() => setPlaying((value) => !value)}>
            {playing ? (
              <Pause size={13} aria-hidden="true" />
            ) : (
              <Play size={13} aria-hidden="true" />
            )}{" "}
            {playing ? "Pause" : "Play"}
          </button>
        </div>
      </div>
      <div className="overview-stage">
        <Scene frame={frame} step={activeStep} />
      </div>
      <div className="overview-caption" aria-live="polite">
        <strong>{activeStep.label}</strong>
        <span>{activeStep.caption}</span>
        <MathText expression={activeStep.equation} />
      </div>
      <div className="overview-progress" aria-label="Overview checkpoints">
        {HOME_OVERVIEW.map(({ id, label }, index) => (
          <button
            key={id}
            className={index === activeStepIndex ? "active" : ""}
            type="button"
            onClick={() => seekToStep(index)}
            aria-current={index === activeStepIndex ? "step" : undefined}
            aria-label={`Show checkpoint ${index + 1}: ${label}`}
          />
        ))}
      </div>
      <div className="overview-navigation">
        <button
          type="button"
          disabled={activeStepIndex === 0}
          onClick={() => seekToStep(activeStepIndex - 1)}
        >
          <ChevronLeft size={14} aria-hidden="true" /> Previous
        </button>
        <button
          type="button"
          onClick={() => seekToStep(HOME_OVERVIEW.length - 1)}
        >
          Skip to basis
        </button>
        <button
          type="button"
          disabled={activeStepIndex === HOME_OVERVIEW.length - 1}
          onClick={() => seekToStep(activeStepIndex + 1)}
        >
          Next <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
