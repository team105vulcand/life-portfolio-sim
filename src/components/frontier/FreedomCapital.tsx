"use client";
import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardTitle, Eyebrow, Input, Label } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { freedomUtility, formatCompact } from "@/lib/model/finance";
import type { Finances } from "@/lib/types";

const TOOLTIP_STYLE = { background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

const THRESHOLD_META: { key: keyof Finances["thresholds"]; label: string }[] = [
  { key: "security", label: "Security" },
  { key: "comfortable", label: "Comfortable" },
  { key: "highFreedom", label: "High freedom" },
  { key: "abundance", label: "Abundance" },
];

const BEYOND_CONSUMPTION = [
  "The ability to say no",
  "Geographic flexibility",
  "Career flexibility",
  "Time off without anxiety",
  "Security against shocks",
  "Supporting family",
  "Funding future experiences",
];

export function FreedomCapital() {
  const finances = useLifeStore((s) => s.data.finances);
  const updateFinances = useLifeStore((s) => s.updateFinances);
  const t = finances.thresholds;

  const series = useMemo(() => {
    const max = t.abundance * 2;
    const n = 80;
    const out: { wealth: number; utility: number }[] = [];
    for (let i = 0; i <= n; i++) {
      // Denser sampling at the low end so the steep part of the curve renders smoothly.
      const f = Math.pow(i / n, 2.2);
      const wealth = max * f;
      out.push({ wealth, utility: Math.round(freedomUtility(wealth, t) * 1000) / 1000 });
    }
    return out;
  }, [t]);

  const ticks = useMemo(() => {
    const max = t.abundance * 2;
    return [0, t.security, t.comfortable, t.highFreedom, t.abundance, max];
  }, [t]);

  const setThreshold = (key: keyof Finances["thresholds"], v: number) =>
    updateFinances({ thresholds: { ...t, [key]: Math.max(0, v) } });

  return (
    <Card>
      <Eyebrow>Freedom capital</Eyebrow>
      <CardTitle hint="Utility 0–1, modelled">What accessible capital buys</CardTitle>
      <div className="grid gap-6 md:grid-cols-[1fr_260px]">
        <div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 20, right: 20, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
                <XAxis
                  dataKey="wealth"
                  type="number"
                  domain={[0, t.abundance * 2]}
                  ticks={ticks}
                  tickFormatter={formatCompact}
                  tick={{ fontSize: 11, fill: "var(--fg-faint)" }}
                  stroke="var(--border)"
                />
                <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: "var(--fg-faint)" }} stroke="var(--border)" width={30} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelFormatter={(v) => `Wealth ${formatCompact(Number(v))}`}
                  formatter={(v) => [Number(v).toFixed(2), "Freedom utility"]}
                />
                {THRESHOLD_META.map((m) => (
                  <ReferenceLine
                    key={m.key}
                    x={t[m.key]}
                    stroke="var(--slate)"
                    strokeDasharray="3 3"
                    label={{ value: m.label, position: "top", fontSize: 10, fill: "var(--slate)" }}
                  />
                ))}
                <ReferenceLine x={finances.currentWealth} stroke="var(--ochre)" label={{ value: "Now", position: "insideTopRight", fontSize: 10, fill: "var(--ochre)" }} />
                <Line type="monotone" dataKey="utility" stroke="var(--slate)" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {THRESHOLD_META.map((m) => (
              <div key={m.key}>
                <Label>{m.label}</Label>
                <Input type="number" step={10000} value={t[m.key]} onChange={(e) => setThreshold(m.key, Number(e.target.value))} />
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-[13px] font-medium text-fg">Beyond consumption, money buys</div>
          <ul className="space-y-1.5 text-[13px] text-fg-muted">
            {BEYOND_CONSUMPTION.map((b) => (
              <li key={b} className="flex gap-2">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-slate" />
                {b}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-fg-faint">
            The curve is a stated preference, not a measurement. Thresholds are yours to set.
          </p>
        </div>
      </div>
    </Card>
  );
}
