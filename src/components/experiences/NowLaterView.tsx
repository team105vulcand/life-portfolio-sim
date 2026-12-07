"use client";
import Link from "next/link";
import { Badge, Eyebrow } from "@/components/ui/primitives";
import { usePriorities, type Ranked } from "@/lib/store/usePriorities";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { CLASS_LABELS, explainPriority, type Classification } from "@/lib/model/scoring";
import { formatCompact } from "@/lib/model/finance";
import { pct } from "@/lib/utils";
import type { Profile } from "@/lib/types";

const COLUMNS: { key: Classification; hint: string }[] = [
  { key: "now", hint: "High value today, high expiration pressure." },
  { key: "wait", hint: "High value, but the window stays open for a while." },
  { key: "later", hint: "Opportunity rises. Its natural stage comes later." },
  { key: "low", hint: "Modelled value below the bar. Revisit if the inputs change." },
];

const COLUMN_TONE: Record<Classification, "ochre" | "accent" | "slate" | "neutral"> = {
  now: "ochre",
  wait: "accent",
  later: "slate",
  low: "neutral",
};

/** First explanation line that talks about opportunity over time. */
export function opportunityReason(r: Ranked, profile: Profile) {
  const lines = explainPriority(r.exp, r.p, profile);
  return lines.find((l) => l.startsWith("Opportunity")) ?? lines[0];
}

function CompactCard({ r, profile }: { r: Ranked; profile: Profile }) {
  const { exp, p } = r;
  return (
    <Link
      href={`/experiences?id=${exp.id}`}
      className="block rounded-xl border border-border bg-elev p-3 transition-colors hover:border-border-strong"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-sm font-medium text-fg">{exp.name}</div>
        <Badge>{exp.category}</Badge>
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs tnum">
        <span className="text-fg-muted">{formatCompact(exp.estimatedCost)}</span>
        <span className="text-accent">Value {p.intrinsic.toFixed(1)}</span>
        <span className="text-ochre">
          {pct(p.expiration.now)} → {pct(p.expiration.future)}
          <span className="text-fg-faint"> in {profile.horizonYears}y</span>
        </span>
      </div>
      <div className="mt-1.5 text-[11px] leading-snug text-fg-faint">{opportunityReason(r, profile)}</div>
    </Link>
  );
}

export function NowLaterView() {
  const ranked = usePriorities();
  const profile = useLifeStore((s) => s.data.profile);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((c) => {
        const items = ranked.filter((r) => r.p.classification === c.key);
        return (
          <div key={c.key} className="min-w-0">
            <div className="mb-3">
              <div className="flex items-center gap-2">
                <Badge tone={COLUMN_TONE[c.key]}>{CLASS_LABELS[c.key].short}</Badge>
                <h3 className="text-base text-fg">{CLASS_LABELS[c.key].label}</h3>
              </div>
              <p className="mt-1 text-xs text-fg-muted">{c.hint}</p>
            </div>
            <div className="space-y-2">
              {items.length === 0 && <Eyebrow className="py-2">Nothing here</Eyebrow>}
              {items.map((r) => (
                <CompactCard key={r.exp.id} r={r} profile={profile} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
