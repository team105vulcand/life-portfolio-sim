"use client";
import { useMemo } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardTitle, Disclaimer, Eyebrow, Stat } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { formatCompact, formatEUR, futureValue, projectWealth } from "@/lib/model/finance";
import { pct } from "@/lib/utils";

const TOOLTIP_STYLE = { background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

type Row = { age: number; low: number; mid: number; high: number; band: [number, number] };
type Mark = { age: number; cost: number; name: string };

export function WealthPath() {
  const data = useLifeStore((s) => s.data);
  const { finances, profile, experiences } = data;
  const age = profile.currentAge;
  const toAge = 70;

  const rows = useMemo<Row[]>(() => {
    const low = projectWealth(finances, age, toAge, { realReturn: finances.realReturn - 0.02 });
    const mid = projectWealth(finances, age, toAge);
    const high = projectWealth(finances, age, toAge, { realReturn: finances.realReturn + 0.02 });
    return mid.map((m, i) => ({ age: m.age, low: low[i].wealth, mid: m.wealth, high: high[i].wealth, band: [low[i].wealth, high[i].wealth] }));
  }, [finances, age]);

  const marks = useMemo<Mark[]>(
    () =>
      experiences
        .filter((e) => !e.completed && e.estimatedCost > 0)
        .map((e) => ({ age: e.targetAge ?? age, cost: e.estimatedCost, name: e.name }))
        .filter((m) => m.age >= age && m.age <= toAge),
    [experiences, age],
  );

  const futureCostAtComparison = useMemo(
    () =>
      experiences
        .filter((e) => !e.completed)
        .reduce((s, e) => s + futureValue(e.estimatedCost, finances.realReturn, finances.comparisonAge - (e.targetAge ?? age)), 0),
    [experiences, finances, age],
  );
  const totalCost = experiences.filter((e) => !e.completed).reduce((s, e) => s + e.estimatedCost, 0);
  const atComparison = rows.find((r) => r.age === finances.comparisonAge);

  return (
    <Card>
      <Eyebrow>Projected wealth path</Eyebrow>
      <CardTitle hint={`Real return ${pct(finances.realReturn, 1)} ± 2 pts`}>From {age} to {toAge}</CardTitle>
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="age" type="number" domain={[age, toAge]} tick={{ fontSize: 11, fill: "var(--fg-faint)" }} stroke="var(--border)" />
            <YAxis tickFormatter={formatCompact} tick={{ fontSize: 11, fill: "var(--fg-faint)" }} stroke="var(--border)" width={52} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(v) => `Age ${v}`}
              formatter={(v, name) => {
                if (name === "band") {
                  const [l, h] = v as [number, number];
                  return [`${formatCompact(l)} – ${formatCompact(h)}`, "Range"];
                }
                if (name === "cost") return [formatEUR(Number(v)), "Experience cost"];
                return [formatCompact(Number(v)), "Projected wealth"];
              }}
            />
            <Area type="monotone" dataKey="band" stroke="none" fill="var(--slate)" fillOpacity={0.12} isAnimationActive={false} />
            <Line type="monotone" dataKey="mid" stroke="var(--slate)" strokeWidth={2} dot={false} isAnimationActive={false} />
            <ReferenceLine x={finances.comparisonAge} stroke="var(--fg-faint)" strokeDasharray="3 3" label={{ value: `Comparison ${finances.comparisonAge}`, position: "insideTopLeft", fontSize: 10, fill: "var(--fg-faint)" }} />
            <Scatter data={marks} dataKey="cost" fill="var(--ochre)" shape="diamond" isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label={`Wealth at ${finances.comparisonAge}`} value={atComparison ? formatCompact(atComparison.mid) : "—"} sub="Central estimate" tone="slate" />
        <Stat label="Future experiences" value={formatCompact(totalCost)} sub={`${marks.length} costed, today's prices`} />
        <Stat label={`Same money invested to ${finances.comparisonAge}`} value={formatCompact(futureCostAtComparison)} sub="Opportunity cost, compounded" tone="ochre" />
        <Stat label="Share of projected wealth" value={atComparison && atComparison.mid > 0 ? pct(futureCostAtComparison / atComparison.mid) : "—"} sub="Compounded cost ÷ central estimate" />
      </div>
      <div className="mt-3 text-[11px] text-fg-faint">
        <span className="mr-1.5 inline-block h-2 w-2 rotate-45 bg-ochre" />
        Diamonds mark the cost of each future experience at its target age.
      </div>
      <Disclaimer className="mt-4" />
    </Card>
  );
}
