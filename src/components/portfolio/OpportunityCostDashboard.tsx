"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, Card, CardTitle, Disclaimer, Select, Stat } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { futureValue, formatCompact } from "@/lib/model/finance";
import { expiration } from "@/lib/model/scoring";
import { pct } from "@/lib/utils";

const COMPOUNDING: { key: string; label: string; tone: "slate" | "accent" | "moss" | "ochre" | "neutral"; ids: string[] }[] = [
  { key: "financial", label: "Financial", tone: "slate", ids: ["business-year"] },
  { key: "skill", label: "Skill", tone: "accent", ids: ["golf-handicap", "learn-surf"] },
  { key: "relationship", label: "Relationship", tone: "accent", ids: ["dates-mini-adventures", "friends-weekend", "slow-saturday-golf"] },
  { key: "health", label: "Health", tone: "moss", ids: ["team-sport-season"] },
  { key: "reputation", label: "Reputation", tone: "slate", ids: ["business-year", "us-wedding"] },
  { key: "memory", label: "Experience / memory", tone: "ochre", ids: ["parents-trip", "australia-world-cup", "long-haul-parent", "long-haul-partner"] },
];

export function OpportunityCostDashboard() {
  const data = useLifeStore((s) => s.data);
  const { profile, finances, allocations, experiences, factorCurves } = data;
  const currentYear = profile.birthYear + profile.currentAge;
  const [year, setYear] = useState(currentYear);
  const offset = year - currentYear;
  const ageAt = profile.currentAge + offset;

  const fin = useMemo(() => {
    const savings = finances.annualSavings * Math.pow(1 + finances.incomeGrowth, offset);
    const spend = allocations.reduce((s, a) => s + a.moneyPerYear, 0);
    const years = finances.comparisonAge - ageAt;
    return { savings, spend, invested: futureValue(spend, finances.realReturn, years), years };
  }, [finances, allocations, offset, ageAt]);

  const topTime = useMemo(() => [...allocations].sort((a, b) => b.hoursPerWeek - a.hoursPerWeek).slice(0, 5), [allocations]);
  const totalHours = allocations.reduce((s, a) => s + a.hoursPerWeek, 0) || 1;

  const expiring = useMemo(
    () =>
      experiences
        .filter((e) => !e.completed)
        .map((e) => ({ e, x: expiration(e, ageAt, 5, factorCurves) }))
        .filter(({ x }) => x.relativeLoss >= 0.25)
        .sort((a, b) => b.x.relativeLoss - a.x.relativeLoss),
    [experiences, ageAt, factorCurves],
  );

  const compounding = useMemo(
    () =>
      COMPOUNDING.map((c) => ({
        ...c,
        items: c.ids.map((id) => experiences.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e && !e.completed),
      })),
    [experiences],
  );

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <CardTitle className="mb-0">Opportunity cost, one year at a time</CardTitle>
        <Select value={year} onChange={(e) => setYear(Number(e.target.value))} className="h-8 text-xs">
          {Array.from({ length: 11 }, (_, i) => currentYear + i).map((y) => (
            <option key={y} value={y}>
              {y} · age {profile.currentAge + (y - currentYear)}
            </option>
          ))}
        </Select>
      </div>
      <p className="mb-5 text-sm text-fg-muted">Some things compound. Some things expire. A few do both.</p>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <div className="mb-2 text-[11px] uppercase tracking-wider text-fg-faint">Financial allocation</div>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Annual savings" value={formatCompact(fin.savings)} tone="slate" sub={offset ? `assumed +${pct(finances.incomeGrowth)}/yr` : "assumed"} />
            <Stat label="Experience spend" value={formatCompact(fin.spend)} tone="ochre" sub="Σ money per year" />
            <Stat label={`Invested → ${finances.comparisonAge}`} value={formatCompact(fin.invested)} tone="slate" sub={`${fin.years}y at ${pct(finances.realReturn)} real`} />
          </div>
        </div>
        <div>
          <div className="mb-2 text-[11px] uppercase tracking-wider text-fg-faint">Time allocation</div>
          <ul className="space-y-1.5">
            {topTime.map((a) => (
              <li key={a.category} className="flex items-center gap-3 text-sm">
                <span className="w-24 text-fg">{a.category}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(a.hoursPerWeek / totalHours) * 100}%` }} />
                </div>
                <span className="w-20 text-right text-xs tnum text-fg-muted">{a.hoursPerWeek} h/wk</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="mb-2 text-[11px] uppercase tracking-wider text-fg-faint">Expiring opportunities · from age {ageAt}</div>
          {expiring.length ? (
            <ul className="space-y-2">
              {expiring.map(({ e, x }) => (
                <li key={e.id} className="text-sm">
                  <Link href={`/experiences?id=${e.id}`} className="text-fg hover:underline">
                    {e.name}
                  </Link>
                  <div className="text-xs text-ochre">harder by {Math.round(x.relativeLoss * 100)}% if delayed five years</div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-sm text-fg-faint">Nothing loses more than a quarter of its opportunity over the following five years.</div>
          )}
        </div>
        <div>
          <div className="mb-2 text-[11px] uppercase tracking-wider text-fg-faint">Compounding opportunities</div>
          <ul className="space-y-2">
            {compounding.map((c) => (
              <li key={c.key} className="flex flex-wrap items-start gap-x-2 gap-y-1 text-sm">
                <Badge tone={c.tone}>{c.label}</Badge>
                <span className="text-xs leading-5 text-fg-muted">{c.items.map((e) => e.name).join(" · ") || "—"}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Disclaimer className="mt-5" />
    </Card>
  );
}
