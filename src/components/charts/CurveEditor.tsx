"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import type { CurvePoint, CurvePreset } from "@/lib/types";
import { AGE_MAX, AGE_MIN, CURVE_PRESETS, interpolate, presetCurve, sampleCurve, smoothPoints } from "@/lib/model/curves";
import { Button, Select } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type Props = {
  points: CurvePoint[];
  onChange: (points: CurvePoint[]) => void;
  preset?: CurvePreset;
  onPresetChange?: (preset: CurvePreset) => void;
  currentAge?: number;
  markerAge?: number;
  /** faint reference curves drawn behind */
  references?: { label: string; points: CurvePoint[]; color?: string }[];
  height?: number;
  yLabel?: string;
  readOnly?: boolean;
  color?: string;
  className?: string;
  showToolbar?: boolean;
};

const PAD = { l: 34, r: 12, t: 12, b: 26 };

export function CurveEditor({
  points,
  onChange,
  preset,
  onPresetChange,
  currentAge,
  markerAge,
  references = [],
  height = 220,
  yLabel = "Opportunity",
  readOnly,
  color = "var(--accent)",
  className,
  showToolbar = true,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const H = height;
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;

  const x = useCallback((age: number) => PAD.l + ((age - AGE_MIN) / (AGE_MAX - AGE_MIN)) * iw, [iw]);
  const y = useCallback((v: number) => PAD.t + (1 - v) * ih, [ih]);

  const toData = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return { age: AGE_MIN, opportunity: 0 };
      const rect = svg.getBoundingClientRect();
      const px = ((clientX - rect.left) / rect.width) * W;
      const py = ((clientY - rect.top) / rect.height) * H;
      const age = Math.round(AGE_MIN + ((px - PAD.l) / iw) * (AGE_MAX - AGE_MIN));
      const v = 1 - (py - PAD.t) / ih;
      return {
        age: Math.max(AGE_MIN, Math.min(AGE_MAX, age)),
        opportunity: Math.max(0, Math.min(1, Math.round(v * 100) / 100)),
      };
    },
    [iw, ih, H],
  );

  const sorted = useMemo(() => [...points].sort((a, b) => a.age - b.age), [points]);
  const path = useMemo(() => {
    const s = sampleCurve(sorted, AGE_MIN, AGE_MAX, 1);
    return s.map((p, i) => `${i ? "L" : "M"}${x(p.age).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  }, [sorted, x, y]);
  const area = `${path} L${x(AGE_MAX)},${y(0)} L${x(AGE_MIN)},${y(0)} Z`;

  const onPointerMove = (e: React.PointerEvent) => {
    if (drag === null || readOnly) return;
    const d = toData(e.clientX, e.clientY);
    const next = sorted.map((p, i) => {
      if (i !== drag) return p;
      const lo = i > 0 ? sorted[i - 1].age + 1 : AGE_MIN;
      const hi = i < sorted.length - 1 ? sorted[i + 1].age - 1 : AGE_MAX;
      const isEnd = i === 0 || i === sorted.length - 1;
      return { age: isEnd ? p.age : Math.max(lo, Math.min(hi, d.age)), opportunity: d.opportunity };
    });
    onChange(next);
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    if (readOnly) return;
    const d = toData(e.clientX, e.clientY);
    if (sorted.some((p) => Math.abs(p.age - d.age) < 1)) return;
    onChange([...sorted, d].sort((a, b) => a.age - b.age));
    onPresetChange?.("custom");
  };

  const removePoint = (i: number) => {
    if (readOnly || sorted.length <= 2 || i === 0 || i === sorted.length - 1) return;
    onChange(sorted.filter((_, j) => j !== i));
    onPresetChange?.("custom");
  };

  const ticks = [20, 30, 40, 50, 60, 70, 80];

  return (
    <div className={cn("w-full", className)}>
      {showToolbar && !readOnly && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {onPresetChange && (
            <Select
              value={preset ?? "custom"}
              onChange={(e) => {
                const p = e.target.value as CurvePreset;
                onPresetChange(p);
                if (p !== "custom") onChange(presetCurve(p).controlPoints);
              }}
              className="h-8 text-xs"
            >
              {(Object.keys(CURVE_PRESETS) as (keyof typeof CURVE_PRESETS)[]).map((k) => (
                <option key={k} value={k}>
                  {CURVE_PRESETS[k].label}
                </option>
              ))}
              <option value="custom">Custom</option>
            </Select>
          )}
          <Button size="sm" onClick={() => { onChange(smoothPoints(sorted)); onPresetChange?.("custom"); }}>
            Smooth
          </Button>
          {preset && preset !== "custom" && (
            <Button size="sm" variant="ghost" onClick={() => onChange(presetCurve(preset).controlPoints)}>
              Reset
            </Button>
          )}
          <span className="ml-auto text-[11px] text-fg-faint">Drag points · double-click to add · right-click to remove</span>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full select-none touch-none"
        style={{ height }}
        onPointerMove={onPointerMove}
        onPointerUp={() => setDrag(null)}
        onPointerLeave={() => setDrag(null)}
        onDoubleClick={onDoubleClick}
      >
        <defs>
          <linearGradient id="curveFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeDasharray={v === 0 ? "" : "2 4"} />
            <text x={PAD.l - 6} y={y(v) + 3} fontSize="10" textAnchor="end" fill="var(--fg-faint)">
              {Math.round(v * 100)}%
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <text key={t} x={x(t)} y={H - 8} fontSize="10" textAnchor="middle" fill="var(--fg-faint)">
            {t}
          </text>
        ))}
        <text x={PAD.l} y={PAD.t - 2} fontSize="9" fill="var(--fg-faint)">
          {yLabel}
        </text>

        {references.map((r, i) => {
          const s = sampleCurve(r.points, AGE_MIN, AGE_MAX, 1);
          const d = s.map((p, j) => `${j ? "L" : "M"}${x(p.age).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
          return <path key={i} d={d} fill="none" stroke={r.color ?? "var(--fg-faint)"} strokeWidth="1" strokeDasharray="3 3" opacity="0.7" />;
        })}

        <path d={area} fill="url(#curveFill)" />
        <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />

        {currentAge !== undefined && (
          <g>
            <line x1={x(currentAge)} x2={x(currentAge)} y1={PAD.t} y2={y(0)} stroke="var(--fg)" strokeWidth="1" opacity="0.5" />
            <circle cx={x(currentAge)} cy={y(interpolate(sorted, currentAge))} r="3.5" fill="var(--fg)" />
            <text x={x(currentAge) + 5} y={PAD.t + 10} fontSize="10" fill="var(--fg-muted)">
              now {Math.round(interpolate(sorted, currentAge) * 100)}%
            </text>
          </g>
        )}
        {markerAge !== undefined && markerAge !== currentAge && (
          <g>
            <line x1={x(markerAge)} x2={x(markerAge)} y1={PAD.t} y2={y(0)} stroke="var(--ochre)" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx={x(markerAge)} cy={y(interpolate(sorted, markerAge))} r="3.5" fill="var(--ochre)" />
            <text x={x(markerAge) + 5} y={PAD.t + 22} fontSize="10" fill="var(--ochre)">
              {markerAge}: {Math.round(interpolate(sorted, markerAge) * 100)}%
            </text>
          </g>
        )}

        {!readOnly &&
          sorted.map((p, i) => (
            <g key={i}>
              <circle
                cx={x(p.age)}
                cy={y(p.opportunity)}
                r={hover === i || drag === i ? 7 : 5}
                fill="var(--bg-elev)"
                stroke={color}
                strokeWidth="2"
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  (e.target as Element).setPointerCapture?.(e.pointerId);
                  setDrag(i);
                  onPresetChange?.("custom");
                }}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removePoint(i);
                }}
              />
              {(hover === i || drag === i) && (
                <text x={x(p.age)} y={y(p.opportunity) - 11} fontSize="10" textAnchor="middle" fill="var(--fg)">
                  {p.age} · {Math.round(p.opportunity * 100)}%
                </text>
              )}
            </g>
          ))}
      </svg>
    </div>
  );
}
