"use client";
import { Card, CardTitle, Input, Label } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { formatEUR, futureValue } from "@/lib/model/finance";
import type { Finances } from "@/lib/types";

const THRESHOLDS: { key: keyof Finances["thresholds"]; label: string }[] = [
  { key: "security", label: "Security" },
  { key: "comfortable", label: "Comfortable" },
  { key: "highFreedom", label: "High freedom" },
  { key: "abundance", label: "Abundance" },
];

function PctInput({ value, onChange, step = 0.5 }: { value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <div className="relative">
      <Input type="number" step={step} value={Math.round(value * 1000) / 10} onChange={(e) => onChange(Number(e.target.value) / 100)} className="pr-7" />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-fg-faint">%</span>
    </div>
  );
}

export function FinanceSettings() {
  const finances = useLifeStore((s) => s.data.finances);
  const currentAge = useLifeStore((s) => s.data.profile.currentAge);
  const updateFinances = useLifeStore((s) => s.updateFinances);
  const years = finances.comparisonAge - currentAge;
  const example = futureValue(5000, finances.realReturn, years);

  return (
    <Card>
      <CardTitle hint="EUR, real terms">Finances</CardTitle>
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <Label>Current wealth</Label>
          <Input type="number" step={1000} value={finances.currentWealth} onChange={(e) => updateFinances({ currentWealth: Number(e.target.value) })} />
        </div>
        <div>
          <Label>Annual savings</Label>
          <Input type="number" step={1000} value={finances.annualSavings} onChange={(e) => updateFinances({ annualSavings: Number(e.target.value) })} />
        </div>
        <div>
          <Label>Expected annual income (€)</Label>
          <Input type="number" step={5000} value={finances.annualIncome ?? 0} onChange={(e) => updateFinances({ annualIncome: Number(e.target.value) })} />
        </div>
        <div>
          <Label>Comparison age</Label>
          <Input type="number" min={currentAge + 1} max={90} value={finances.comparisonAge} onChange={(e) => updateFinances({ comparisonAge: Number(e.target.value) })} />
        </div>
        <div>
          <Label>Real return</Label>
          <PctInput value={finances.realReturn} onChange={(v) => updateFinances({ realReturn: v })} />
        </div>
        <div>
          <Label>Income growth</Label>
          <PctInput value={finances.incomeGrowth} onChange={(v) => updateFinances({ incomeGrowth: v })} />
        </div>
      </div>
      <div className="mt-5 mb-2 text-[11px] uppercase tracking-wider text-fg-faint">Freedom thresholds</div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {THRESHOLDS.map((t) => (
          <div key={t.key}>
            <Label>{t.label}</Label>
            <Input
              type="number"
              step={10000}
              value={finances.thresholds[t.key]}
              onChange={(e) => updateFinances({ thresholds: { ...finances.thresholds, [t.key]: Number(e.target.value) } })}
            />
          </div>
        ))}
      </div>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-muted px-3 py-2 text-xs text-fg-muted">futureValue = presentCost × (1 + realReturn)^years</pre>
      <p className="mt-2 text-[13px] text-fg-muted tnum">
        €5,000 at {currentAge} → {formatEUR(example)} at {finances.comparisonAge}.
      </p>
    </Card>
  );
}
