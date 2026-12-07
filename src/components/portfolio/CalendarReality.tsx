"use client";
import { useMemo } from "react";
import { Card, CardTitle, Meter } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import type { Cadence } from "@/lib/types";
import { cn } from "@/lib/utils";

const CADENCES: { key: Cadence; label: string }[] = [
  { key: "weekly", label: "Weekly" },
  { key: "quarterly", label: "Quarterly" },
  { key: "annual", label: "Annual" },
  { key: "multi-year", label: "Every few years" },
];

export function CalendarReality() {
  const data = useLifeStore((s) => s.data);
  const { allocations, experiences } = data;

  const buckets = useMemo(
    () =>
      CADENCES.map((c) => {
        const items = experiences.filter((e) => !e.completed && e.cadence === c.key);
        const days = items.reduce((s, e) => s + (e.durationDays ?? 0), 0);
        return { ...c, count: items.length, days };
      }),
    [experiences],
  );

  const rows = useMemo(() => {
    const maxDays = Math.max(1, ...allocations.map((a) => a.daysPerYear));
    return allocations
      .map((a) => {
        const scaled = (a.daysPerYear / maxDays) * 10;
        return { a, scaled, gap: a.importance - scaled };
      })
      .sort((x, y) => y.gap - x.gap);
  }, [allocations]);

  return (
    <Card>
      <CardTitle hint="Priorities, converted into calendar">Calendar reality</CardTitle>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {buckets.map((b) => (
          <div key={b.key} className="rounded-xl border border-border p-3">
            <div className="text-[11px] uppercase tracking-wider text-fg-faint">{b.label}</div>
            <div className="mt-1 font-serif text-xl tnum text-fg">{b.count}</div>
            <div className="text-xs text-fg-muted">
              {b.count === 1 ? "experience" : "experiences"} · {b.days} days
            </div>
          </div>
        ))}
      </div>

      <div className="mb-2 text-[11px] uppercase tracking-wider text-fg-faint">Priority allocation gap</div>
      <div className="divide-y divide-border/60">
        {rows.map(({ a, scaled, gap }) => (
          <div key={a.category} className="grid grid-cols-1 items-center gap-2 py-2.5 md:grid-cols-[1fr_200px_200px_72px] md:gap-4">
            <div className="text-sm text-fg-muted">
              <span className="font-medium text-fg">{a.category}</span>: importance {a.importance}/10, {a.daysPerYear} days/year, ~{a.hoursPerWeek} h/week.
            </div>
            <div className="flex items-center gap-2">
              <span className="w-16 text-[11px] text-fg-faint">Importance</span>
              <Meter value={a.importance / 10} tone="accent" />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-16 text-[11px] text-fg-faint">Allocation</span>
              <Meter value={scaled / 10} tone="ochre" />
            </div>
            <div className={cn("text-right text-xs tnum", gap > 2 ? "text-ochre" : "text-fg-faint")}>
              {gap > 0 ? "+" : ""}
              {gap.toFixed(1)}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-fg-faint">Allocation is days per year scaled 0–10 relative to the largest category. Gap = importance − scaled allocation.</p>
    </Card>
  );
}
