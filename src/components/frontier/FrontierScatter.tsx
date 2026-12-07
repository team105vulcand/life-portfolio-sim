"use client";
import { useMemo } from "react";
import {
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardTitle, Eyebrow } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { frontierPoints, paretoLine, type FrontierPoint } from "@/lib/model/frontier";
import { formatCompact, formatEUR } from "@/lib/model/finance";
import { pct } from "@/lib/utils";

const TOOLTIP_STYLE = { background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

type TipPayload = { payload?: FrontierPoint }[];

function FrontierTip({ active, payload }: { active?: boolean; payload?: TipPayload }) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div style={TOOLTIP_STYLE} className="px-3 py-2">
      <div className="mb-1 font-medium text-fg">{p.label ?? "Swept strategy"}</div>
      <div className="text-fg-muted">Savings rate {pct(p.savingsRate)}</div>
      <div className="text-fg-muted">Experience spend {formatEUR(p.experienceSpend)} / yr</div>
      <div className="text-fg-muted">Business intensity {pct(p.businessIntensity)}</div>
      <div className="mt-1 text-fg">Capital {formatCompact(p.capital)}</div>
      <div className="text-fg">Experiential index {p.experiential}</div>
      {p.pareto && <div className="mt-1 text-[11px] text-accent">Pareto-efficient</div>}
    </div>
  );
}

export function FrontierScatter() {
  const data = useLifeStore((s) => s.data);
  const points = useMemo(() => frontierPoints(data), [data]);
  const swept = points.filter((p) => !p.named);
  const named = points.filter((p) => p.named);
  const pareto = paretoLine(points);
  const comparisonAge = data.finances.comparisonAge;

  return (
    <Card>
      <Eyebrow>Life frontier</Eyebrow>
      <CardTitle hint={`Capital at ${comparisonAge} vs experiential index`}>
        Financial capital against experiential value
      </CardTitle>
      <div className="h-[380px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" />
            <XAxis
              type="number"
              dataKey="capital"
              name="Capital"
              tickFormatter={formatCompact}
              tick={{ fontSize: 11, fill: "var(--fg-faint)" }}
              stroke="var(--border)"
              label={{ value: `Projected capital at ${comparisonAge}`, position: "insideBottom", offset: -2, fontSize: 11, fill: "var(--fg-faint)" }}
            />
            <YAxis
              type="number"
              dataKey="experiential"
              name="Experiential"
              tick={{ fontSize: 11, fill: "var(--fg-faint)" }}
              stroke="var(--border)"
              width={44}
              label={{ value: "Experiential index", angle: -90, position: "insideLeft", fontSize: 11, fill: "var(--fg-faint)" }}
            />
            <Tooltip content={<FrontierTip />} cursor={{ stroke: "var(--border)" }} />
            <Scatter data={pareto} line={{ stroke: "var(--accent)", strokeWidth: 1, strokeOpacity: 0.35 }} shape={() => <g />} isAnimationActive={false} />
            <Scatter data={swept} isAnimationActive={false}>
              {swept.map((p) => (
                <Cell key={p.id} fill={p.pareto ? "var(--slate)" : "var(--fg-faint)"} fillOpacity={p.pareto ? 0.9 : 0.45} />
              ))}
            </Scatter>
            <Scatter data={named} isAnimationActive={false}>
              {named.map((p) => (
                <Cell key={p.id} fill="var(--accent)" />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-fg-faint">
        <span><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-accent" />Named scenarios</span>
        <span><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-slate" />Pareto-efficient sweep</span>
        <span><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-fg-faint/50" />Dominated strategies</span>
      </div>
      <div className="mt-4 grid gap-2 text-[13px] text-fg-muted md:grid-cols-3">
        {named.map((p) => (
          <div key={p.id} className="rounded-lg bg-muted px-3 py-2">
            <div className="font-medium text-fg">{p.label}</div>
            <div className="tnum">{formatCompact(p.capital)} · index {p.experiential}</div>
          </div>
        ))}
      </div>
      <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-fg-muted">
        At some point, sacrificing significant present life for incremental future capital has diminishing utility.
        Excessive current spending can materially damage future freedom. Multiple reasonable allocations, not one optimum.
      </p>
    </Card>
  );
}
