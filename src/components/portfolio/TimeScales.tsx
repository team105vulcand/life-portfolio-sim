"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Badge, Card, CardTitle } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import type { Cadence, Experience, ProductivityTag } from "@/lib/types";
import { formatCompact } from "@/lib/model/finance";

const CADENCES: { key: Cadence; label: string }[] = [
  { key: "weekly", label: "Weekly" },
  { key: "quarterly", label: "Quarterly" },
  { key: "annual", label: "Annual" },
  { key: "multi-year", label: "Every few years" },
];

const TAGS: { key: ProductivityTag; label: string }[] = [
  { key: "economically-productive", label: "Economically productive" },
  { key: "experientially-productive", label: "Experientially productive" },
  { key: "both", label: "Both" },
  { key: "neither", label: "Neither" },
];

function descriptor(e: Experience) {
  if (e.description) return e.description.length > 90 ? e.description.slice(0, 88).trimEnd() + "…" : e.description;
  return `${e.category}${e.durationDays ? ` · ${e.durationDays} days` : ""} · ${formatCompact(e.estimatedCost)}`;
}

export function TimeScales() {
  const experiences = useLifeStore((s) => s.data.experiences);
  const future = useMemo(() => experiences.filter((e) => !e.completed), [experiences]);

  const inefficient = useMemo(
    () => future.filter((e) => (e.productivity === "experientially-productive" || e.productivity === "neither") && e.estimatedCost <= 1000),
    [future],
  );
  const byTag = useMemo(() => TAGS.map((t) => ({ ...t, items: future.filter((e) => e.productivity === t.key) })), [future]);

  return (
    <Card>
      <CardTitle>Four time scales</CardTitle>
      <p className="mb-5 text-sm text-fg-muted">Ordinary life is not a waiting room between trips.</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CADENCES.map((c) => {
          const items = future.filter((e) => e.cadence === c.key);
          return (
            <div key={c.key} className="rounded-xl border border-border p-3">
              <div className="mb-2 text-[11px] uppercase tracking-wider text-fg-faint">{c.label}</div>
              <ul className="space-y-2">
                {items.map((e) => (
                  <li key={e.id}>
                    <Link href={`/experiences?id=${e.id}`} className="text-sm text-fg hover:underline">
                      {e.name}
                    </Link>
                    <div className="text-[11px] leading-snug text-fg-faint">{descriptor(e)}</div>
                  </li>
                ))}
                {!items.length && <li className="text-xs text-fg-faint">Nothing here yet.</li>}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-8">
        <h3 className="text-lg text-fg">Beautiful inefficiency</h3>
        <p className="mt-1 mb-3 text-sm text-fg-muted">Cheap, unproductive by any spreadsheet, and often where the aliveness lives. Cost ≤ {formatCompact(1000)}.</p>
        <div className="flex flex-wrap gap-1.5">
          {inefficient.map((e) => (
            <Link key={e.id} href={`/experiences?id=${e.id}`}>
              <Badge tone="moss">
                {e.name} · {formatCompact(e.estimatedCost)}
              </Badge>
            </Link>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {byTag.map((t) => (
            <div key={t.key} className="rounded-xl bg-muted/60 p-3">
              <div className="flex items-baseline justify-between">
                <div className="text-[12px] font-medium text-fg">{t.label}</div>
                <div className="font-serif text-lg tnum text-fg-muted">{t.items.length}</div>
              </div>
              <div className="mt-1 text-[11px] leading-relaxed text-fg-faint">{t.items.map((e) => e.name).join(" · ") || "—"}</div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
