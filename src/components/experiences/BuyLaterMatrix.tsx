"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import { Button, Disclaimer, Eyebrow } from "@/components/ui/primitives";
import { buyability } from "@/lib/model/scoring";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { usePriorities } from "@/lib/store/usePriorities";
import { cn } from "@/lib/utils";

const PAD = 14; // px inset so chips never leave the box

export function BuyLaterMatrix({ onOpen }: { onOpen: (id: string) => void }) {
  const ranked = usePriorities();
  const overrides = useLifeStore((s) => s.data.matrixOverrides);
  const setOverride = useLifeStore((s) => s.setMatrixOverride);
  const horizon = useLifeStore((s) => s.data.profile.horizonYears);
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; moved: boolean } | null>(null);
  const [live, setLive] = useState<Record<string, { x: number; y: number }>>({});

  const chips = useMemo(
    () =>
      ranked.map(({ exp, p }) => {
        // Midline = the classifier's 30% relative-loss threshold, so "Now" items sit in the top half.
        const loss = p.expiration.relativeLoss;
        const y = loss < 0.3 ? (loss / 0.3) * 0.5 : 0.5 + ((loss - 0.3) / 0.5) * 0.5;
        const base = { x: buyability(exp) / 10, y: Math.min(1, y) };
        const pos = live[exp.id] ?? overrides[exp.id] ?? base;
        return { id: exp.id, name: exp.name, classification: p.classification, pos, overridden: !!overrides[exp.id] };
      }),
    [ranked, overrides, live],
  );

  const toUnit = useCallback((clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return { x: 0.5, y: 0.5 };
    const r = el.getBoundingClientRect();
    const x = (clientX - r.left - PAD) / (r.width - PAD * 2);
    const y = 1 - (clientY - r.top - PAD) / (r.height - PAD * 2);
    return { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
  }, []);

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const pos = toUnit(e.clientX, e.clientY);
    setLive((l) => ({ ...l, [drag.id]: pos }));
    if (!drag.moved) setDrag({ ...drag, moved: true });
  };
  const onPointerUp = () => {
    if (!drag) return;
    if (drag.moved && live[drag.id]) setOverride(drag.id, live[drag.id]);
    else if (!drag.moved) onOpen(drag.id);
    setLive((l) => {
      const n = { ...l };
      delete n[drag.id];
      return n;
    });
    setDrag(null);
  };

  const hasOverrides = Object.keys(overrides).length > 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="text-sm text-fg">Easy to fund later. Hard to recreate later.</p>
          <p className="text-xs text-fg-muted">
            Horizontal: can money easily buy this later? Vertical: modelled loss of opportunity over {horizon} years. Drag to override your own judgement.
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => Object.keys(overrides).forEach((id) => setOverride(id, null))} disabled={!hasOverrides}>
          Reset positions
        </Button>
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-2">
        <div className="flex flex-col items-center justify-between py-4 text-[10px] uppercase tracking-wider text-fg-faint">
          <span className="[writing-mode:vertical-rl] rotate-180">Loses value with time · high</span>
          <span className="[writing-mode:vertical-rl] rotate-180">low</span>
        </div>
        <div
          ref={ref}
          className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-2xl border border-border bg-elev touch-none md:aspect-[16/9]"
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
        >
          {/* quadrant backgrounds */}
          <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
            <Quadrant title="Hard to buy · Expires" tone="ochre" />
            <Quadrant title="Easy to fund · Impossible to recreate" tone="neutral" />
            <Quadrant title="Hard to buy · Durable" tone="accent" />
            <Quadrant title="Easy to buy · Can wait" tone="slate" />
          </div>
          <div className="pointer-events-none absolute left-1/2 top-0 h-full w-px bg-border-strong/60" />
          <div className="pointer-events-none absolute left-0 top-1/2 h-px w-full bg-border-strong/60" />

          {chips.map((c) => (
            <button
              key={c.id}
              type="button"
              title={c.name}
              onPointerDown={(e) => {
                (e.target as Element).setPointerCapture?.(e.pointerId);
                setDrag({ id: c.id, moved: false });
              }}
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border px-2 py-0.5 text-[11px] leading-4 shadow-sm transition-shadow active:cursor-grabbing",
                "max-w-[9rem] truncate whitespace-nowrap",
                drag?.id === c.id ? "z-20 shadow-md" : "z-10",
                c.classification === "now" && "border-ochre/40 bg-ochre-soft text-ochre",
                c.classification === "wait" && "border-accent/40 bg-accent-soft text-accent",
                c.classification === "later" && "border-slate/40 bg-slate-soft text-slate",
                c.classification === "low" && "border-border bg-muted text-fg-muted",
                c.overridden && "ring-1 ring-fg/30",
              )}
              style={{
                left: `calc(${PAD}px + ${c.pos.x} * (100% - ${PAD * 2}px))`,
                top: `calc(${PAD}px + ${1 - c.pos.y} * (100% - ${PAD * 2}px))`,
              }}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div />
        <div className="flex justify-between text-[10px] uppercase tracking-wider text-fg-faint">
          <span>Hard to buy later</span>
          <span>Can money easily buy this later?</span>
          <span>Easy to buy later</span>
        </div>
      </div>
      <Disclaimer>
        Positions are modelled from participation, relationship value and non-replaceable components (horizontal) and the opportunity curve (vertical). A ring marks a manual override. Click a chip to open it.
      </Disclaimer>
    </div>
  );
}

function Quadrant({ title, tone }: { title: string; tone: "ochre" | "neutral" | "accent" | "slate" }) {
  const cls = {
    ochre: "bg-ochre-soft/40 text-ochre",
    neutral: "bg-muted/60 text-fg-muted",
    accent: "bg-accent-soft/40 text-accent",
    slate: "bg-slate-soft/40 text-slate",
  }[tone];
  return (
    <div className={cn("p-3", cls)}>
      <Eyebrow className="text-current opacity-80">{title}</Eyebrow>
    </div>
  );
}
