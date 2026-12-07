"use client";
import { Button, Card, CardTitle, Input, Label, SliderRow } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { uid } from "@/lib/utils";
import type { LifeStage } from "@/lib/types";
import { X } from "lucide-react";

export function ProfileSettings() {
  const profile = useLifeStore((s) => s.data.profile);
  const updateProfile = useLifeStore((s) => s.updateProfile);

  return (
    <Card>
      <CardTitle>Profile</CardTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label>Name</Label>
          <Input value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} />
        </div>
        <div>
          <Label>City</Label>
          <Input value={profile.city} onChange={(e) => updateProfile({ city: e.target.value })} />
        </div>
        <div>
          <Label>Current age</Label>
          <Input type="number" min={18} max={80} value={profile.currentAge} onChange={(e) => updateProfile({ currentAge: Number(e.target.value) })} />
        </div>
        <div>
          <Label>Birth year</Label>
          <Input type="number" value={profile.birthYear} onChange={(e) => updateProfile({ birthYear: Number(e.target.value) })} />
        </div>
      </div>
      <div className="mt-4 space-y-1">
        <SliderRow label="Horizon" value={profile.horizonYears} min={1} max={20} step={1} format={(v) => `${v} years`} onChange={(v) => updateProfile({ horizonYears: v })} hint="The primary window over which expiration is measured." tone="ochre" />
        <SliderRow label="Secondary horizon" value={profile.secondaryHorizonYears} min={1} max={10} step={1} format={(v) => `${v} years`} onChange={(v) => updateProfile({ secondaryHorizonYears: v })} tone="ochre" />
        <SliderRow label="Expiration weight" value={profile.expirationWeight} min={0} max={2} step={0.05} format={(v) => v.toFixed(2)} onChange={(v) => updateProfile({ expirationWeight: v })} hint="How much temporal urgency is allowed to lift an experience's ranking." tone="ochre" />
      </div>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-muted px-3 py-2 text-xs text-fg-muted">timeAdjustedPriority = intrinsicValue × (1 + expirationWeight × relativeOpportunityLoss)</pre>
    </Card>
  );
}

export function LifeStagesSettings() {
  const stages = useLifeStore((s) => s.data.profile.stages);
  const updateProfile = useLifeStore((s) => s.updateProfile);

  const set = (id: string, patch: Partial<LifeStage>) =>
    updateProfile({ stages: stages.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const remove = (id: string) => updateProfile({ stages: stages.filter((s) => s.id !== id) });
  const add = () => {
    const last = stages[stages.length - 1];
    const start = last ? last.end + 1 : 18;
    updateProfile({ stages: [...stages, { id: uid("stage"), start, end: start + 10, label: "New stage", description: "" }] });
  };

  return (
    <Card>
      <CardTitle hint="Used for the life map and stage-aware copy">Life stages</CardTitle>
      <div className="space-y-3">
        {stages.map((s) => (
          <div key={s.id} className="grid grid-cols-[1fr_64px_64px_32px] items-end gap-2 md:grid-cols-[200px_1fr_72px_72px_32px]">
            <div className="col-span-4 md:col-span-1">
              <Label>Label</Label>
              <Input value={s.label} onChange={(e) => set(s.id, { label: e.target.value })} />
            </div>
            <div className="col-span-4 md:col-span-1">
              <Label>Description</Label>
              <Input value={s.description} onChange={(e) => set(s.id, { description: e.target.value })} />
            </div>
            <div>
              <Label>Start</Label>
              <Input type="number" value={s.start} onChange={(e) => set(s.id, { start: Number(e.target.value) })} />
            </div>
            <div>
              <Label>End</Label>
              <Input type="number" value={s.end} onChange={(e) => set(s.id, { end: Number(e.target.value) })} />
            </div>
            <button aria-label="Remove stage" onClick={() => remove(s.id)} className="mb-1 rounded-md p-2 text-fg-faint hover:bg-muted hover:text-fg">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
      <Button size="sm" className="mt-4" onClick={add}>Add stage</Button>
    </Card>
  );
}
