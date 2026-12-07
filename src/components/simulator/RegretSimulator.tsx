"use client";
import { useMemo, useState } from "react";
import { Card, CardTitle, Eyebrow, Disclaimer, Button, Input, Label, Select, Slider, Meter } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { uid, cn } from "@/lib/utils";
import type { RegretComparison } from "@/lib/types";

const AGES = [35, 45, 60, 80];

/** Bradley–Terry ratings over statements. A "win" = the omission that would bother more. */
export function revealedPreferences(regrets: RegretComparison[], threshold = 0.1, iterations = 25) {
  const items = new Map<string, { label: string; wins: number; games: number }>();
  const pairs: [string, string][] = []; // [winner, loser]
  for (const r of regrets) {
    if (Math.abs(r.lean) <= threshold) continue;
    const winner = r.lean > 0 ? r.b : r.a;
    const loser = r.lean > 0 ? r.a : r.b;
    pairs.push([winner, loser]);
    for (const k of [winner, loser]) if (!items.has(k)) items.set(k, { label: k, wins: 0, games: 0 });
    items.get(winner)!.wins += 1;
    items.get(winner)!.games += 1;
    items.get(loser)!.games += 1;
  }
  const keys = [...items.keys()];
  const p = new Map(keys.map((k) => [k, 1]));
  for (let it = 0; it < iterations; it++) {
    const next = new Map<string, number>();
    for (const k of keys) {
      const wins = items.get(k)!.wins;
      let denom = 0;
      for (const [w, l] of pairs) {
        if (w === k || l === k) {
          const other = w === k ? l : w;
          denom += 1 / (p.get(k)! + p.get(other)!);
        }
      }
      // Tiny prior keeps undefeated/defeated items finite.
      next.set(k, (wins + 0.1) / (denom + 0.1 / (p.get(k)! + 1)));
    }
    const mean = [...next.values()].reduce((s, v) => s + v, 0) / Math.max(1, next.size);
    for (const k of keys) p.set(k, next.get(k)! / mean);
  }
  const max = Math.max(1e-9, ...keys.map((k) => p.get(k)!));
  return keys
    .map((k) => ({ label: k, rating: p.get(k)! / max, wins: items.get(k)!.wins, games: items.get(k)!.games }))
    .sort((a, b) => b.rating - a.rating);
}

function PairCard({ r, onChange }: { r: RegretComparison; onChange: (lean: number) => void }) {
  const lean = r.lean;
  return (
    <Card>
      <Eyebrow>At {r.age}</Eyebrow>
      <h3 className="mt-1 text-base text-fg">Which omission would bother me more?</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className={cn("rounded-xl border border-border p-4 transition-colors", lean < -0.1 && "border-border-strong bg-muted/60")}>
          <Eyebrow>A · I didn&apos;t</Eyebrow>
          <p className="mt-1 text-sm leading-relaxed text-fg">{r.a}</p>
        </div>
        <div className={cn("rounded-xl border border-border p-4 transition-colors", lean > 0.1 && "border-border-strong bg-muted/60")}>
          <Eyebrow>B · I didn&apos;t</Eyebrow>
          <p className="mt-1 text-sm leading-relaxed text-fg">{r.b}</p>
        </div>
      </div>
      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs text-fg-muted">
          <span className={cn(lean < -0.1 && "font-medium text-fg")}>A bothers me more</span>
          <span className={cn(Math.abs(lean) <= 0.1 && "text-fg-faint")}>undecided</span>
          <span className={cn(lean > 0.1 && "font-medium text-fg")}>B bothers me more</span>
        </div>
        <Slider value={lean} onChange={onChange} min={-1} max={1} step={0.05} tone="ochre" />
      </div>
    </Card>
  );
}

export function RegretSimulator() {
  const regrets = useLifeStore((s) => s.data.regrets);
  const updateRegret = useLifeStore((s) => s.updateRegret);
  const addRegret = useLifeStore((s) => s.addRegret);
  const [age, setAge] = useState(45);
  const [a, setA] = useState("");
  const [b, setB] = useState("");

  const ranked = useMemo(() => revealedPreferences(regrets), [regrets]);
  const answered = regrets.filter((r) => Math.abs(r.lean) > 0.1).length;

  const submit = () => {
    if (!a.trim() || !b.trim()) return;
    addRegret({ id: uid("r"), age, a: a.trim(), b: b.trim(), lean: 0 });
    setA("");
    setB("");
  };

  const sorted = [...regrets].sort((x, y) => x.age - y.age);

  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm leading-relaxed text-fg-muted">
        Imagine looking back from a later age. Each pair holds two things you did not do. Neither answer is correct. Leave the slider in the middle if you genuinely cannot say.
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        {sorted.map((r) => (
          <PairCard key={r.id} r={r} onChange={(lean) => updateRegret(r.id, lean)} />
        ))}
      </div>

      <Card>
        <CardTitle>Add a pair</CardTitle>
        <div className="grid gap-3 md:grid-cols-[120px_1fr_1fr_auto] md:items-end">
          <div>
            <Label>Looking back at</Label>
            <Select value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full">
              {AGES.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>A — I didn&apos;t…</Label>
            <Input value={a} onChange={(e) => setA(e.target.value)} placeholder="e.g. invest an extra €20,000 at 28" />
          </div>
          <div>
            <Label>B — I didn&apos;t…</Label>
            <Input value={b} onChange={(e) => setB(e.target.value)} placeholder="e.g. take the trip with my friends" />
          </div>
          <Button onClick={submit} disabled={!a.trim() || !b.trim()}>
            Add
          </Button>
        </div>
      </Card>

      <Card>
        <CardTitle hint={`${answered} of ${regrets.length} pairs answered`}>Revealed preferences</CardTitle>
        {ranked.length === 0 ? (
          <p className="text-sm text-fg-muted">Move a slider away from the centre and a ranking will appear here.</p>
        ) : (
          <>
            <p className="mb-4 text-xs text-fg-faint">What you seem least willing to give up. A relative ordering from your own comparisons, nothing more.</p>
            <ol className="space-y-3">
              {ranked.map((it, i) => (
                <li key={it.label} className="grid grid-cols-[24px_1fr_auto] items-center gap-3">
                  <span className="font-serif text-lg tnum text-fg-faint">{i + 1}</span>
                  <div className="min-w-0">
                    <div className="truncate text-sm text-fg">{it.label}</div>
                    <Meter value={it.rating} tone={i === 0 ? "ochre" : "accent"} className="mt-1.5 max-w-xs" />
                  </div>
                  <span className="text-[11px] tnum text-fg-faint">
                    {it.wins}/{it.games}
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </Card>

      <Disclaimer>A reflection tool, not a verdict. Ratings are a Bradley–Terry tally over the comparisons you have answered; they change as you do.</Disclaimer>
    </div>
  );
}
