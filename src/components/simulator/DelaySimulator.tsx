"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from "recharts";
import { Card, CardTitle, Eyebrow, Disclaimer, Badge, Select, Label, Slider, Stat } from "@/components/ui/primitives";
import { useLifeStore, useModelContext } from "@/lib/store/useLifeStore";
import { simulateDelay, costAt, type DelayPoint } from "@/lib/model/scoring";
import { futureValue, formatEUR, formatCompact } from "@/lib/model/finance";
import { pct, cn } from "@/lib/utils";
import type { ComponentKind, Experience } from "@/lib/types";

const TOOLTIP_STYLE = { background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };
const FACTOR_COLOURS = ["var(--ochre)", "var(--accent)", "var(--moss)", "var(--slate)", "var(--rose)", "var(--fg-faint)"];

const KIND_COPY: Record<ComponentKind, { label: string; tone: "neutral" | "ochre" | "accent" | "slate" }> = {
  replaceable: { label: "Replaceable", tone: "neutral" },
  "time-specific": { label: "Not replicable after the event", tone: "ochre" },
  "relationship-specific": { label: "Depends on people as they are now", tone: "accent" },
  "life-stage": { label: "Depends on this life stage", tone: "slate" },
};
const KIND_ORDER: ComponentKind[] = ["replaceable", "time-specific", "relationship-specific", "life-stage"];

function Delta({ from, to }: { from: number; to: number }) {
  const d = to - from;
  const arrow = Math.abs(d) < 0.005 ? "→" : d > 0 ? "↑" : "↓";
  const colour = Math.abs(d) < 0.005 ? "text-fg-faint" : d > 0 ? "text-slate" : "text-ochre";
  return (
    <span className={cn("text-xs tnum", colour)}>
      {arrow} {d > 0 ? "+" : ""}
      {Math.round(d * 100)} pts
    </span>
  );
}

function CompareRow({
  label,
  now,
  later,
  delta,
  hint,
}: {
  label: string;
  now: React.ReactNode;
  later: React.ReactNode;
  delta?: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="grid grid-cols-[1.3fr_1fr_1fr] items-baseline gap-2 border-t border-border py-2.5 text-sm first:border-t-0">
      <div>
        <div className="text-[13px] text-fg">{label}</div>
        {hint && <div className="text-[11px] text-fg-faint">{hint}</div>}
      </div>
      <div className="tnum text-fg">{now}</div>
      <div className="tnum text-fg">
        {later} {delta && <span className="ml-1">{delta}</span>}
      </div>
    </div>
  );
}

export function DelaySimulator({ initialId }: { initialId?: string }) {
  const data = useLifeStore((s) => s.data);
  const ctx = useModelContext();
  const { profile, finances } = ctx;
  const future = useMemo(() => data.experiences.filter((e) => !e.completed), [data.experiences]);

  const [selectedId, setSelectedId] = useState(
    initialId && future.some((e) => e.id === initialId) ? initialId : future.some((e) => e.id === "australia-world-cup") ? "australia-world-cup" : future[0]?.id,
  );

  const exp: Experience | undefined = future.find((e) => e.id === selectedId) ?? future[0];
  const minAge = profile.currentAge;
  const [age, setAge] = useState(Math.max(38, minAge));
  const chosen = Math.max(minAge, Math.min(70, age));

  const points: DelayPoint[] = useMemo(() => (exp ? simulateDelay(exp, ctx, minAge, 70) : []), [exp, ctx, minAge]);
  const now = points[0];
  const at = points.find((p) => p.age === chosen) ?? now;

  if (!exp || !now || !at) {
    return (
      <Card>
        <p className="text-sm text-fg-muted">No future experiences to simulate.</p>
      </Card>
    );
  }

  const years = chosen - minAge;
  const fvAtChosen = futureValue(costAt(exp, minAge), finances.realReturn, years);
  const fvAtComparison = futureValue(costAt(exp, minAge), finances.realReturn, finances.comparisonAge - minAge);
  const financialAdvantage = fvAtChosen - costAt(exp, minAge);

  // Largest loss / gain across factors (plus affordability always counts as the gain side).
  const factorDeltas = at.factors.map((f, i) => ({
    key: f.key,
    label: f.label,
    from: now.factors[i]?.value ?? f.value,
    to: f.value,
  }));
  const largestLoss = [...factorDeltas].sort((a, b) => a.to - a.from - (b.to - b.from))[0];
  const largestGainFactor = [...factorDeltas].filter((f) => f.to > f.from).sort((a, b) => b.to - b.from - (a.to - a.from))[0];

  const chartData = points.map((p) => ({
    age: p.age,
    opportunity: Math.round(p.valueRetained * 100),
    invested: Math.round(p.investedValue),
    ...Object.fromEntries(p.factors.map((f) => [f.key, Math.round(f.value * 100)])),
  }));
  const factorKeys = now.factors.map((f) => ({ key: f.key, label: f.label }));

  const components = exp.components ?? [];
  const grouped = KIND_ORDER.map((k) => ({ kind: k, items: components.filter((c) => c.kind === k) })).filter((g) => g.items.length);

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <div className="grid gap-5 md:grid-cols-[1fr_1.4fr] md:items-end">
          <div>
            <Label>Experience</Label>
            <Select value={exp.id} onChange={(e) => setSelectedId(e.target.value)} className="w-full">
              {future.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </Select>
            <div className="mt-2 text-xs text-fg-faint">
              <Link href={`/experiences?id=${exp.id}`} className="underline decoration-border-strong underline-offset-2 hover:text-fg">
                Open experience
              </Link>
              {exp.window?.label && <span> · {exp.window.label}</span>}
            </div>
          </div>
          <div>
            <div className="mb-1 flex items-baseline justify-between">
              <Label>Do at age</Label>
              <span className="font-serif text-2xl tnum text-fg">{chosen}</span>
            </div>
            <Slider value={chosen} onChange={setAge} min={minAge} max={70} step={1} tone="ochre" />
            <div className="mt-1 flex justify-between text-[11px] text-fg-faint tnum">
              <span>{minAge} · now</span>
              <span>70</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Summary line */}
      <div className="rounded-2xl border border-border bg-muted/60 px-5 py-4">
        <Eyebrow>Wait until {chosen}</Eyebrow>
        <p className="mt-1.5 text-sm leading-relaxed text-fg">
          <span className="text-slate">Financial advantage +{formatEUR(financialAdvantage)} future capital</span>
          <span className="text-fg-faint"> · </span>
          <span className="text-ochre">Opportunity retained {pct(at.opportunity)}</span>
          <span className="text-fg-faint"> · </span>
          Estimated experiential value retained {pct(at.valueRetained)}
          {largestLoss && (
            <>
              <span className="text-fg-faint"> · </span>
              Largest loss: <span className="text-ochre">{largestLoss.label.toLowerCase()}</span>
            </>
          )}
          <span className="text-fg-faint"> · </span>
          Largest gain: <span className="text-slate">{largestGainFactor ? largestGainFactor.label.toLowerCase() : "financial affordability"}</span>
        </p>
      </div>

      {/* Two-column comparison */}
      <Card>
        <CardTitle hint={`${exp.name}`}>Do now vs wait</CardTitle>
        <div className="grid grid-cols-[1.3fr_1fr_1fr] gap-2 pb-2">
          <div />
          <div>
            <Eyebrow>Do at {minAge}</Eyebrow>
          </div>
          <div>
            <Eyebrow>Wait until {chosen}</Eyebrow>
          </div>
        </div>
        <CompareRow label="Estimated cost" now={formatEUR(now.cost)} later={formatEUR(at.cost)} hint="Modelled cost at that age" />
        <CompareRow
          label="Today's cost, invested until then"
          hint={`${pct(finances.realReturn)} real return`}
          now={<span className="text-slate">{formatEUR(now.investedValue)}</span>}
          later={<span className="text-slate">{formatEUR(at.investedValue)}</span>}
        />
        <CompareRow
          label="Opportunity"
          now={<span className="text-ochre">{pct(now.opportunity)}</span>}
          later={<span className="text-ochre">{pct(at.opportunity)}</span>}
          delta={<Delta from={now.opportunity} to={at.opportunity} />}
        />
        <CompareRow label="Experience intensity retained" now={pct(now.intensity)} later={pct(at.intensity)} delta={<Delta from={now.intensity} to={at.intensity} />} />
        <CompareRow label="Projected memory dividend retained" now={pct(now.dividend)} later={pct(at.dividend)} delta={<Delta from={now.dividend} to={at.dividend} />} />
        <CompareRow
          label="Time-adjusted experiential value retained"
          now={pct(now.valueRetained)}
          later={pct(at.valueRetained)}
          delta={<Delta from={now.valueRetained} to={at.valueRetained} />}
        />
        {factorDeltas.length > 0 && (
          <div className="mt-3">
            <Eyebrow className="pb-1 pt-2">Composite factors</Eyebrow>
            {factorDeltas.map((f) => (
              <CompareRow key={f.key} label={f.label} now={pct(f.from)} later={pct(f.to)} delta={<Delta from={f.from} to={f.to} />} />
            ))}
          </div>
        )}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {largestLoss && (
            <div className="rounded-xl bg-ochre-soft px-4 py-3">
              <Eyebrow className="text-ochre">Largest loss</Eyebrow>
              <div className="mt-1 text-sm text-fg">
                {largestLoss.label} {pct(largestLoss.from)} → {pct(largestLoss.to)}
              </div>
            </div>
          )}
          <div className="rounded-xl bg-slate-soft px-4 py-3">
            <Eyebrow className="text-slate">Largest gain</Eyebrow>
            <div className="mt-1 text-sm text-fg">Financial affordability +{formatEUR(financialAdvantage)} future capital</div>
          </div>
        </div>
      </Card>

      {/* Chart 1 */}
      <Card>
        <CardTitle hint="Age on the x-axis">What you gain by waiting vs what you lose</CardTitle>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="age" tick={{ fontSize: 11, fill: "var(--fg-faint)" }} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 11, fill: "var(--fg-faint)" }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} width={40} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "var(--fg-faint)" }} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompact(Number(v))} width={48} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(v, name) => (name === "Invested value" ? formatEUR(Number(v)) : `${v}%`)}
                labelFormatter={(l) => `Age ${l}`}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line yAxisId="left" type="monotone" dataKey="opportunity" name="Experiential value retained" stroke="var(--ochre)" strokeWidth={2} dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="invested" name="Invested value" stroke="var(--slate)" strokeWidth={2} dot={false} />
              <ReferenceLine yAxisId="left" x={chosen} stroke="var(--fg-faint)" strokeDasharray="3 3" label={{ value: `${chosen}`, fontSize: 11, fill: "var(--fg-muted)", position: "top" }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-3 text-xs text-fg-muted">Some opportunities compound. Others expire. The two curves rarely agree on when.</p>
      </Card>

      {/* Chart 2 */}
      {factorKeys.length > 0 && (
        <Card>
          <CardTitle hint="Each factor in the composite">What drives the opportunity curve</CardTitle>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="age" tick={{ fontSize: 11, fill: "var(--fg-faint)" }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "var(--fg-faint)" }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} width={40} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => `${v}%`} labelFormatter={(l) => `Age ${l}`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {factorKeys.map((f, i) => (
                  <Line key={f.key} type="monotone" dataKey={f.key} name={f.label} stroke={FACTOR_COLOURS[i % FACTOR_COLOURS.length]} strokeWidth={1.5} strokeOpacity={0.7} dot={false} />
                ))}
                <ReferenceLine x={chosen} stroke="var(--fg-faint)" strokeDasharray="3 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Financial opportunity cost */}
      <Card>
        <CardTitle>Financial opportunity cost</CardTitle>
        <p className="max-w-2xl text-[15px] leading-relaxed text-fg">
          {formatEUR(now.cost)} spent at {minAge} is not simply {formatEUR(now.cost)}. At {pct(finances.realReturn)} real return it represents{" "}
          <span className="text-slate">{formatEUR(fvAtComparison)}</span> by age {finances.comparisonAge}.
        </p>
        <div className="mt-5 border-t border-border pt-4">
          <Eyebrow>Is delaying this financially rational but experientially irrational?</Eyebrow>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Stat label={`Financial advantage of waiting to ${chosen}`} value={`+${formatEUR(financialAdvantage)}`} tone="slate" sub="Future capital from investing today's cost instead" />
            <Stat label={`Experiential value retained at ${chosen}`} value={pct(at.valueRetained)} tone="ochre" sub="Relative to doing it now, modelled" />
          </div>
          <p className="mt-4 text-xs text-fg-muted">Easy to fund later. Whether it is still the same experience later is a different question.</p>
        </div>
      </Card>

      {/* Decomposition */}
      {grouped.length > 0 && (
        <Card>
          <CardTitle>Some components of an experience are replaceable. Others are not.</CardTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {grouped.map((g) => (
              <div key={g.kind} className="rounded-xl border border-border p-4">
                <Badge tone={KIND_COPY[g.kind].tone}>{KIND_COPY[g.kind].label}</Badge>
                <ul className="mt-2 space-y-1">
                  {g.items.map((c) => (
                    <li key={c.label} className="text-sm text-fg">
                      {c.label}
                      <span className="text-fg-faint">{g.kind === "replaceable" ? " — replaceable" : " — not replicable"}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Disclaimer>
        A modelled estimate, not a prediction. Opportunity, intensity and dividend retained are relative to doing the experience at {minAge}; costs and returns are assumed inputs from Settings.
      </Disclaimer>
    </div>
  );
}
