"use client";
import { useMemo } from "react";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, Cell } from "recharts";
import { Card, CardTitle } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { alivenessScore } from "@/lib/model/scoring";
import type { Category } from "@/lib/types";

const BASELINE_CATS: Category[] = ["Partner", "Health", "Rest", "Community", "Business"];

type Pt = { name: string; x: number; y: number; current: boolean };

export function BaselinePeaks() {
  const data = useLifeStore((s) => s.data);
  const { allocations, experiences, scenarios } = data;

  const points = useMemo<Pt[]>(() => {
    const base = allocations.filter((a) => BASELINE_CATS.includes(a.category));
    const x = base.reduce((s, a) => s + a.satisfaction, 0) / (base.length || 1);
    const peaks = experiences.filter((e) => !e.completed && (e.cadence === "annual" || e.cadence === "multi-year"));
    const meanAlive = peaks.reduce((s, e) => s + alivenessScore(e.aliveness), 0) / (peaks.length || 1);
    const y = meanAlive * Math.min(1, peaks.length / 5);

    const balanced = scenarios.find((s) => s.id === "balanced");
    const refs: Pt[] = scenarios.map((s) => {
      const bRef = balanced ?? s;
      const dBiz = s.businessIntensity - bRef.businessIntensity; // −0.25..+0.25
      const dAdv = (s.adventureDays - bRef.adventureDays) / Math.max(1, bRef.adventureDays); // −0.7..+1
      return {
        name: s.name,
        x: clamp(x + dBiz * 2.4 - dAdv * 0.6),
        y: clamp(y + dAdv * 1.8 - dBiz * 3.2),
        current: false,
      };
    });
    return [{ name: "Current", x, y, current: true }, ...refs];
  }, [allocations, experiences, scenarios]);

  return (
    <Card>
      <CardTitle hint="Baseline vs peaks">Baseline and peaks</CardTitle>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 16, right: 24, bottom: 8, left: -10 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" />
            <XAxis
              type="number"
              dataKey="x"
              domain={[0, 10]}
              tick={{ fontSize: 11, fill: "var(--fg-faint)" }}
              axisLine={false}
              tickLine={false}
              label={{ value: "Baseline quality (satisfaction)", position: "insideBottom", offset: -4, fontSize: 11, fill: "var(--fg-faint)" }}
            />
            <YAxis
              type="number"
              dataKey="y"
              domain={[0, 10]}
              tick={{ fontSize: 11, fill: "var(--fg-faint)" }}
              axisLine={false}
              tickLine={false}
              label={{ value: "Peak vividness", angle: -90, position: "insideLeft", offset: 24, fontSize: 11, fill: "var(--fg-faint)" }}
            />
            <ZAxis type="number" range={[60, 160]} />
            <Tooltip
              cursor={false}
              contentStyle={{ background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
              formatter={(v, key) => [Number(v).toFixed(1), key === "x" ? "Baseline" : "Peaks"]}
              labelFormatter={() => ""}
              content={({ payload }) => {
                const p = payload?.[0]?.payload as Pt | undefined;
                if (!p) return null;
                return (
                  <div style={{ background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, padding: "6px 10px" }}>
                    <div className="font-medium text-fg">{p.name}</div>
                    <div className="text-fg-muted tnum">
                      baseline {p.x.toFixed(1)} · peaks {p.y.toFixed(1)}
                    </div>
                  </div>
                );
              }}
            />
            <Scatter data={points} isAnimationActive={false}>
              {points.map((p) => (
                <Cell key={p.name} fill={p.current ? "var(--accent)" : "var(--fg-faint)"} fillOpacity={p.current ? 1 : 0.45} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-fg-muted">
        {points.map((p) => (
          <span key={p.name} className="inline-flex items-center gap-1.5 tnum">
            <span className="h-2 w-2 rounded-full" style={{ background: p.current ? "var(--accent)" : "var(--fg-faint)", opacity: p.current ? 1 : 0.5 }} />
            {p.name} ({p.x.toFixed(1)}, {p.y.toFixed(1)})
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-fg-muted">A great life is not a collection of peaks. Strong baseline, periodic peaks.</p>
      <p className="mt-1 text-xs text-fg-faint">Scenario points are illustrative offsets from the current position, not simulations.</p>
    </Card>
  );
}

function clamp(v: number) {
  return Math.max(0, Math.min(10, v));
}
