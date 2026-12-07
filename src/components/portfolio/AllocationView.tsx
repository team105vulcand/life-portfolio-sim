"use client";
import { useMemo } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardTitle, Input, Slider, Tabs, TabsList, TabsTrigger } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { formatCompact } from "@/lib/model/finance";
import { pct } from "@/lib/utils";
import { CATEGORY_COLOURS, DIMENSIONS, dimensionValue, shares, type Dimension } from "./shared";

export function AllocationView({ dimension, onDimension }: { dimension: Dimension; onDimension: (d: Dimension) => void }) {
  const allocations = useLifeStore((s) => s.data.allocations);
  const updateAllocation = useLifeStore((s) => s.updateAllocation);
  const sh = useMemo(() => shares(allocations, dimension), [allocations, dimension]);
  const dim = DIMENSIONS.find((d) => d.key === dimension)!;

  const stacked = useMemo(() => {
    const row: Record<string, number> = { name: 0 };
    allocations.forEach((a) => (row[a.category] = Math.round(sh[a.category] * 1000) / 10));
    return [row];
  }, [allocations, sh]);

  const fmt = (v: number) => (dimension === "money" ? formatCompact(v) : `${v} ${dim.unit}`);

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <CardTitle className="mb-0">Allocation by category</CardTitle>
        <Tabs value={dimension} onValueChange={(v) => onDimension(v as Dimension)}>
          <TabsList>
            {DIMENSIONS.map((d) => (
              <TabsTrigger key={d.key} value={d.key}>
                {d.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="h-[64px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={stacked} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barCategoryGap={0}>
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis type="category" dataKey="name" hide />
            <Tooltip
              cursor={false}
              contentStyle={{ background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
              formatter={(v, key) => [`${v}%`, String(key)]}
              labelFormatter={() => dim.label}
            />
            {allocations.map((a, i) => (
              <Bar key={a.category} dataKey={a.category} stackId="s" isAnimationActive={false} radius={i === 0 ? [6, 0, 0, 6] : i === allocations.length - 1 ? [0, 6, 6, 0] : 0}>
                <Cell fill={CATEGORY_COLOURS[i % CATEGORY_COLOURS.length]} fillOpacity={0.55 + 0.45 * (1 - (i % 6) / 6)} />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mb-5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-fg-muted">
        {allocations.map((a, i) => (
          <span key={a.category} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_COLOURS[i % CATEGORY_COLOURS.length] }} />
            {a.category} <span className="tnum text-fg-faint">{pct(sh[a.category])}</span>
          </span>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-fg-faint">
              <th className="py-2 pr-3 font-medium">Category</th>
              <th className="py-2 pr-3 font-medium">Importance</th>
              <th className="py-2 pr-3 font-medium">Satisfaction</th>
              <th className="py-2 pr-3 font-medium">h / week</th>
              <th className="py-2 pr-3 font-medium">days / yr</th>
              <th className="py-2 pr-3 font-medium">€ / yr</th>
              <th className="py-2 pr-3 font-medium">Attention</th>
              <th className="py-2 font-medium text-right">Share</th>
            </tr>
          </thead>
          <tbody>
            {allocations.map((a) => (
              <tr key={a.category} className="border-b border-border/60 last:border-0">
                <td className="py-2 pr-3 text-fg">{a.category}</td>
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <Slider value={a.importance} onChange={(v) => updateAllocation(a.category, { importance: v })} className="w-24" />
                    <span className="w-5 text-xs tnum text-fg-muted">{a.importance}</span>
                  </div>
                </td>
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <Slider value={a.satisfaction} onChange={(v) => updateAllocation(a.category, { satisfaction: v })} className="w-24" tone="slate" />
                    <span className="w-5 text-xs tnum text-fg-muted">{a.satisfaction}</span>
                  </div>
                </td>
                <td className="py-2 pr-3">
                  <Input type="number" min={0} className="h-8 w-16" value={a.hoursPerWeek} onChange={(e) => updateAllocation(a.category, { hoursPerWeek: Number(e.target.value) })} />
                </td>
                <td className="py-2 pr-3">
                  <Input type="number" min={0} className="h-8 w-16" value={a.daysPerYear} onChange={(e) => updateAllocation(a.category, { daysPerYear: Number(e.target.value) })} />
                </td>
                <td className="py-2 pr-3">
                  <Input type="number" min={0} step={100} className="h-8 w-24" value={a.moneyPerYear} onChange={(e) => updateAllocation(a.category, { moneyPerYear: Number(e.target.value) })} />
                </td>
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <Slider value={a.attention} onChange={(v) => updateAllocation(a.category, { attention: v })} className="w-20" tone="ochre" />
                    <span className="w-5 text-xs tnum text-fg-muted">{a.attention}</span>
                  </div>
                </td>
                <td className="py-2 text-right tnum text-fg-muted">
                  {pct(sh[a.category])} <span className="text-fg-faint">· {fmt(dimensionValue(a, dimension))}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
