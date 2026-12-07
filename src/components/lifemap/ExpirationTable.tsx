"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Badge, Card, CardTitle, Disclaimer, Meter } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { describeLevel, expiration } from "@/lib/model/scoring";
import { pct } from "@/lib/utils";

export function ExpirationTable() {
  const data = useLifeStore((s) => s.data);
  const { profile, experiences, factorCurves } = data;
  const h1 = profile.secondaryHorizonYears;
  const h2 = profile.horizonYears;

  const rows = useMemo(
    () =>
      experiences
        .filter((e) => !e.completed)
        .map((exp) => {
          const short = expiration(exp, profile.currentAge, h1, factorCurves);
          const long = expiration(exp, profile.currentAge, h2, factorCurves);
          return { exp, short, long };
        })
        .sort((a, b) => b.long.relativeLoss - a.long.relativeLoss),
    [experiences, profile.currentAge, h1, h2, factorCurves],
  );

  return (
    <Card>
      <CardTitle hint={`Horizons: +${h1}y and +${h2}y from ${profile.currentAge}`}>Expiration table</CardTitle>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-fg-faint">
              <th className="py-2 pr-3 font-medium">Experience</th>
              <th className="py-2 pr-3 font-medium tnum">Now</th>
              <th className="py-2 pr-3 font-medium tnum">+{h1}y</th>
              <th className="py-2 pr-3 font-medium tnum">+{h2}y</th>
              <th className="py-2 pr-3 font-medium">Pressure</th>
              <th className="py-2 pr-3 font-medium">Relative loss ({h2}y)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ exp, short, long }) => (
              <tr key={exp.id} className="border-b border-border/60 last:border-0">
                <td className="py-2.5 pr-3">
                  <Link href={`/experiences?id=${exp.id}`} className="text-fg hover:underline">
                    {exp.name}
                  </Link>
                  <span className="ml-2 text-[11px] text-fg-faint">{exp.category}</span>
                </td>
                <td className="py-2.5 pr-3 tnum text-fg">{pct(long.now)}</td>
                <td className="py-2.5 pr-3 tnum text-fg-muted">{pct(short.future)}</td>
                <td className="py-2.5 pr-3 tnum text-fg-muted">{pct(long.future)}</td>
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-2">
                    <Meter value={long.pressure} tone="ochre" className="w-16" />
                    <span className="text-xs text-fg-muted">{describeLevel(long.pressure, 1)}</span>
                  </div>
                </td>
                <td className="py-2.5 pr-3">
                  <Badge tone={long.relativeLoss >= 0.3 ? "ochre" : long.relativeLoss <= 0 ? "slate" : "neutral"}>
                    {long.relativeLoss > 0 ? `−${pct(long.relativeLoss)}` : "stable or rising"}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Disclaimer className="mt-4">Opportunity is a modelled estimate from assumed curves, not a prediction. Relative loss = 1 − future ÷ now.</Disclaimer>
    </Card>
  );
}
