"use client";
import { useMemo, useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardTitle, Disclaimer, Select, Stat } from "@/components/ui/primitives";
import { dividendStream } from "@/lib/model/scoring";
import type { Experience } from "@/lib/types";

const STEPS = ["Experience", "Immediate enjoyment", "Memory accumulation", "Repeated recollection", "Shared stories", "Identity"];
const tooltipStyle = { background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

export function DividendTimeline({ experiences, initialId }: { experiences: Experience[]; initialId?: string }) {
  const [id, setId] = useState(initialId ?? experiences[0]?.id ?? "");
  const exp = experiences.find((e) => e.id === id) ?? experiences[0];

  const { data, yearOne, total } = useMemo(() => {
    if (!exp) return { data: [], yearOne: 0, total: 0 };
    const stream = dividendStream(exp.dividend, 30);
    const data: { year: number; immediate: number; memory: number; cumulative: number }[] = [];
    for (let i = 0; i < stream.length; i++) {
      const prev = i > 0 ? data[i - 1].cumulative : 0;
      data.push({ ...stream[i], cumulative: prev + stream[i].immediate + stream[i].memory });
    }
    const yearOne = data[0]?.immediate ?? 0;
    return { data, yearOne, total: data[data.length - 1]?.cumulative ?? 0 };
  }, [exp]);

  if (!exp) return null;
  const multiple = yearOne > 0 ? total / yearOne : 0;

  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <CardTitle hint="relative units">Experience dividend timeline</CardTitle>
        <Select value={exp.id} onChange={(e) => setId(e.target.value)} className="max-w-xs">
          <optgroup label="Future">
            {experiences.filter((e) => !e.completed).map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Completed">
            {experiences.filter((e) => e.completed).map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </optgroup>
        </Select>
      </div>

      <ol className="my-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-fg-muted">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-2">
            <span className={i === 0 ? "text-fg" : ""}>{s}</span>
            {i < STEPS.length - 1 && <span className="text-fg-faint">→</span>}
          </li>
        ))}
      </ol>

      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 10, fill: "var(--fg-faint)" }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="l" tick={{ fontSize: 10, fill: "var(--fg-faint)" }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 10, fill: "var(--fg-faint)" }} axisLine={false} tickLine={false} width={36} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => (typeof v === "number" ? v.toFixed(2) : String(v))} />
            <Area yAxisId="l" type="monotone" dataKey="immediate" name="Immediate" stackId="1" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.35} />
            <Area yAxisId="l" type="monotone" dataKey="memory" name="Memory" stackId="1" stroke="var(--slate)" fill="var(--slate)" fillOpacity={0.25} />
            <Line yAxisId="r" type="monotone" dataKey="cumulative" name="Cumulative" stroke="var(--ochre)" strokeWidth={1.5} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
        <Stat label="Year-one value" value="×1.0" sub="the experience itself" tone="accent" />
        <Stat label="Value accrued over 30 years" value={`×${multiple.toFixed(1)}`} sub="of the initial experience" tone="ochre" />
        <Stat label="Memory share" value={total > 0 ? `${Math.round(((total - yearOne) / total) * 100)}%` : "—"} sub="of the total, after year one" tone="slate" />
      </div>
      <Disclaimer className="mt-4">
        Memory decays with a half-life set by durability; recall, sharing and story value slow the decay; identity impact leaves a persistent tail. A shape, not a forecast.
      </Disclaimer>
    </Card>
  );
}
