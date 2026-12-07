"use client";
import { useMemo, useState } from "react";
import { Button, Card, CardTitle, Dialog, Input, Label, Textarea } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { AGE_MAX, AGE_MIN } from "@/lib/model/curves";
import type { Experience, LifeStage } from "@/lib/types";
import { uid } from "@/lib/utils";

const TICKS = [18, 30, 35, 40, 50, 60, 70, 80];
const STAGE_FILLS = ["var(--accent)", "var(--slate)", "var(--moss)", "var(--ochre)", "var(--rose)"];

const W = 1000;
const PAD_L = 8;
const PAD_R = 8;
const IW = W - PAD_L - PAD_R;
const x = (age: number) => PAD_L + ((age - AGE_MIN) / (AGE_MAX - AGE_MIN)) * IW;

type Draft = Omit<LifeStage, "id"> & { id?: string };

export function AgeTimeline() {
  const data = useLifeStore((s) => s.data);
  const updateProfile = useLifeStore((s) => s.updateProfile);
  const { profile, experiences } = data;
  const stages = useMemo(() => [...profile.stages].sort((a, b) => a.start - b.start), [profile.stages]);
  const age = profile.currentAge;

  const [draft, setDraft] = useState<Draft | null>(null);

  const windows = useMemo(
    () =>
      experiences
        .filter((e): e is Experience & { window: NonNullable<Experience["window"]> } => !e.completed && !!e.window)
        .map((e) => {
          const start = e.window.start ?? e.window.peak ?? e.targetAge ?? age;
          const end = e.window.end ?? e.window.peak ?? start;
          const peak = e.window.peak ?? (start + end) / 2;
          return { exp: e, start, peak, end, fixed: start === end };
        })
        .sort((a, b) => a.start - b.start || a.end - b.end),
    [experiences, age],
  );

  const STAGE_H = 44;
  const ROW_H = 22;
  const stagesTop = 28;
  const windowsTop = stagesTop + STAGE_H + 26;
  const H = windowsTop + windows.length * ROW_H + 12;

  const save = () => {
    if (!draft) return;
    const next: LifeStage = {
      id: draft.id ?? uid("stage"),
      label: draft.label.trim() || "Stage",
      description: draft.description,
      start: Math.min(draft.start, draft.end),
      end: Math.max(draft.start, draft.end),
    };
    const others = profile.stages.filter((s) => s.id !== next.id);
    updateProfile({ stages: [...others, next].sort((a, b) => a.start - b.start) });
    setDraft(null);
  };
  const remove = () => {
    if (!draft?.id) return;
    updateProfile({ stages: profile.stages.filter((s) => s.id !== draft.id) });
    setDraft(null);
  };

  return (
    <Card>
      <CardTitle hint="Click a stage to edit. Windows are start · peak · end.">Age timeline, {AGE_MIN}–{AGE_MAX}</CardTitle>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[640px] w-full select-none" style={{ height: H * 0.9 }}>
          <defs>
            <linearGradient id="winGrad" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="var(--ochre)" stopOpacity="0.25" />
              <stop offset="50%" stopColor="var(--ochre)" stopOpacity="0.85" />
              <stop offset="100%" stopColor="var(--ochre)" stopOpacity="0.15" />
            </linearGradient>
          </defs>

          {/* ticks */}
          {TICKS.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={stagesTop - 6} y2={H - 6} stroke="var(--border)" strokeDasharray="2 4" />
              <text x={x(t)} y={12} fontSize="11" textAnchor="middle" fill="var(--fg-faint)">
                {t}
              </text>
            </g>
          ))}

          {/* stages */}
          {stages.map((s, i) => {
            const x0 = x(s.start);
            const x1 = x(Math.min(AGE_MAX, s.end + 1));
            return (
              <g key={s.id} className="cursor-pointer" onClick={() => setDraft({ ...s })}>
                <rect x={x0} y={stagesTop} width={Math.max(2, x1 - x0)} height={STAGE_H} rx={8} fill={STAGE_FILLS[i % STAGE_FILLS.length]} opacity="0.16" />
                <rect x={x0} y={stagesTop} width={Math.max(2, x1 - x0)} height={STAGE_H} rx={8} fill="none" stroke={STAGE_FILLS[i % STAGE_FILLS.length]} opacity="0.35" />
                <text x={x0 + 10} y={stagesTop + 18} fontSize="12" fill="var(--fg)" fontWeight={500}>
                  {s.label}
                </text>
                <text x={x0 + 10} y={stagesTop + 34} fontSize="10" fill="var(--fg-muted)">
                  {s.start}–{s.end}
                </text>
              </g>
            );
          })}

          {/* current age */}
          <line x1={x(age)} x2={x(age)} y1={stagesTop - 10} y2={H - 6} stroke="var(--fg)" strokeWidth="1.5" />
          <rect x={x(age) - 18} y={stagesTop - 24} width={36} height={16} rx={8} fill="var(--fg)" />
          <text x={x(age)} y={stagesTop - 12} fontSize="10" textAnchor="middle" fill="var(--bg)" fontWeight={600}>
            {age}
          </text>

          {/* experience windows */}
          <text x={PAD_L} y={windowsTop - 8} fontSize="10" fill="var(--fg-faint)" letterSpacing="0.1em">
            EXPERIENCE WINDOWS
          </text>
          {windows.map((w, i) => {
            const y = windowsTop + i * ROW_H;
            const cy = y + 7;
            if (w.fixed) {
              const cx = x(w.start);
              return (
                <g key={w.exp.id}>
                  <polygon points={`${cx},${cy - 6} ${cx + 6},${cy} ${cx},${cy + 6} ${cx - 6},${cy}`} fill="var(--ochre)" />
                  <text x={cx + 10} y={cy + 4} fontSize="10" fill="var(--fg-muted)">
                    {w.exp.name} · {w.start}
                  </text>
                </g>
              );
            }
            const x0 = x(w.start);
            const x1 = x(w.end);
            const labelInside = x1 - x0 > 180;
            return (
              <g key={w.exp.id}>
                <rect x={x0} y={cy - 3} width={Math.max(2, x1 - x0)} height={6} rx={3} fill="url(#winGrad)" />
                <circle cx={x(w.peak)} cy={cy} r={3.5} fill="var(--ochre)" stroke="var(--bg-elev)" strokeWidth="1.5" />
                <text x={labelInside ? x0 : x1 + 8} y={cy + (labelInside ? 14 : 4)} fontSize="10" fill="var(--fg-muted)">
                  {w.exp.name} · {w.start}–{w.end}
                  {w.exp.window.label ? ` · ${w.exp.window.label}` : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div className="text-xs text-fg-faint">Stages are assumed, not fixed. Edit them as life changes.</div>
        <Button size="sm" onClick={() => setDraft({ label: "", description: "", start: age, end: age + 5 })}>
          Add stage
        </Button>
      </div>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)} title={draft?.id ? "Edit stage" : "New stage"}>
        {draft && (
          <div className="space-y-3">
            <div>
              <Label>Label</Label>
              <Input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea rows={2} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start age</Label>
                <Input type="number" min={AGE_MIN} max={AGE_MAX} value={draft.start} onChange={(e) => setDraft({ ...draft, start: Number(e.target.value) })} />
              </div>
              <div>
                <Label>End age</Label>
                <Input type="number" min={AGE_MIN} max={AGE_MAX} value={draft.end} onChange={(e) => setDraft({ ...draft, end: Number(e.target.value) })} />
              </div>
            </div>
            <div className="flex justify-between pt-2">
              {draft.id ? (
                <Button variant="danger" size="sm" onClick={remove}>
                  Remove
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" onClick={save}>
                  Save
                </Button>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </Card>
  );
}
