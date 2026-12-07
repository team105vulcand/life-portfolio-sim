"use client";
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardTitle } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { AGE_MAX, AGE_MIN } from "@/lib/model/curves";
import { opportunityAt } from "@/lib/model/scoring";
import { cn } from "@/lib/utils";

const DEFAULT_SELECTED = ["team-sport-season", "parents-trip", "australia-world-cup", "golf-handicap", "luxury-resort", "business-year"];
export const SERIES_COLOURS = ["var(--accent)", "var(--ochre)", "var(--slate)", "var(--moss)", "var(--rose)", "var(--fg-faint)"];

export function OpportunityOverlay() {
  const data = useLifeStore((s) => s.data);
  const { profile, experiences, factorCurves } = data;
  const future = useMemo(() => experiences.filter((e) => !e.completed), [experiences]);
  const [selected, setSelected] = useState<string[]>(() => DEFAULT_SELECTED.filter((id) => future.some((e) => e.id === id)));

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const rows = useMemo(() => {
    const out: Record<string, number>[] = [];
    for (let age = AGE_MIN; age <= AGE_MAX; age++) {
      const row: Record<string, number> = { age };
      for (const id of selected) {
        const e = future.find((x) => x.id === id);
        if (e) row[id] = Math.round(opportunityAt(e, age, factorCurves) * 100);
      }
      out.push(row);
    }
    return out;
  }, [selected, future, factorCurves]);

  const nameOf = (id: string) => future.find((e) => e.id === id)?.name ?? id;

  return (
    <Card>
      <CardTitle hint="Opportunity, modelled 0–100%">Opportunity curves overlaid</CardTitle>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {future.map((e) => {
          const i = selected.indexOf(e.id);
          const on = i >= 0;
          return (
            <button
              key={e.id}
              onClick={() => toggle(e.id)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                on ? "border-border-strong bg-elev text-fg" : "border-border text-fg-faint hover:text-fg-muted",
              )}
            >
              {on && <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: SERIES_COLOURS[i % SERIES_COLOURS.length] }} />}
              {e.name}
            </button>
          );
        })}
      </div>
      <div className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="age" type="number" domain={[AGE_MIN, AGE_MAX]} ticks={[18, 30, 40, 50, 60, 70, 80]} tick={{ fontSize: 11, fill: "var(--fg-faint)" }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "var(--fg-faint)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
            <Tooltip
              contentStyle={{ background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
              labelFormatter={(v) => `Age ${v}`}
              formatter={(v, key) => [`${v}%`, nameOf(String(key))]}
            />
            <ReferenceLine x={profile.currentAge} stroke="var(--fg)" strokeWidth={1.2} label={{ value: "now", position: "insideTopLeft", fontSize: 10, fill: "var(--fg-muted)" }} />
            <ReferenceLine
              x={profile.currentAge + profile.horizonYears}
              stroke="var(--fg-faint)"
              strokeDasharray="3 3"
              label={{ value: `+${profile.horizonYears}y`, position: "insideTopLeft", fontSize: 10, fill: "var(--fg-faint)" }}
            />
            {selected.map((id, i) => (
              <Line key={id} type="monotone" dataKey={id} stroke={SERIES_COLOURS[i % SERIES_COLOURS.length]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-fg-muted">
        Your opportunity to play competitive sport is declining faster than your opportunity to stay in luxury hotels.
      </p>
    </Card>
  );
}
