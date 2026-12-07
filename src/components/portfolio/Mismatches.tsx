"use client";
import { useMemo } from "react";
import { Card, CardTitle } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { describeLevel } from "@/lib/model/scoring";
import { cn, pct } from "@/lib/utils";
import { categoryPressure, DIMENSIONS, importanceShares, shares, type Dimension } from "./shared";

export function Mismatches({ dimension }: { dimension: Dimension }) {
  const data = useLifeStore((s) => s.data);
  const { allocations, experiences, profile, factorCurves } = data;
  const dim = DIMENSIONS.find((d) => d.key === dimension)!;

  const rows = useMemo(() => {
    const imp = importanceShares(allocations);
    const alloc = shares(allocations, dimension);
    return allocations
      .map((a) => {
        const gap = imp[a.category] - alloc[a.category];
        const pressure = categoryPressure(experiences, a.category, profile.currentAge, profile.horizonYears, factorCurves);
        return { a, importance: imp[a.category], allocation: alloc[a.category], gap, pressure };
      })
      .sort((x, y) => y.gap - x.gap);
  }, [allocations, dimension, experiences, profile.currentAge, profile.horizonYears, factorCurves]);

  const top = rows.filter((r) => r.gap > 0).slice(0, 3);
  const allocLevel = (share: number, imp: number) => (share >= imp ? "matched" : share >= imp * 0.6 ? "moderate" : "low");

  return (
    <Card>
      <CardTitle hint={`Allocation measured in ${dim.label.toLowerCase()}`}>Mismatches</CardTitle>
      <div className="mb-5 space-y-1.5">
        {top.map((r) => (
          <div key={r.a.category} className="text-sm text-fg-muted">
            <span className="font-medium text-fg">{r.a.category}</span>
            {" — "}Importance: {r.a.importance}/10 · Current allocation: {allocLevel(r.allocation, r.importance)} · Expiration pressure:{" "}
            {describeLevel(r.pressure, 1).toLowerCase()}
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-fg-faint">
              <th className="py-2 pr-3 font-medium">Category</th>
              <th className="py-2 pr-3 font-medium">Importance</th>
              <th className="py-2 pr-3 font-medium">Allocation share</th>
              <th className="py-2 pr-3 font-medium">Gap</th>
              <th className="py-2 pr-3 font-medium">Satisfaction</th>
              <th className="py-2 font-medium">Expiration pressure</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.a.category} className="border-b border-border/60 last:border-0">
                <td className="py-2 pr-3 text-fg">{r.a.category}</td>
                <td className="py-2 pr-3 tnum text-fg-muted">
                  {r.a.importance}/10 <span className="text-fg-faint">({pct(r.importance)})</span>
                </td>
                <td className="py-2 pr-3 tnum text-fg-muted">{pct(r.allocation)}</td>
                <td className={cn("py-2 pr-3 tnum font-medium", r.gap > 0.005 ? "text-ochre" : "text-accent")}>
                  {r.gap > 0 ? "+" : ""}
                  {(r.gap * 100).toFixed(1)} pts
                </td>
                <td className="py-2 pr-3 tnum text-fg-muted">{r.a.satisfaction}/10</td>
                <td className="py-2 text-fg-muted">
                  {describeLevel(r.pressure, 1)} <span className="tnum text-fg-faint">(−{pct(r.pressure)} in {profile.horizonYears}y)</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-fg-faint">Gap = importance share − allocation share. Ochre marks under-allocation relative to stated importance; teal marks matched or over.</p>
    </Card>
  );
}
