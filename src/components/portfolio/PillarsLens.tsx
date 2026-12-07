"use client";
import { useMemo } from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardTitle } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import type { Category } from "@/lib/types";

const PILLARS: { key: string; cats: Category[] }[] = [
  { key: "Stability", cats: ["Partner", "Health", "Rest", "Community"] },
  { key: "Growth", cats: ["Business", "Learning"] },
  { key: "Adventure", cats: ["Adventure", "Travel", "Sport"] },
  { key: "Connection", cats: ["Partner", "Family", "Friends", "Community"] },
];

export function PillarsLens() {
  const allocations = useLifeStore((s) => s.data.allocations);

  const rows = useMemo(() => {
    const raw = PILLARS.map((p) => {
      const items = allocations.filter((a) => p.cats.includes(a.category));
      const n = items.length || 1;
      return {
        pillar: p.key,
        importance: items.reduce((s, a) => s + a.importance, 0) / n,
        hours: items.reduce((s, a) => s + a.hoursPerWeek, 0) / n,
      };
    });
    const maxI = Math.max(1, ...raw.map((r) => r.importance));
    const maxH = Math.max(1, ...raw.map((r) => r.hours));
    return raw.map((r) => ({ pillar: r.pillar, Importance: Math.round((r.importance / maxI) * 100), Hours: Math.round((r.hours / maxH) * 100) }));
  }, [allocations]);

  return (
    <Card>
      <CardTitle hint="Relative index, 0–100">Four pillars</CardTitle>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={rows} outerRadius="75%">
            <PolarGrid stroke="var(--border)" />
            <PolarAngleAxis dataKey="pillar" tick={{ fontSize: 12, fill: "var(--fg-muted)" }} />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Tooltip contentStyle={{ background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
            <Radar name="Importance" dataKey="Importance" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.18} isAnimationActive={false} />
            <Radar name="Hours" dataKey="Hours" stroke="var(--ochre)" fill="var(--ochre)" fillOpacity={0.14} strokeDasharray="4 3" isAnimationActive={false} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 flex justify-center gap-4 text-[11px] text-fg-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent" /> Importance
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ochre" /> Hours
        </span>
      </div>
      <p className="mt-3 text-sm text-fg-muted">Lenses, not quotas.</p>
    </Card>
  );
}
