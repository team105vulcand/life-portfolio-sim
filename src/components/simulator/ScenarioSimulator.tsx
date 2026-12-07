"use client";
import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { Card, CardTitle, Eyebrow, Disclaimer, Button, Input, SliderRow, Textarea } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { usePriorities } from "@/lib/store/usePriorities";
import { projectScenario, scenarioColour, SCENARIO_ASSUMPTIONS, type ScenarioRow } from "@/lib/model/scenarios";
import { formatCompact, formatEUR } from "@/lib/model/finance";
import { pct, uid, cn } from "@/lib/utils";
import type { Scenario } from "@/lib/types";

const TOOLTIP_STYLE = { background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };
const AXIS = { fontSize: 11, fill: "var(--fg-faint)" };

function ScenarioEditor({
  s,
  colour,
  onChange,
  onDuplicate,
  onDelete,
  canDelete,
}: {
  s: Scenario;
  colour: string;
  onChange: (s: Scenario) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  canDelete: boolean;
}) {
  const patch = (p: Partial<Scenario>) => onChange({ ...s, ...p });
  return (
    <Card className="min-w-0">
      <div className="mb-3 flex items-center gap-2">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colour }} />
        <Input value={s.name} onChange={(e) => patch({ name: e.target.value })} className="h-8 flex-1 text-sm font-medium" />
      </div>
      <Textarea value={s.description} onChange={(e) => patch({ description: e.target.value })} rows={2} className="mb-2 text-xs" />
      <SliderRow label="Business intensity" value={s.businessIntensity} onChange={(v) => patch({ businessIntensity: v })} min={0} max={1} step={0.05} format={pct} />
      <SliderRow label="Experience spend / year" value={s.experienceSpend} onChange={(v) => patch({ experienceSpend: v })} min={0} max={60000} step={1000} format={formatEUR} tone="ochre" />
      <SliderRow label="Adventure days / year" value={s.adventureDays} onChange={(v) => patch({ adventureDays: v })} min={0} max={120} step={1} tone="ochre" />
      <SliderRow label="Savings rate" value={s.savingsRate} onChange={(v) => patch({ savingsRate: v })} min={0} max={0.8} step={0.01} format={pct} tone="slate" />
      <SliderRow label="Sport hours / week" value={s.sportHours} onChange={(v) => patch({ sportHours: v })} min={0} max={20} step={0.5} />
      <SliderRow label="Relationship hours / week" value={s.relationshipHours} onChange={(v) => patch({ relationshipHours: v })} min={0} max={40} step={1} />
      {s.exit ? (
        <div className="mt-2 rounded-lg border border-border bg-muted/40 p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-medium text-fg-muted">Exit event</span>
            <Button size="sm" variant="ghost" onClick={() => patch({ exit: undefined })}>
              Remove
            </Button>
          </div>
          <SliderRow label="Exit at age" value={s.exit.age} onChange={(v) => patch({ exit: { ...s.exit!, age: v } })} min={29} max={45} step={1} />
          <SliderRow label="Net proceeds" value={s.exit.proceeds} onChange={(v) => patch({ exit: { ...s.exit!, proceeds: v } })} min={0} max={5000000} step={50000} format={formatEUR} tone="slate" />
          <SliderRow label="Gap years" value={s.exit.gapYears} onChange={(v) => patch({ exit: { ...s.exit!, gapYears: v } })} min={0} max={3} step={1} tone="ochre" />
          <SliderRow label="Spend per gap year" value={s.exit.gapSpend} onChange={(v) => patch({ exit: { ...s.exit!, gapSpend: v } })} min={20000} max={200000} step={5000} format={formatEUR} tone="ochre" />
          <SliderRow label="Income on return" value={s.exit.reentryIncome} onChange={(v) => patch({ exit: { ...s.exit!, reentryIncome: v } })} min={0} max={1.5} step={0.05} format={pct} hint="As a share of pre-exit income." />
        </div>
      ) : (
        <Button size="sm" variant="ghost" className="mt-1" onClick={() => patch({ exit: { age: 35, proceeds: 500000, gapYears: 1, gapSpend: 40000, reentryIncome: 0.5 } })}>
          Add exit event
        </Button>
      )}
      <div className="mt-3 flex gap-2">
        <Button size="sm" onClick={onDuplicate}>
          Duplicate
        </Button>
        <Button size="sm" variant="ghost" onClick={onDelete} disabled={!canDelete}>
          Delete
        </Button>
      </div>
    </Card>
  );
}

type MetricKey = keyof Pick<ScenarioRow, "cumulativeExperienceValue" | "expiringCaptured" | "healthIndex" | "relationshipIndex" | "freeHours">;

function MetricChart({
  title,
  hint,
  metric,
  series,
  format,
  domain,
  height = 200,
}: {
  title: string;
  hint?: string;
  metric: MetricKey;
  series: { name: string; colour: string; rows: ScenarioRow[] }[];
  format: (v: number) => string;
  domain?: [number, number];
  height?: number;
}) {
  const data = useMemo(() => {
    const n = series[0]?.rows.length ?? 0;
    return Array.from({ length: n }, (_, i) => {
      const row: Record<string, number> = { age: series[0].rows[i].age };
      series.forEach((s) => {
        row[s.name] = s.rows[i][metric];
      });
      return row;
    });
  }, [series, metric]);
  return (
    <Card>
      <CardTitle hint={hint}>{title}</CardTitle>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="age" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis domain={domain} tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => format(Number(v))} width={44} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => format(Number(v))} labelFormatter={(l) => `Age ${l}`} />
            {series.map((s) => (
              <Line key={s.name} type="monotone" dataKey={s.name} stroke={s.colour} strokeWidth={1.8} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function ScenarioSimulator() {
  const data = useLifeStore((s) => s.data);
  const upsertScenario = useLifeStore((s) => s.upsertScenario);
  const deleteScenario = useLifeStore((s) => s.deleteScenario);
  const ranked = usePriorities();
  const nowIds = useMemo(() => ranked.filter((r) => r.p.classification === "now").map((r) => r.exp.id), [ranked]);
  const [years, setYears] = useState(30);
  const [showAssumptions, setShowAssumptions] = useState(false);

  const projections = useMemo(
    () =>
      data.scenarios.map((s, i) => ({
        ...projectScenario(s, data.finances, data.profile, data.experiences, data.factorCurves, years, { nowIds }),
        colour: scenarioColour(i),
      })),
    [data.scenarios, data.finances, data.profile, data.experiences, data.factorCurves, years, nowIds],
  );

  const wealthData = useMemo(() => {
    const n = projections[0]?.rows.length ?? 0;
    return Array.from({ length: n }, (_, i) => {
      const row: Record<string, number | number[]> = { age: projections[0].rows[i].age };
      projections.forEach((p) => {
        const r = p.rows[i];
        row[`${p.scenario.name} band`] = [r.wealthLow, r.wealthHigh];
        row[p.scenario.name] = r.wealthMid;
      });
      return row;
    });
  }, [projections]);

  const series = projections.map((p) => ({ name: p.scenario.name, colour: p.colour, rows: p.rows }));
  const endAge = data.profile.currentAge + years;

  const addScenario = () =>
    upsertScenario({
      id: uid("sc"),
      name: "New scenario",
      description: "Describe the shape of these years.",
      businessIntensity: 0.7,
      experienceSpend: 12000,
      adventureDays: 25,
      savingsRate: 0.3,
      sportHours: 6,
      relationshipHours: 14,
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-2xl text-sm leading-relaxed text-fg-muted">
          Three shapes for the next {years} years. Business can absorb almost unlimited time. Each scenario decides how much of it gets through.
        </p>
        <div className="flex items-center gap-3">
          <div className="w-40">
            <SliderRow label="Horizon" value={years} onChange={setYears} min={5} max={40} step={5} format={(v) => `${v} yrs`} />
          </div>
          <Button onClick={addScenario}>Add scenario</Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.scenarios.map((s, i) => (
          <ScenarioEditor
            key={s.id}
            s={s}
            colour={scenarioColour(i)}
            onChange={upsertScenario}
            onDuplicate={() => upsertScenario({ ...s, id: uid("sc"), name: `${s.name} (copy)` })}
            onDelete={() => deleteScenario(s.id)}
            canDelete={data.scenarios.length > 1}
          />
        ))}
      </div>

      {/* Wealth */}
      {projections.length > 0 && (
        <Card>
          <CardTitle hint={`Band: real return ${pct(data.finances.realReturn - 0.02)}–${pct(data.finances.realReturn + 0.02)}`}>Wealth by age</CardTitle>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={wealthData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="age" tick={AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompact(Number(v))} width={52} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelFormatter={(l) => `Age ${l}`}
                  formatter={(v) => (Array.isArray(v) ? `${formatCompact(Number(v[0]))} – ${formatCompact(Number(v[1]))}` : formatCompact(Number(v)))}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {projections.map((p) => (
                  <Area key={`${p.scenario.id}-band`} type="monotone" dataKey={`${p.scenario.name} band`} stroke="none" fill={p.colour} fillOpacity={0.1} legendType="none" />
                ))}
                {projections.map((p) => (
                  <Line key={p.scenario.id} type="monotone" dataKey={p.scenario.name} stroke={p.colour} strokeWidth={2} dot={false} />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {projections.map((p) => {
              const last = p.rows[p.rows.length - 1];
              return (
                <div key={p.scenario.id} className="rounded-xl border border-border px-4 py-3">
                  <div className="flex items-center gap-2 text-xs text-fg-muted">
                    <span className="h-2 w-2 rounded-full" style={{ background: p.colour }} />
                    {p.scenario.name} at {endAge}
                  </div>
                  <div className="mt-1 font-serif text-xl tnum text-slate">{formatCompact(last.wealthMid)}</div>
                  <div className="text-[11px] tnum text-fg-faint">
                    {formatCompact(last.wealthLow)} – {formatCompact(last.wealthHigh)} · experience index {last.cumulativeExperienceValue}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {projections.length > 0 && (
        <>
          <MetricChart
            title="Cumulative experience value"
            hint="Relative index, not a currency"
            metric="cumulativeExperienceValue"
            series={series}
            format={(v) => `${Math.round(v)}`}
            height={240}
          />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricChart title="Expiring experiences captured" hint="Share of 'Now' opportunity" metric="expiringCaptured" series={series} format={pct} domain={[0, 1]} height={160} />
            <MetricChart title="Health index" hint="Sport hours, mild age decay" metric="healthIndex" series={series} format={pct} domain={[0, 1]} height={160} />
            <MetricChart title="Relationship index" hint="Relationship hours" metric="relationshipIndex" series={series} format={pct} domain={[0, 1]} height={160} />
            <MetricChart title="Free hours / week" hint="After sleep, work, sport, people" metric="freeHours" series={series} format={(v) => `${Math.round(v)}h`} domain={[0, 80]} height={160} />
          </div>
        </>
      )}

      <div>
        <button
          type="button"
          onClick={() => setShowAssumptions((v) => !v)}
          className={cn("text-xs text-fg-muted underline decoration-border-strong underline-offset-2 hover:text-fg")}
        >
          {showAssumptions ? "Hide assumptions" : "Show assumptions"}
        </button>
        {showAssumptions && (
          <ul className="mt-3 max-w-3xl space-y-1.5">
            <Eyebrow className="mb-1">Modelled assumptions</Eyebrow>
            {SCENARIO_ASSUMPTIONS.map((a) => (
              <li key={a} className="text-xs leading-relaxed text-fg-muted">
                {a}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Disclaimer>Ranges and assumptions, not predictions. Scenarios describe the shape of a decade, not its outcome.</Disclaimer>
    </div>
  );
}
