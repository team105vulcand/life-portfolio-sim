"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Badge, Meter } from "@/components/ui/primitives";
import { ClassificationBadge } from "@/components/experiences/ClassificationBadge";
import { opportunityAt, type Priority } from "@/lib/model/scoring";
import { AGE_MAX, AGE_MIN } from "@/lib/model/curves";
import { formatCompact } from "@/lib/model/finance";
import { pct } from "@/lib/utils";
import type { Experience, FactorCurve, ProductivityTag } from "@/lib/types";

export const PRODUCTIVITY_LABELS: Record<ProductivityTag, string> = {
  "economically-productive": "Economically productive",
  "experientially-productive": "Experientially productive",
  both: "Economically + experientially productive",
  neither: "Neither",
};

export const PRODUCTIVITY_SHORT: Record<ProductivityTag, string> = {
  "economically-productive": "Economic",
  "experientially-productive": "Experiential",
  both: "Both",
  neither: "Neither",
};

export const CADENCE_LABELS: Record<NonNullable<Experience["cadence"]>, string> = {
  weekly: "Weekly",
  quarterly: "Quarterly",
  annual: "Annual",
  "multi-year": "Multi-year",
};

/** Tiny opportunity curve, ages 18–80, with the current-age marker. */
export function OpportunitySparkline({
  exp,
  factorCurves,
  currentAge,
  width = 120,
  height = 32,
  className,
}: {
  exp: Experience;
  factorCurves: FactorCurve[];
  currentAge: number;
  width?: number;
  height?: number;
  className?: string;
}) {
  const { path, marker } = useMemo(() => {
    const pts: string[] = [];
    const x = (age: number) => ((age - AGE_MIN) / (AGE_MAX - AGE_MIN)) * width;
    const y = (v: number) => 2 + (1 - v) * (height - 4);
    for (let a = AGE_MIN; a <= AGE_MAX; a += 2) {
      pts.push(`${pts.length ? "L" : "M"}${x(a).toFixed(1)},${y(opportunityAt(exp, a, factorCurves)).toFixed(1)}`);
    }
    const now = opportunityAt(exp, currentAge, factorCurves);
    return { path: pts.join(" "), marker: { x: x(currentAge), y: y(now) } };
  }, [exp, factorCurves, currentAge, width, height]);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={className} aria-hidden>
      <line x1={0} x2={width} y1={height - 2} y2={height - 2} stroke="var(--border)" strokeWidth={1} />
      <path d={path} fill="none" stroke="var(--ochre)" strokeWidth={1.5} strokeLinejoin="round" />
      <line x1={marker.x} x2={marker.x} y1={2} y2={height - 2} stroke="var(--fg-faint)" strokeWidth={1} strokeDasharray="2 2" />
      <circle cx={marker.x} cy={marker.y} r={2.5} fill="var(--fg)" />
    </svg>
  );
}

export function ExperienceCard({
  exp,
  p,
  factorCurves,
  currentAge,
  horizonYears,
  onOpen,
}: {
  exp: Experience;
  p: Priority;
  factorCurves: FactorCurve[];
  currentAge: number;
  horizonYears: number;
  onOpen: (id: string) => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(exp.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(exp.id);
        }
      }}
      className="group flex cursor-pointer flex-col rounded-2xl border border-border bg-elev p-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-medium leading-snug text-fg">{exp.name}</h3>
          {exp.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fg-muted">{exp.description}</p>
          )}
        </div>
        {exp.completed ? <Badge tone="moss">Completed</Badge> : <ClassificationBadge classification={p.classification} />}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge>{exp.category}</Badge>
        {exp.people.map((person) => (
          <Badge key={person} tone="slate">
            {person}
          </Badge>
        ))}
        <Badge tone={exp.productivity === "neither" ? "neutral" : "moss"}>{PRODUCTIVITY_SHORT[exp.productivity]}</Badge>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-xs tnum">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-fg-faint">Cost</div>
          <div className="mt-0.5 text-fg">{formatCompact(exp.estimatedCost)}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-fg-faint">Cadence</div>
          <div className="mt-0.5 text-fg">{exp.cadence ? CADENCE_LABELS[exp.cadence] : "Once"}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-fg-faint">Age</div>
          <div className="mt-0.5 text-fg">{exp.completed ? exp.ageAtCompletion ?? "—" : exp.targetAge ?? "—"}</div>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex items-baseline justify-between text-xs">
          <span className="text-fg-muted">Intrinsic value</span>
          <span className="tnum text-accent">{p.intrinsic.toFixed(1)}</span>
        </div>
        <Meter value={p.intrinsic / 10} />
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="text-xs">
          <div className="text-[10px] uppercase tracking-wider text-fg-faint">Opportunity now → +{horizonYears}y</div>
          <div className="mt-0.5 tnum text-ochre">
            {pct(p.expiration.now)} → {pct(p.expiration.future)}
          </div>
        </div>
        <OpportunitySparkline exp={exp} factorCurves={factorCurves} currentAge={currentAge} />
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
        <span className="text-fg-faint">Priority {p.timeAdjusted.toFixed(1)}</span>
        <Link
          href={`/simulator?id=${exp.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-accent hover:underline"
        >
          Simulate delay →
        </Link>
      </div>
    </div>
  );
}
