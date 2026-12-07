"use client";
import { useMemo } from "react";
import Link from "next/link";
import { Card, CardTitle, Disclaimer } from "@/components/ui/primitives";
import { IngredientBars } from "@/components/memories/MemoryCards";
import { alivenessSignature, describeLevel, sharedIngredients, similarity } from "@/lib/model/scoring";
import type { Experience } from "@/lib/types";

export function AlivenessSignature({ completed }: { completed: Experience[] }) {
  const sig = useMemo(() => alivenessSignature(completed), [completed]);
  if (!sig) {
    return (
      <Card>
        <CardTitle>Your observed pattern</CardTitle>
        <p className="text-sm text-fg-muted">No completed experiences yet. Mark a few as completed to see which ingredients recur.</p>
      </Card>
    );
  }
  const top = sig.ranked.slice(0, 6);
  return (
    <Card>
      <CardTitle hint={`${sig.n} entries`}>Your observed pattern</CardTitle>
      <p className="mb-1 text-sm text-fg">
        Your most vivid experiences tend to contain:{" "}
        {top.map((t, i) => (
          <span key={t.key}>
            {describeLevel(t.value).toLowerCase()} {t.label.toLowerCase()}
            {i < top.length - 1 ? ", " : "."}
          </span>
        ))}
      </p>
      <p className="mb-4 text-xs text-fg-faint">Observed within your own entries. Not a validated psychological claim.</p>
      <IngredientBars items={sig.ranked.map((r) => ({ label: r.label, value: r.value }))} />
    </Card>
  );
}

export function PatternMatching({ future, completed }: { future: Experience[]; completed: Experience[] }) {
  const rows = useMemo(
    () =>
      future.map((f) => {
        const matches = completed
          .map((c) => ({ exp: c, sim: similarity(f, c), shared: sharedIngredients(f, c) }))
          .sort((a, b) => b.sim - a.sim)
          .slice(0, 3);
        const strong = matches.some((m) => m.sim >= 0.9 && (m.exp.actualRating?.aliveness ?? 0) >= 8);
        return { exp: f, matches, strong };
      }),
    [future, completed],
  );

  if (!completed.length || !future.length) return null;

  return (
    <Card>
      <CardTitle hint="cosine similarity across aliveness inputs">Pattern matching</CardTitle>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-xs">
          <thead>
            <tr className="border-b border-border text-[10px] uppercase tracking-wider text-fg-faint">
              <th className="py-2 pr-3 font-medium">Future experience</th>
              <th className="py-2 pr-3 font-medium">Resembles</th>
              <th className="py-2 font-medium">Because of</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ exp, matches, strong }) => {
              const ingredients = Array.from(new Set(matches.flatMap((m) => m.shared))).slice(0, 5);
              return (
                <tr key={exp.id} className="border-b border-border/60 align-top">
                  <td className="py-2.5 pr-3">
                    <Link href={`/experiences?id=${exp.id}`} className="font-medium text-fg hover:underline">
                      {exp.name}
                    </Link>
                    {strong && (
                      <div className="mt-1 max-w-xs text-[11px] leading-snug text-accent">
                        This experience contains several ingredients that have historically correlated with your most vivid memories.
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-fg-muted">
                    {matches.map((m) => (
                      <div key={m.exp.id} className="whitespace-nowrap">
                        {m.exp.name} <span className="tnum text-fg-faint">{(m.sim * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </td>
                  <td className="py-2.5 text-fg-muted">{ingredients.length ? ingredients.join(", ") : "No strongly shared ingredients"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Disclaimer className="mt-4">Resemblance is computed on your own aliveness inputs. It says what looks alike, not what will feel alike.</Disclaimer>
    </Card>
  );
}
