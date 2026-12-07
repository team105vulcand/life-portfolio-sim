"use client";
import { Badge, Card, Eyebrow } from "@/components/ui/primitives";
import { ALIVENESS_KEYS, ALIVENESS_LABELS, alivenessScore } from "@/lib/model/scoring";
import { cn } from "@/lib/utils";
import type { Experience } from "@/lib/types";

/** Compact horizontal bar list for a 0..10 vector. */
export function IngredientBars({
  items,
  tone = "accent",
  max = 10,
  className,
}: {
  items: { label: string; value: number }[];
  tone?: "accent" | "ochre" | "slate" | "moss";
  max?: number;
  className?: string;
}) {
  const color = { accent: "bg-accent", ochre: "bg-ochre", slate: "bg-slate", moss: "bg-moss" }[tone];
  return (
    <div className={cn("space-y-1", className)}>
      {items.map((it) => (
        <div key={it.label} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-2 text-[11px]">
          <span className="truncate text-fg-muted">{it.label}</span>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", color)} style={{ width: `${(it.value / max) * 100}%` }} />
          </div>
          <span className="tnum text-right text-fg-faint">{it.value.toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
}

export function MemoryCard({ exp, onOpen }: { exp: Experience; onOpen: (id: string) => void }) {
  const r = exp.actualRating ?? {};
  const year = exp.completedAt ? exp.completedAt.slice(0, 4) : "—";
  const ingredients = ALIVENESS_KEYS.map((k) => ({ label: ALIVENESS_LABELS[k], value: exp.aliveness[k] }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => onOpen(exp.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(exp.id);
        }
      }}
      className="cursor-pointer transition-colors hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-serif text-lg tnum text-fg">{year}</span>
            <span className="text-xs text-fg-faint">age {exp.ageAtCompletion ?? "—"}</span>
          </div>
          <h3 className="mt-0.5 text-[15px] font-medium leading-snug text-fg">{exp.name}</h3>
          {exp.description && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fg-muted">{exp.description}</p>}
        </div>
        <Badge>{exp.category}</Badge>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs tnum">
        <Rating label="Aliveness" value={r.aliveness} expected={alivenessScore(exp.aliveness)} />
        <Rating label="Meaning" value={r.meaning} expected={exp.values.meaning} />
        <Rating label="Memory" value={r.memoryStrength} />
      </div>

      <div className="mt-4">
        <Eyebrow className="mb-1.5">Strongest ingredients</Eyebrow>
        <IngredientBars items={ingredients} />
      </div>
    </Card>
  );
}

function Rating({ label, value, expected }: { label: string; value?: number; expected?: number }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-fg-faint">{label}</div>
      <div className="mt-0.5 text-fg">
        {value !== undefined ? value.toFixed(0) : "—"}
        {expected !== undefined && <span className="text-fg-faint"> / est. {expected.toFixed(1)}</span>}
      </div>
    </div>
  );
}
