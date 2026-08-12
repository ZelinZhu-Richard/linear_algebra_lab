"use client";

import {
  useId,
  useMemo,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

export interface Vector2D {
  x: number;
  y: number;
  label: string;
  role?: "original" | "secondary" | "result" | "target" | "redundant";
  dashed?: boolean;
  /** Optional SVG-pixel nudge for labels that intentionally share endpoints. */
  labelOffset?: { readonly x?: number; readonly y?: number };
}

interface CoordinatePlaneProps {
  vectors: Vector2D[];
  bounds?: number;
  showComponents?: boolean;
  showParallelogram?: boolean;
  spanDimension?: 0 | 1 | 2;
  onVectorChange?: (index: number, vector: { x: number; y: number }) => void;
  snap?: number;
  lines?: Array<{
    a: number;
    b: number;
    c: number;
    label: string;
    role?: "original" | "secondary" | "error";
  }>;
}

const roleColor: Record<NonNullable<Vector2D["role"]>, string> = {
  original: "var(--vector)",
  secondary: "var(--secondary)",
  result: "var(--transformed)",
  target: "var(--target)",
  redundant: "var(--redundant)",
};

export function CoordinatePlane({
  vectors,
  bounds = 6,
  showComponents = true,
  showParallelogram = false,
  spanDimension,
  onVectorChange,
  snap = 0.5,
  lines = [],
}: CoordinatePlaneProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const markerPrefix = useId().replaceAll(":", "");
  const size = 560;
  const center = size / 2;
  const unit = size / (bounds * 2);
  const point = (x: number, y: number) => ({
    x: center + x * unit,
    y: center - y * unit,
  });
  const ticks = useMemo(
    () => Array.from({ length: bounds * 2 + 1 }, (_, index) => index - bounds),
    [bounds],
  );

  const drag = (index: number, event: PointerEvent<SVGCircleElement>) => {
    if (!onVectorChange || !svgRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * size;
    const y = ((event.clientY - rect.top) / rect.height) * size;
    const worldX = Math.max(-bounds, Math.min(bounds, (x - center) / unit));
    const worldY = Math.max(-bounds, Math.min(bounds, (center - y) / unit));
    onVectorChange(index, {
      x: Math.round(worldX / snap) * snap,
      y: Math.round(worldY / snap) * snap,
    });
  };

  const nudge = (
    index: number,
    vector: Vector2D,
    event: KeyboardEvent<SVGCircleElement>,
  ) => {
    if (
      !onVectorChange ||
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
    )
      return;
    event.preventDefault();
    const amount = snap * (event.shiftKey ? 2 : 1);
    const dx =
      event.key === "ArrowLeft"
        ? -amount
        : event.key === "ArrowRight"
          ? amount
          : 0;
    const dy =
      event.key === "ArrowDown"
        ? -amount
        : event.key === "ArrowUp"
          ? amount
          : 0;
    onVectorChange(index, {
      x: Math.max(-bounds, Math.min(bounds, vector.x + dx)),
      y: Math.max(-bounds, Math.min(bounds, vector.y + dy)),
    });
  };

  const spanVector = vectors.find(
    (vector) => Math.hypot(vector.x, vector.y) > 1e-9,
  );
  return (
    <svg
      ref={svgRef}
      className="coordinate-plane"
      viewBox={`0 0 ${size} ${size}`}
      role={onVectorChange ? "group" : "img"}
      aria-label="Equal-scale Cartesian coordinate plane"
    >
      <defs>
        {Object.entries(roleColor).map(([role, color]) => (
          <marker
            key={role}
            id={`${markerPrefix}-${role}`}
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill={color} />
          </marker>
        ))}
        <pattern
          id={`${markerPrefix}-grid`}
          width={unit}
          height={unit}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M ${unit} 0 L 0 0 0 ${unit}`}
            fill="none"
            stroke="var(--grid)"
            strokeWidth="1"
          />
        </pattern>
        <pattern
          id={`${markerPrefix}-hatch`}
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="12"
            stroke="var(--vector)"
            strokeWidth="3"
            opacity="0.18"
          />
        </pattern>
      </defs>
      <rect width={size} height={size} rx="22" fill="var(--canvas)" />
      <rect
        width={size}
        height={size}
        rx="22"
        fill={`url(#${markerPrefix}-grid)`}
      />
      {spanDimension === 2 ? (
        <rect
          x="0"
          y="0"
          width={size}
          height={size}
          fill={`url(#${markerPrefix}-hatch)`}
        />
      ) : null}
      {spanDimension === 1 && spanVector
        ? (() => {
            const length = Math.hypot(spanVector.x, spanVector.y);
            const dx = (spanVector.x / length) * bounds * 2;
            const dy = (spanVector.y / length) * bounds * 2;
            const start = point(-dx, -dy);
            const end = point(dx, dy);
            return (
              <line
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                stroke="var(--vector)"
                strokeWidth="10"
                opacity="0.16"
              />
            );
          })()
        : null}
      <line
        x1="0"
        y1={center}
        x2={size}
        y2={center}
        stroke="var(--axis)"
        strokeWidth="1.8"
      />
      <line
        x1={center}
        y1="0"
        x2={center}
        y2={size}
        stroke="var(--axis)"
        strokeWidth="1.8"
      />
      {ticks
        .filter((tick) => tick !== 0 && tick % 2 === 0)
        .map((tick) => (
          <g key={tick} className="axis-label">
            <text x={center + tick * unit} y={center + 18} textAnchor="middle">
              {tick}
            </text>
            <text x={center - 10} y={center - tick * unit + 4} textAnchor="end">
              {tick}
            </text>
          </g>
        ))}
      {lines.map((line) => {
        const color =
          line.role === "error"
            ? "var(--error)"
            : line.role === "secondary"
              ? "var(--secondary)"
              : "var(--vector)";
        const candidates: Array<{ x: number; y: number }> = [];
        if (Math.abs(line.b) > 1e-9) {
          candidates.push(
            { x: -bounds, y: (line.c + line.a * bounds) / line.b },
            { x: bounds, y: (line.c - line.a * bounds) / line.b },
          );
        } else if (Math.abs(line.a) > 1e-9) {
          const x = line.c / line.a;
          candidates.push({ x, y: -bounds }, { x, y: bounds });
        }
        const [start, end] = candidates.map((candidate) =>
          point(candidate.x, candidate.y),
        );
        return start && end ? (
          <g key={line.label}>
            <line
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke={color}
              strokeWidth="3"
            />
            <text x={end.x - 8} y={end.y - 10} textAnchor="end" fill={color}>
              {line.label}
            </text>
          </g>
        ) : null;
      })}
      {showParallelogram && vectors.length >= 2
        ? (() => {
            const a = point(vectors[0].x, vectors[0].y);
            const b = point(vectors[1].x, vectors[1].y);
            const sum = point(
              vectors[0].x + vectors[1].x,
              vectors[0].y + vectors[1].y,
            );
            return (
              <polygon
                points={`${center},${center} ${a.x},${a.y} ${sum.x},${sum.y} ${b.x},${b.y}`}
                fill="var(--vector-soft)"
                stroke="var(--vector)"
                strokeDasharray="7 7"
              />
            );
          })()
        : null}
      {vectors.map((vector, index) => {
        const end = point(vector.x, vector.y);
        const color =
          roleColor[vector.role ?? (index === 0 ? "original" : "secondary")];
        const marker = `${markerPrefix}-${vector.role ?? (index === 0 ? "original" : "secondary")}`;
        return (
          <g key={`${vector.label}-${index}`}>
            {showComponents ? (
              <>
                <line
                  x1={center}
                  y1={end.y}
                  x2={end.x}
                  y2={end.y}
                  stroke={color}
                  strokeDasharray="5 6"
                  opacity="0.55"
                />
                <line
                  x1={end.x}
                  y1={center}
                  x2={end.x}
                  y2={end.y}
                  stroke={color}
                  strokeDasharray="5 6"
                  opacity="0.55"
                />
              </>
            ) : null}
            <line
              x1={center}
              y1={center}
              x2={end.x}
              y2={end.y}
              stroke={color}
              strokeWidth={vector.role === "result" ? 5 : 4}
              strokeDasharray={vector.dashed ? "9 7" : undefined}
              markerEnd={`url(#${marker})`}
            />
            <text
              x={
                end.x +
                (vector.x >= 0 ? 12 : -12) +
                (vector.labelOffset?.x ?? 0)
              }
              y={end.y - 10 + (vector.labelOffset?.y ?? 0)}
              textAnchor={vector.x >= 0 ? "start" : "end"}
              fill={color}
            >
              {vector.label}
            </text>
            {onVectorChange && vector.role !== "result" ? (
              <circle
                cx={end.x}
                cy={end.y}
                r="13"
                fill="transparent"
                stroke={color}
                strokeWidth="2"
                className="vector-handle"
                role="button"
                tabIndex={0}
                aria-label={`Move ${vector.label}; x ${vector.x}, y ${vector.y}. Drag it or use the arrow keys.`}
                onKeyDown={(event) => nudge(index, vector, event)}
                onPointerDown={(event) => drag(index, event)}
                onPointerMove={(event) =>
                  event.currentTarget.hasPointerCapture(event.pointerId) &&
                  drag(index, event)
                }
              />
            ) : null}
          </g>
        );
      })}
      <circle cx={center} cy={center} r="4" fill="var(--paper)" />
      <text
        x={size - 16}
        y={center - 10}
        textAnchor="end"
        className="axis-title"
      >
        x
      </text>
      <text x={center + 12} y="20" className="axis-title">
        y
      </text>
    </svg>
  );
}
