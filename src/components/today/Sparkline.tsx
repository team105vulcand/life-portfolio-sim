"use client";
import { AGE_MAX, AGE_MIN } from "@/lib/model/curves";
import { opportunityAt } from "@/lib/model/scoring";
import type { Experience, FactorCurve } from "@/lib/types";

/** Tiny inline SVG of the opportunity curve from 18–80 with a marker at the current age. */
export function OpportunitySparkline({
  exp,
  factorCurves,
  currentAge,
  width = 160,
  height = 36,
}: {
  exp: Experience;
  factorCurves: FactorCurve[];
  currentAge: number;
  width?: number;
  height?: number;
}) {
  const pad = 2;
  const span = AGE_MAX - AGE_MIN;
  const x = (age: number) => pad + ((age - AGE_MIN) / span) * (width - pad * 2);
  const y = (v: number) => height - pad - v * (height - pad * 2);
  const pts: string[] = [];
  for (let a = AGE_MIN; a <= AGE_MAX; a++) pts.push(`${x(a).toFixed(1)},${y(opportunityAt(exp, a, factorCurves)).toFixed(1)}`);
  const line = `M${pts.join(" L")}`;
  const area = `${line} L${x(AGE_MAX).toFixed(1)},${height - pad} L${x(AGE_MIN).toFixed(1)},${height - pad} Z`;
  const cx = x(currentAge);
  const cy = y(opportunityAt(exp, currentAge, factorCurves));
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0" aria-hidden>
      <path d={area} fill="var(--ochre)" opacity={0.12} />
      <path d={line} fill="none" stroke="var(--ochre)" strokeWidth={1.25} />
      <line x1={cx} x2={cx} y1={pad} y2={height - pad} stroke="var(--fg-faint)" strokeWidth={1} strokeDasharray="2 2" />
      <circle cx={cx} cy={cy} r={2.5} fill="var(--ochre)" />
    </svg>
  );
}
