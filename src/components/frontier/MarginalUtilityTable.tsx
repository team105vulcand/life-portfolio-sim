"use client";
import { Card, CardTitle, Eyebrow } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { formatCompact, freedomUtility, marginalUtility } from "@/lib/model/finance";

const INCREMENTS = [10_000, 50_000, 100_000, 500_000, 1_000_000];

export function MarginalUtilityTable() {
  const finances = useLifeStore((s) => s.data.finances);
  const t = finances.thresholds;
  const rows: { label: string; base: number }[] = [
    { label: "Current wealth", base: finances.currentWealth },
    { label: "Security", base: t.security },
    { label: "Comfortable", base: t.comfortable },
    { label: "High freedom", base: t.highFreedom },
    { label: "Abundance", base: t.abundance },
  ];

  return (
    <Card>
      <Eyebrow>Marginal utility of money</Eyebrow>
      <CardTitle hint="Δ freedom utility per increment">Diminishing returns</CardTitle>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-[13px]">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-fg-faint">
              <th className="py-2 pr-3 font-medium">From</th>
              <th className="py-2 pr-3 font-medium tnum">Utility</th>
              {INCREMENTS.map((inc) => (
                <th key={inc} className="py-2 pr-3 text-right font-medium tnum">
                  +{formatCompact(inc)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-border">
                <td className="py-2 pr-3 text-fg">
                  {r.label}
                  <span className="ml-2 text-fg-faint tnum">{formatCompact(r.base)}</span>
                </td>
                <td className="py-2 pr-3 tnum text-fg-muted">{freedomUtility(r.base, t).toFixed(2)}</td>
                {INCREMENTS.map((inc) => {
                  const mu = marginalUtility(r.base, inc, t);
                  return (
                    <td key={inc} className="py-2 pr-3 text-right tnum">
                      <span className={mu >= 0.1 ? "text-slate" : mu >= 0.02 ? "text-fg" : "text-fg-faint"}>+{mu.toFixed(3)}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-fg-muted">
        Going from €0 to €100k of accessible capital changes freedom dramatically. Going from €10m to €10.1m barely registers.
      </p>
    </Card>
  );
}
