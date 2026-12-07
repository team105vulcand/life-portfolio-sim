"use client";
import { Eyebrow, Meter } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import {
  CLASS_LABELS,
  WEIGHT_LABELS,
  describeLevel,
  expiration,
  explainPriority,
  valueBreakdown,
  type Expiration,
  type Priority,
  type ValueBreakdown,
} from "@/lib/model/scoring";
import type { Experience } from "@/lib/types";
import { pct } from "@/lib/utils";

function HorizonRow({ e, age, label }: { e: Expiration; age: number; label: string }) {
  return (
    <div className="rounded-lg border border-border bg-bg p-3">
      <div className="flex items-baseline justify-between">
        <span className="text-xs text-fg-muted">{label}</span>
        <span className="text-xs text-fg-faint">
          age {age} → {age + e.horizon}
        </span>
      </div>
      <div className="mt-1 font-serif text-xl tnum text-fg">
        {pct(e.now)} <span className="text-fg-faint">→</span> <span className="text-ochre">{pct(e.future)}</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
        <div>
          <div className="text-fg-faint">Pressure</div>
          <div className="tnum text-fg">
            {e.pressure.toFixed(2)} <span className="text-fg-muted">· {describeLevel(e.pressure, 1)}</span>
          </div>
        </div>
        <div>
          <div className="text-fg-faint">Relative loss</div>
          <div className="tnum text-fg">
            {pct(e.relativeLoss)} <span className="text-fg-muted">· {describeLevel(e.relativeLoss, 1)}</span>
          </div>
        </div>
      </div>
      <Meter value={e.relativeLoss} tone="ochre" className="mt-2" />
    </div>
  );
}

export function WhyPanel({ exp, p }: { exp: Experience; p: Priority }) {
  const profile = useLifeStore((s) => s.data.profile);
  const factorCurves = useLifeStore((s) => s.data.factorCurves);
  const secondary = expiration(exp, profile.currentAge, profile.secondaryHorizonYears, factorCurves);
  const breakdown = valueBreakdown(exp);
  const lines = explainPriority(exp, p, profile);

  return (
    <div className="space-y-6">
      {/* Intrinsic value — a separate concept from urgency */}
      <section>
        <Eyebrow>Intrinsic value</Eyebrow>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-serif text-2xl tnum text-accent">{p.intrinsic.toFixed(1)}</span>
          <span className="text-sm text-fg-muted">/ 10 · {describeLevel(p.intrinsic)}</span>
        </div>
        <Meter value={p.intrinsic / 10} tone="accent" className="mt-2" />
        <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
          {(Object.keys(breakdown) as (keyof ValueBreakdown)[]).map((k) => (
            <div key={k}>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-fg-muted">{WEIGHT_LABELS[k]}</span>
                <span className="tnum text-fg-faint">{breakdown[k].toFixed(1)}</span>
              </div>
              <Meter value={breakdown[k] / 10} tone="accent" className="mt-1 h-1" />
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-fg-faint">How much this is worth regardless of when it happens. Weighted by your value weights and philosophy.</p>
      </section>

      {/* Expiration — temporal urgency */}
      <section>
        <Eyebrow>Expiration pressure</Eyebrow>
        <p className="mt-1 text-xs text-fg-muted">Modelled opportunity now versus two horizons. Some opportunities compound; others expire.</p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <HorizonRow e={secondary} age={profile.currentAge} label={`${profile.secondaryHorizonYears}-year horizon`} />
          <HorizonRow e={p.expiration} age={profile.currentAge} label={`${profile.horizonYears}-year horizon`} />
        </div>
      </section>

      {/* Time adjustment */}
      <section className="grid grid-cols-2 gap-4">
        <div>
          <Eyebrow>Urgency weight</Eyebrow>
          <div className="mt-1 font-serif text-xl tnum text-ochre">×{p.urgency.toFixed(2)}</div>
          <div className="text-[11px] text-fg-faint">From profile and philosophy sliders.</div>
        </div>
        <div>
          <Eyebrow>Time-adjusted priority</Eyebrow>
          <div className="mt-1 font-serif text-xl tnum text-fg">{p.timeAdjusted.toFixed(1)}</div>
          <div className="text-[11px] text-fg-faint">
            {p.intrinsic.toFixed(1)} × (1 + {p.urgency.toFixed(2)} × {p.expiration.relativeLoss.toFixed(2)})
          </div>
        </div>
      </section>

      {/* Explanation in words */}
      <section>
        <Eyebrow>Why</Eyebrow>
        <ul className="mt-2 space-y-1 text-sm text-fg">
          {lines.map((l) => (
            <li key={l} className="flex gap-2">
              <span className="text-fg-faint">–</span>
              <span>{l}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 font-serif text-base text-fg">
          Therefore: <span className="italic">{CLASS_LABELS[p.classification].label}</span>.
        </p>
      </section>
    </div>
  );
}
