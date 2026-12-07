"use client";
import { Card, CardTitle, PolarSlider, SliderRow } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { WEIGHT_LABELS, effectiveWeights } from "@/lib/model/scoring";
import type { Philosophy, ValueWeights } from "@/lib/types";

const POLES: { key: keyof Philosophy; left: string; right: string }[] = [
  { key: "presentVsFuture", left: "Present experience", right: "Future security" },
  { key: "noveltyVsStability", left: "Novelty", right: "Stability" },
  { key: "compoundingVsExpiration", left: "Financial compounding", right: "Opportunity expiration" },
  { key: "peakVsBaseline", left: "Peak experiences", right: "Baseline quality" },
  { key: "plannedVsSpontaneous", left: "Planned", right: "Spontaneous" },
];

export function PhilosophySettings() {
  const philosophy = useLifeStore((s) => s.data.philosophy);
  const updatePhilosophy = useLifeStore((s) => s.updatePhilosophy);
  return (
    <Card>
      <CardTitle>Philosophy</CardTitle>
      <div className="space-y-1">
        {POLES.map((p) => (
          <PolarSlider key={p.key} left={p.left} right={p.right} value={philosophy[p.key]} onChange={(v) => updatePhilosophy({ [p.key]: v })} />
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-fg-faint">
        These change rankings across the app. They reflect your preferences, not an objective answer.
      </p>
    </Card>
  );
}

const WEIGHT_KEYS = Object.keys(WEIGHT_LABELS) as (keyof ValueWeights)[];

export function WeightSettings() {
  const weights = useLifeStore((s) => s.data.weights);
  const philosophy = useLifeStore((s) => s.data.philosophy);
  const updateWeights = useLifeStore((s) => s.updateWeights);
  const eff = effectiveWeights(weights, philosophy);

  return (
    <Card>
      <CardTitle hint="0–2, relative">Value weights</CardTitle>
      <div className="grid gap-x-8 md:grid-cols-[1fr_200px]">
        <div>
          {WEIGHT_KEYS.map((k) => (
            <SliderRow key={k} label={WEIGHT_LABELS[k]} value={weights[k]} min={0} max={2} step={0.1} format={(v) => v.toFixed(1)} onChange={(v) => updateWeights({ [k]: v })} />
          ))}
        </div>
        <div className="mt-4 md:mt-0">
          <div className="mb-2 text-[11px] uppercase tracking-wider text-fg-faint">Effective after philosophy</div>
          <ul className="space-y-1 text-[13px]">
            {WEIGHT_KEYS.map((k) => (
              <li key={k} className="flex justify-between">
                <span className="text-fg-muted">{WEIGHT_LABELS[k]}</span>
                <span className="tnum text-fg">{eff[k].toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-muted px-3 py-2 text-xs text-fg-muted">intrinsicValue = weightedAverage(meaning, aliveness, experienceDividend, relationshipValue, growthValue, healthValue, identityValue)</pre>
    </Card>
  );
}
