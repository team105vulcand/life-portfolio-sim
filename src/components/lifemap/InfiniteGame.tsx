"use client";
import { useMemo } from "react";
import { Card, CardTitle } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { AGE_MAX, AGE_MIN } from "@/lib/model/curves";
import { opportunityAt } from "@/lib/model/scoring";

const ROWS: { label: string; id: string }[] = [
  { label: "Competitive sport", id: "team-sport-season" },
  { label: "Parent travel", id: "parents-trip" },
  { label: "Friends adventure", id: "australia-world-cup" },
  { label: "Golf", id: "golf-handicap" },
  { label: "Luxury travel", id: "luxury-resort" },
];

const MILESTONES = ["next client", "next hire", "next market", "next office", "next acquisition", "another zero"];
const AGES = Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, i) => AGE_MIN + i);
const TICKS = [18, 30, 40, 50, 60, 70, 80];

export function InfiniteGame() {
  const data = useLifeStore((s) => s.data);
  const { experiences, factorCurves, profile } = data;

  const rows = useMemo(
    () =>
      ROWS.map((r) => {
        const exp = experiences.find((e) => e.id === r.id);
        return { ...r, cells: exp ? AGES.map((a) => opportunityAt(exp, a, factorCurves)) : null };
      }).filter((r) => r.cells),
    [experiences, factorCurves],
  );

  const nowIdx = profile.currentAge - AGE_MIN;

  return (
    <Card>
      <CardTitle hint="Fill intensity = modelled opportunity at each age">Business is an infinite game</CardTitle>
      <p className="mb-5 max-w-2xl text-sm leading-relaxed text-fg-muted">Business opportunity is unusually expandable. Many life opportunities decay.</p>

      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          {/* Business row */}
          <div className="grid grid-cols-[140px_1fr] items-center gap-3">
            <div className="text-[13px] text-fg">Business opportunity</div>
            <div className="relative h-8">
              <div
                className="absolute inset-y-2 left-0 right-0 rounded-l-full"
                style={{ background: "linear-gradient(90deg, var(--slate) 0%, var(--slate) 55%, transparent 100%)", opacity: 0.55 }}
              />
              <svg className="absolute right-0 top-0 h-8 w-6" viewBox="0 0 24 32">
                <path d="M4 10 L16 16 L4 22" fill="none" stroke="var(--slate)" strokeWidth="1.5" opacity="0.6" />
              </svg>
              <div className="absolute inset-x-0 -bottom-4 flex justify-between pr-16 text-[10px] text-fg-faint">
                {MILESTONES.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-2">
            {rows.map((r) => (
              <div key={r.id} className="grid grid-cols-[140px_1fr] items-center gap-3">
                <div className="text-[13px] text-fg">{r.label}</div>
                <div className="grid h-5 gap-px" style={{ gridTemplateColumns: `repeat(${AGES.length}, minmax(0, 1fr))` }}>
                  {r.cells!.map((v, i) => (
                    <div
                      key={i}
                      title={`${AGES[i]}: ${Math.round(v * 100)}%`}
                      className="rounded-[2px]"
                      style={{
                        background: "var(--ochre)",
                        opacity: Math.max(0.03, v),
                        outline: i === nowIdx ? "1.5px solid var(--fg)" : undefined,
                        outlineOffset: 1,
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* age axis */}
          <div className="mt-2 grid grid-cols-[140px_1fr] gap-3">
            <div />
            <div className="relative h-4">
              {TICKS.map((t) => (
                <span key={t} className="absolute -translate-x-1/2 text-[10px] text-fg-faint" style={{ left: `${((t - AGE_MIN) / (AGE_MAX - AGE_MIN)) * 100}%` }}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-6 text-sm leading-relaxed text-fg-muted">Business can absorb almost unlimited time. This experience cannot.</p>
    </Card>
  );
}
