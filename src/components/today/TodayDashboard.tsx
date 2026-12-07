"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, CardTitle, Disclaimer, Eyebrow, Textarea } from "@/components/ui/primitives";
import { OpportunitySparkline } from "./Sparkline";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { usePriorities, type Ranked } from "@/lib/store/usePriorities";
import { describeLevel, dividendScore, expiration } from "@/lib/model/scoring";
import { formatCompact } from "@/lib/model/finance";
import { futureValue } from "@/lib/model/finance";
import { pct } from "@/lib/utils";
import { opportunityReason } from "@/components/experiences/NowLaterView";

const CENTRAL_QUESTION =
  "Given the person I am right now, what can I do in the next 12 months that would be substantially harder, less meaningful, or impossible ten years from now?";

const QUOTE =
  "Do not blow up a life you love looking for the feeling you had at 20. Keep the life you love, but regularly put yourself in situations where you do not quite know what is going to happen.";

function ExpLink({ r, children }: { r: Ranked; children?: React.ReactNode }) {
  return (
    <Link href={`/experiences?id=${r.exp.id}`} className="block rounded-lg px-2 py-2 -mx-2 transition-colors hover:bg-muted">
      {children}
    </Link>
  );
}

export function TodayDashboard() {
  const data = useLifeStore((s) => s.data);
  const updateProfile = useLifeStore((s) => s.updateProfile);
  const ranked = usePriorities();
  const { profile, finances, allocations, factorCurves, experiences } = data;
  const age = profile.currentAge;
  const h = profile.horizonYears;

  const stage = profile.stages.find((s) => age >= s.start && age <= s.end);

  const timeSensitive = useMemo(
    () =>
      ranked
        .filter((r) => r.p.intrinsic >= 5)
        .sort((a, b) => b.p.expiration.relativeLoss - a.p.expiration.relativeLoss)
        .slice(0, 5),
    [ranked],
  );
  const thisYear = ranked.filter((r) => r.p.classification === "now").slice(0, 6);
  const canWait = ranked
    .filter((r) => r.p.classification === "wait" || r.p.classification === "later")
    .sort((a, b) => b.p.intrinsic - a.p.intrinsic)
    .slice(0, 6);
  const expensive = [...ranked].sort((a, b) => b.exp.estimatedCost - a.exp.estimatedCost).slice(0, 5);
  const dividend = [...ranked]
    .map((r) => ({ r, d: dividendScore(r.exp.dividend) }))
    .sort((a, b) => b.d - a.d)
    .slice(0, 5);

  // Where time goes
  const totalHours = allocations.reduce((s, a) => s + a.hoursPerWeek, 0) || 1;
  const totalImportance = allocations.reduce((s, a) => s + a.importance, 0) || 1;
  const timeRows = allocations
    .map((a) => ({
      category: a.category,
      hours: a.hoursPerWeek / totalHours,
      importance: a.importance / totalImportance,
      raw: a,
    }))
    .sort((a, b) => b.hours - a.hours);

  const categoryPressure = (category: string) => {
    const exps = experiences.filter((e) => !e.completed && e.category === category);
    return exps.reduce((m, e) => Math.max(m, expiration(e, age, h, factorCurves).relativeLoss), 0);
  };
  const mismatches = allocations.filter((a) => a.importance >= 8 && a.hoursPerWeek / totalHours < (a.importance / totalImportance) * 0.6);

  const years = finances.comparisonAge - age;

  return (
    <div className="space-y-12">
      {/* Header */}
      <header className="fade-up">
        <h1 className="text-3xl font-normal tracking-tight text-fg md:text-4xl">Today</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-fg-muted">
          Age {age}
          {stage && (
            <>
              {" "}· {stage.label} — {stage.description}
            </>
          )}
        </p>
        <p className="mt-1 text-xs text-fg-faint">
          Horizons: {h} years (primary) and {profile.secondaryHorizonYears} years (secondary). Compared against age {finances.comparisonAge} financially.
        </p>
      </header>

      {/* Central question */}
      <section>
        <Eyebrow>The annual question</Eyebrow>
        <p className="mt-3 max-w-3xl font-serif text-2xl leading-snug text-fg md:text-[32px] md:leading-tight">{CENTRAL_QUESTION}</p>
        <Textarea
          className="mt-5 max-w-3xl min-h-28"
          placeholder="Write the honest answer. It changes every year."
          value={profile.centralQuestionAnswer}
          onChange={(e) => updateProfile({ centralQuestionAnswer: e.target.value })}
        />
      </section>

      {/* Time-sensitive */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl text-fg">Unusually time-sensitive right now</h2>
          <p className="mt-1 text-sm text-fg-muted">Largest modelled loss of opportunity over the next {h} years, among experiences with intrinsic value of 5 or more.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {timeSensitive.map((r) => (
            <Link
              key={r.exp.id}
              href={`/experiences?id=${r.exp.id}`}
              className="rounded-2xl border border-border bg-elev p-4 transition-colors hover:border-border-strong"
            >
              <div className="text-sm font-medium text-fg">{r.exp.name}</div>
              <div className="mt-0.5 text-[11px] text-fg-faint">{r.exp.category}</div>
              <div className="mt-3 font-serif text-xl tnum text-fg">
                {pct(r.p.expiration.now)} <span className="text-fg-faint">→</span> <span className="text-ochre">{pct(r.p.expiration.future)}</span>
              </div>
              <div className="text-[11px] text-fg-faint">
                now → age {age + h} · value {r.p.intrinsic.toFixed(1)}
              </div>
              <div className="mt-3">
                <OpportunitySparkline exp={r.exp} factorCurves={factorCurves} currentAge={age} width={200} height={40} />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* This year vs wait */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <CardTitle hint="Classification: now">Consider this year rather than someday</CardTitle>
          <div className="divide-y divide-border">
            {thisYear.map((r) => (
              <ExpLink key={r.exp.id} r={r}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-fg">{r.exp.name}</span>
                  <span className="shrink-0 text-xs tnum text-ochre">
                    {pct(r.p.expiration.now)} → {pct(r.p.expiration.future)}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-fg-faint">
                  Value {r.p.intrinsic.toFixed(1)} · {opportunityReason(r, profile)}
                </div>
              </ExpLink>
            ))}
          </div>
        </Card>
        <Card>
          <CardTitle hint="Classification: either / later">Can safely wait</CardTitle>
          <div className="divide-y divide-border">
            {canWait.map((r) => (
              <ExpLink key={r.exp.id} r={r}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-fg">{r.exp.name}</span>
                  <span className="shrink-0 text-xs tnum text-slate">
                    {pct(r.p.expiration.now)} → {pct(r.p.expiration.future)}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-fg-faint">
                  Value {r.p.intrinsic.toFixed(1)} · {opportunityReason(r, profile)}
                </div>
              </ExpLink>
            ))}
          </div>
          <p className="mt-3 text-xs text-fg-faint">Easy to fund later. Hard to recreate later is a different list.</p>
        </Card>
      </section>

      {/* Where time goes */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl text-fg">Where time goes</h2>
          <p className="mt-1 text-sm text-fg-muted">Share of weekly hours (teal) against share of stated importance (faint). The gap is the point.</p>
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[3fr_2fr]">
          <Card>
            <div className="h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timeRows} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barGap={2}>
                  <XAxis type="number" tickFormatter={(v: number) => pct(v)} tick={{ fontSize: 11, fill: "var(--fg-faint)" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="category" width={80} tick={{ fontSize: 12, fill: "var(--fg-muted)" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: "var(--border)", opacity: 0.5 }}
                    formatter={(v, name) => [pct(Number(v)), name === "hours" ? "Hours share" : "Importance share"]}
                    contentStyle={{ background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                  />
                  <Bar dataKey="importance" fill="var(--fg-faint)" opacity={0.35} radius={[0, 3, 3, 0]} barSize={8} />
                  <Bar dataKey="hours" fill="var(--accent)" radius={[0, 3, 3, 0]} barSize={8} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardTitle hint="Importance ≥ 8, hours well below share">Allocation mismatches</CardTitle>
            {mismatches.length === 0 ? (
              <p className="text-sm text-fg-muted">No large gaps between stated importance and weekly hours.</p>
            ) : (
              <ul className="divide-y divide-border">
                {mismatches.map((a) => (
                  <li key={a.category} className="py-2.5 text-sm text-fg">
                    <span className="font-medium">{a.category}</span>
                    <span className="text-fg-muted">
                      {" "}— Importance {a.importance}/10 · {a.hoursPerWeek} h/week · Expiration pressure{" "}
                      <span className="text-ochre">{describeLevel(categoryPressure(a.category), 1).toLowerCase()}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-fg-faint">Business can absorb almost unlimited time. Most of these cannot.</p>
          </Card>
        </div>
      </section>

      {/* Money */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <CardTitle hint={`Compounded to age ${finances.comparisonAge} at ${pct(finances.realReturn, 1)} real`}>Financially expensive to do now</CardTitle>
          <div className="divide-y divide-border">
            {expensive.map((r) => (
              <ExpLink key={r.exp.id} r={r}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-fg">{r.exp.name}</span>
                  <span className="shrink-0 text-xs tnum text-fg-muted">
                    {formatCompact(r.exp.estimatedCost)} <span className="text-fg-faint">→</span>{" "}
                    <span className="text-slate">{formatCompact(futureValue(r.exp.estimatedCost, finances.realReturn, years))}</span>
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-fg-faint">
                  Value {r.p.intrinsic.toFixed(1)} · opportunity {pct(r.p.expiration.now)} → {pct(r.p.expiration.future)}
                </div>
              </ExpLink>
            ))}
          </div>
          <p className="mt-3 text-xs text-fg-faint">What the money would become if invested instead. Some opportunities compound. Others expire.</p>
        </Card>
        <Card>
          <CardTitle hint="Memory, story and identity that persist">High experience-dividend potential</CardTitle>
          <div className="divide-y divide-border">
            {dividend.map(({ r, d }) => (
              <ExpLink key={r.exp.id} r={r}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-fg">{r.exp.name}</span>
                  <span className="shrink-0 text-xs tnum text-accent">Dividend {d.toFixed(1)} / 10</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-fg-faint">
                  <Badge>{r.exp.category}</Badge>
                  <span>{formatCompact(r.exp.estimatedCost)} · value {r.p.intrinsic.toFixed(1)}</span>
                </div>
              </ExpLink>
            ))}
          </div>
        </Card>
      </section>

      <footer className="space-y-4 border-t border-border pt-8">
        <p className="max-w-2xl font-serif text-base italic leading-relaxed text-fg-muted">{QUOTE}</p>
        <Disclaimer />
      </footer>
    </div>
  );
}
