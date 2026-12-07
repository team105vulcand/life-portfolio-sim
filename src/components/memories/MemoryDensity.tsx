"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge, Card, CardTitle, Disclaimer } from "@/components/ui/primitives";
import { memoryDensity } from "@/lib/model/scoring";
import { cn } from "@/lib/utils";
import type { Experience } from "@/lib/types";

export function MemoryDensity({ experiences, birthYear }: { experiences: Experience[]; birthYear: number }) {
  const [selected, setSelected] = useState<number | null>(null);
  const thisYear = new Date().getFullYear();

  const rows = useMemo(() => {
    const byYear = new Map<number, Experience[]>();
    for (const e of experiences) {
      const y = e.completed
        ? e.completedAt
          ? Number(e.completedAt.slice(0, 4))
          : e.ageAtCompletion
            ? birthYear + e.ageAtCompletion
            : NaN
        : e.targetAge
          ? birthYear + e.targetAge
          : NaN;
      if (!Number.isFinite(y)) continue;
      byYear.set(y, [...(byYear.get(y) ?? []), e]);
    }
    const out: { year: number; age: number; density: number; exps: Experience[] }[] = [];
    for (let y = birthYear + 18; y <= birthYear + 40; y++) {
      const exps = byYear.get(y) ?? [];
      out.push({ year: y, age: y - birthYear, density: memoryDensity(exps), exps });
    }
    const max = Math.max(...out.map((r) => r.density));
    return out.map((r) => ({ ...r, width: r.density / max }));
  }, [experiences, birthYear]);

  const sel = rows.find((r) => r.year === selected);

  return (
    <Card>
      <CardTitle hint="ages 18–40">Memory density</CardTitle>
      <div className="grid gap-6 md:grid-cols-[1fr_18rem]">
        <div className="space-y-1">
          {rows.map((r) => {
            const future = r.year > thisYear;
            return (
              <button
                key={r.year}
                type="button"
                onClick={() => setSelected(r.year === selected ? null : r.year)}
                className={cn(
                  "grid w-full grid-cols-[3rem_1fr_2.5rem] items-center gap-2 rounded-md px-1 py-0.5 text-left text-[11px] transition-colors hover:bg-muted",
                  selected === r.year && "bg-muted",
                )}
              >
                <span className={cn("tnum", r.year === thisYear ? "text-fg" : "text-fg-faint")}>{r.year}</span>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", future ? "bg-ochre/60" : "bg-accent")}
                    style={{ width: `${Math.max(2, r.width * 100)}%` }}
                  />
                </div>
                <span className="tnum text-right text-fg-faint">{r.exps.length || ""}</span>
              </button>
            );
          })}
          <div className="flex gap-4 pt-2 text-[10px] uppercase tracking-wider text-fg-faint">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-4 rounded-full bg-accent" /> past
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-4 rounded-full bg-ochre/60" /> planned
            </span>
          </div>
        </div>
        <div className="min-w-0">
          {sel ? (
            <>
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-2xl tnum text-fg">{sel.year}</span>
                <span className="text-xs text-fg-faint">age {sel.age} · density {sel.density.toFixed(1)}</span>
              </div>
              {sel.exps.length === 0 ? (
                <p className="mt-2 text-sm text-fg-muted">Nothing recorded. In retrospect, years like this tend to compress.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {sel.exps.map((e) => (
                    <li key={e.id} className="flex items-start justify-between gap-2 text-sm">
                      <Link href={`/experiences?id=${e.id}`} className="text-fg hover:underline">
                        {e.name}
                      </Link>
                      <Badge tone={e.completed ? "moss" : "ochre"}>{e.completed ? "Done" : "Planned"}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="text-sm text-fg-muted">Select a year to see the experiences driving it.</p>
          )}
        </div>
      </div>
      <Disclaimer className="mt-5">
        Repetitive routines compress in retrospect. Novel periods leave more distinct memories. A reflective heuristic, not a measurement.
      </Disclaimer>
    </Card>
  );
}
