"use client";
import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Badge,
  Button,
  Dialog,
  Disclaimer,
  Eyebrow,
  Input,
  Label,
  Select,
  SliderRow,
  Stat,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/ui/primitives";
import { CurveEditor } from "@/components/charts/CurveEditor";
import { ClassificationBadge } from "@/components/experiences/ClassificationBadge";
import { PRODUCTIVITY_LABELS, CADENCE_LABELS } from "@/components/experiences/ExperienceCard";
import {
  ALIVENESS_KEYS,
  ALIVENESS_LABELS,
  CLASS_LABELS,
  DIVIDEND_KEYS,
  DIVIDEND_LABELS,
  alivenessScore,
  computePriority,
  describeLevel,
  dividendScore,
  dividendStream,
  expiration,
  explainPriority,
  opportunityAt,
} from "@/lib/model/scoring";
import { AGE_MAX, AGE_MIN, interpolate, presetCurve } from "@/lib/model/curves";
import { formatEUR } from "@/lib/model/finance";
import { PEOPLE } from "@/lib/data/seed";
import { useLifeStore, useModelContext } from "@/lib/store/useLifeStore";
import { pct, uid } from "@/lib/utils";
import type {
  ActualRating,
  Cadence,
  Category,
  ComponentKind,
  CurvePoint,
  Experience,
  ExperienceComponent,
  ProductivityTag,
  ValueInputs,
} from "@/lib/types";

export const CATEGORIES: Category[] = [
  "Business",
  "Partner",
  "Family",
  "Friends",
  "Sport",
  "Adventure",
  "Travel",
  "Learning",
  "Health",
  "Rest",
  "Community",
  "Creativity",
];

const CADENCES: Cadence[] = ["weekly", "quarterly", "annual", "multi-year"];
const PRODUCTIVITY: ProductivityTag[] = ["economically-productive", "experientially-productive", "both", "neither"];
const COMPONENT_KINDS: { kind: ComponentKind; label: string }[] = [
  { kind: "replaceable", label: "Replaceable" },
  { kind: "time-specific", label: "Time-specific" },
  { kind: "relationship-specific", label: "Relationship-specific" },
  { kind: "life-stage", label: "Life-stage" },
];

const VALUE_LABELS: Record<keyof ValueInputs, { label: string; hint?: string }> = {
  meaning: { label: "Meaning" },
  relationshipValue: { label: "Relationship value" },
  growthValue: { label: "Growth value" },
  healthValue: { label: "Health value" },
  identityValue: { label: "Identity value" },
  participation: { label: "Participation", hint: "0 consumed → 10 fully participatory" },
};

const RATING_KEYS: { key: keyof ActualRating; label: string }[] = [
  { key: "aliveness", label: "Aliveness" },
  { key: "meaning", label: "Meaning" },
  { key: "memoryStrength", label: "Memory strength" },
  { key: "novelty", label: "Novelty" },
  { key: "socialConnection", label: "Social connection" },
  { key: "growth", label: "Growth" },
];

/** A sensible blank experience. */
export function blankExperience(currentAge: number): Experience {
  return {
    id: uid("exp"),
    name: "New experience",
    description: "",
    category: "Adventure",
    tags: [],
    productivity: "experientially-productive",
    targetAge: currentAge + 1,
    durationDays: 7,
    estimatedCost: 1000,
    values: { meaning: 5, relationshipValue: 5, growthValue: 5, healthValue: 5, identityValue: 5, participation: 5 },
    aliveness: {
      novelty: 5,
      uncertainty: 5,
      agency: 5,
      physicalEngagement: 5,
      socialConnection: 5,
      skillChallenge: 5,
      environmentalChange: 5,
      presence: 5,
      emotionalSignificance: 5,
      storyValue: 5,
      identityExpansion: 5,
    },
    dividend: {
      intensity: 5,
      memoryDurability: 5,
      socialSharing: 5,
      identityImpact: 5,
      repeatRecall: 5,
      relationshipStrengthening: 5,
      storyValue: 5,
      skillPersistence: 5,
    },
    opportunityCurve: presetCurve("gradual"),
    people: [],
    components: [],
  };
}

const tooltipStyle = { background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

export function ExperienceDialog({
  exp,
  open,
  onOpenChange,
  onSwitch,
}: {
  exp: Experience | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** Called after duplicate so the caller can open the copy. */
  onSwitch?: (id: string) => void;
}) {
  if (!exp || !open) return null;
  // Keyed so the draft resets whenever a different experience is opened.
  return <DialogBody key={exp.id} exp={exp} open={open} onOpenChange={onOpenChange} onSwitch={onSwitch} />;
}

function DialogBody({
  exp,
  open,
  onOpenChange,
  onSwitch,
}: {
  exp: Experience;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSwitch?: (id: string) => void;
}) {
  const ctx = useModelContext();
  const upsert = useLifeStore((s) => s.upsertExperience);
  const remove = useLifeStore((s) => s.deleteExperience);
  const [draft, setDraft] = useState<Experience | null>(() => structuredClone(exp));
  const [tab, setTab] = useState("overview");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const patch = (p: Partial<Experience>) => setDraft((d) => (d ? { ...d, ...p } : d));

  const priority = useMemo(() => (draft ? computePriority(draft, ctx) : null), [draft, ctx]);
  const secondary = useMemo(
    () => (draft ? expiration(draft, ctx.profile.currentAge, ctx.profile.secondaryHorizonYears, ctx.factorCurves) : null),
    [draft, ctx],
  );

  const compositeReference = useMemo(() => {
    if (!draft || !draft.compositeFactors?.length) return [];
    const pts: CurvePoint[] = [];
    for (let a = AGE_MIN; a <= AGE_MAX; a += 2) pts.push({ age: a, opportunity: opportunityAt(draft, a, ctx.factorCurves) });
    return [{ label: "Composite result", points: pts, color: "var(--ochre)" }];
  }, [draft, ctx.factorCurves]);

  const stream = useMemo(() => (draft ? dividendStream(draft.dividend, 30) : []), [draft]);

  if (!draft || !priority || !secondary) return null;

  const save = () => {
    upsert({ ...draft, name: draft.name.trim() || "Untitled experience" });
    onOpenChange(false);
  };
  const duplicate = () => {
    const copy: Experience = { ...structuredClone(draft), id: uid("exp"), name: `${draft.name} (copy)` };
    upsert(copy);
    onSwitch?.(copy.id);
  };
  const del = () => {
    remove(draft.id);
    onOpenChange(false);
  };

  const nonReplaceable = (draft.components ?? []).filter((c) => c.kind !== "replaceable").length;
  const aScore = alivenessScore(draft.aliveness);
  const dScore = dividendScore(draft.dividend);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={draft.name || "Experience"} wide>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-5 flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="aliveness">Aliveness</TabsTrigger>
          <TabsTrigger value="dividend">Dividend</TabsTrigger>
          <TabsTrigger value="opportunity">Opportunity</TabsTrigger>
          <TabsTrigger value="components">Components</TabsTrigger>
          <TabsTrigger value="why">Why</TabsTrigger>
          <TabsTrigger value="completion">Completion</TabsTrigger>
        </TabsList>

        {/* ---------- Overview ---------- */}
        <TabsContent value="overview" className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <Label>Name</Label>
              <Input value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Description</Label>
              <Textarea rows={2} value={draft.description ?? ""} onChange={(e) => patch({ description: e.target.value })} />
            </div>
            <div>
              <Label>Category</Label>
              <Select className="w-full" value={draft.category} onChange={(e) => patch({ category: e.target.value as Category })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Secondary category</Label>
              <Select
                className="w-full"
                value={draft.secondaryCategories?.[0] ?? ""}
                onChange={(e) => patch({ secondaryCategories: e.target.value ? [e.target.value as Category] : [] })}
              >
                <option value="">None</option>
                {CATEGORIES.filter((c) => c !== draft.category).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Cadence</Label>
              <Select
                className="w-full"
                value={draft.cadence ?? ""}
                onChange={(e) => patch({ cadence: (e.target.value || undefined) as Cadence | undefined })}
              >
                <option value="">Once</option>
                {CADENCES.map((c) => (
                  <option key={c} value={c}>
                    {CADENCE_LABELS[c]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Productivity</Label>
              <Select className="w-full" value={draft.productivity} onChange={(e) => patch({ productivity: e.target.value as ProductivityTag })}>
                {PRODUCTIVITY.map((p) => (
                  <option key={p} value={p}>
                    {PRODUCTIVITY_LABELS[p]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Estimated cost (EUR)</Label>
              <Input type="number" min={0} value={draft.estimatedCost} onChange={(e) => patch({ estimatedCost: Number(e.target.value) || 0 })} />
            </div>
            <div>
              <Label>Duration (days)</Label>
              <Input type="number" min={0} value={draft.durationDays ?? ""} onChange={(e) => patch({ durationDays: e.target.value === "" ? undefined : Number(e.target.value) })} />
            </div>
            <div>
              <Label>Target age</Label>
              <Input type="number" min={AGE_MIN} max={AGE_MAX} value={draft.targetAge ?? ""} onChange={(e) => patch({ targetAge: e.target.value === "" ? undefined : Number(e.target.value) })} />
            </div>
            <div>
              <Label>Tags (comma-separated)</Label>
              <Input
                value={draft.tags.join(", ")}
                onChange={(e) =>
                  patch({
                    tags: e.target.value
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
            <div className="md:col-span-2">
              <Label>People</Label>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {PEOPLE.map((person) => {
                  const on = draft.people.includes(person);
                  return (
                    <label key={person} className="inline-flex items-center gap-2 text-sm text-fg-muted">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={(e) =>
                          patch({ people: e.target.checked ? [...draft.people, person] : draft.people.filter((x) => x !== person) })
                        }
                        className="accent-[var(--accent)]"
                      />
                      {person}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <Eyebrow className="mb-2">Value inputs</Eyebrow>
            <div className="grid gap-x-8 md:grid-cols-2">
              {(Object.keys(VALUE_LABELS) as (keyof ValueInputs)[]).map((k) => (
                <SliderRow
                  key={k}
                  label={VALUE_LABELS[k].label}
                  hint={VALUE_LABELS[k].hint}
                  value={draft.values[k]}
                  onChange={(v) => patch({ values: { ...draft.values, [k]: v } })}
                />
              ))}
            </div>
          </div>

          <div>
            <Label>Notes</Label>
            <Textarea rows={3} value={draft.notes ?? ""} onChange={(e) => patch({ notes: e.target.value })} />
          </div>
        </TabsContent>

        {/* ---------- Aliveness ---------- */}
        <TabsContent value="aliveness" className="space-y-4">
          <div className="flex items-baseline justify-between">
            <p className="max-w-xl text-sm text-fg-muted">Ingredients that tend to make an experience feel vivid while it happens. Subjective controls, not measurements.</p>
            <Stat label="Aliveness" value={aScore.toFixed(1)} sub={describeLevel(aScore)} tone="accent" />
          </div>
          <div className="grid gap-x-8 md:grid-cols-2">
            {ALIVENESS_KEYS.map((k) => (
              <SliderRow
                key={k}
                label={ALIVENESS_LABELS[k]}
                value={draft.aliveness[k]}
                onChange={(v) => patch({ aliveness: { ...draft.aliveness, [k]: v } })}
              />
            ))}
          </div>
        </TabsContent>

        {/* ---------- Dividend ---------- */}
        <TabsContent value="dividend" className="space-y-4">
          <div className="flex items-baseline justify-between">
            <p className="max-w-xl text-sm text-fg-muted">What the experience keeps paying after it ends: memory, recollection, stories, identity.</p>
            <Stat label="Dividend" value={dScore.toFixed(1)} sub={describeLevel(dScore)} tone="slate" />
          </div>
          <div className="grid gap-x-8 md:grid-cols-2">
            {DIVIDEND_KEYS.map((k) => (
              <SliderRow
                key={k}
                label={DIVIDEND_LABELS[k]}
                value={draft.dividend[k]}
                onChange={(v) => patch({ dividend: { ...draft.dividend, [k]: v } })}
                tone="slate"
              />
            ))}
          </div>
          <div>
            <Eyebrow className="mb-2">Dividend stream, 30 years (relative units)</Eyebrow>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stream} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="year" tick={{ fontSize: 10, fill: "var(--fg-faint)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "var(--fg-faint)" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="immediate" name="Immediate" stackId="1" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.35} />
                  <Area type="monotone" dataKey="memory" name="Memory" stackId="1" stroke="var(--slate)" fill="var(--slate)" fillOpacity={0.25} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        {/* ---------- Opportunity ---------- */}
        <TabsContent value="opportunity" className="space-y-5">
          <CurveEditor
            points={draft.opportunityCurve.controlPoints}
            onChange={(controlPoints) => patch({ opportunityCurve: { ...draft.opportunityCurve, controlPoints } })}
            preset={draft.opportunityCurve.preset}
            onPresetChange={(preset) => patch({ opportunityCurve: { ...draft.opportunityCurve, preset } })}
            currentAge={ctx.profile.currentAge}
            markerAge={draft.targetAge}
            references={compositeReference}
          />
          {compositeReference.length > 0 && (
            <p className="text-[11px] text-fg-faint">Dashed ochre line: the composite result once factor curves are applied.</p>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <Eyebrow className="mb-2">Composite factors</Eyebrow>
              <p className="mb-3 text-xs text-fg-muted">Optional. Combine the base curve with underlying factor curves via a weighted geometric mean.</p>
              <div className="space-y-2">
                {ctx.factorCurves.map((fc) => {
                  const entry = draft.compositeFactors?.find((f) => f.factor === fc.key);
                  return (
                    <div key={fc.key} className="rounded-lg border border-border px-3 py-2">
                      <label className="flex items-center gap-2 text-sm text-fg">
                        <input
                          type="checkbox"
                          checked={!!entry}
                          className="accent-[var(--accent)]"
                          onChange={(e) => {
                            const list = (draft.compositeFactors ?? []).filter((f) => f.factor !== fc.key);
                            patch({ compositeFactors: e.target.checked ? [...list, { factor: fc.key, weight: 1 }] : list });
                          }}
                        />
                        {fc.label}
                        <span className="ml-auto text-xs tnum text-fg-faint">
                          now {pct(interpolate(fc.points, ctx.profile.currentAge))}
                        </span>
                      </label>
                      {entry && (
                        <SliderRow
                          label="Weight"
                          value={entry.weight}
                          min={0.25}
                          max={3}
                          step={0.25}
                          format={(v) => `×${v.toFixed(2)}`}
                          onChange={(w) =>
                            patch({
                              compositeFactors: (draft.compositeFactors ?? []).map((f) => (f.factor === fc.key ? { ...f, weight: w } : f)),
                            })
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <Eyebrow className="mb-2">Window</Eyebrow>
              <p className="mb-3 text-xs text-fg-muted">A descriptive window for the experience, in years of age.</p>
              <div className="grid grid-cols-3 gap-3">
                {(["start", "peak", "end"] as const).map((k) => (
                  <div key={k}>
                    <Label>{k[0].toUpperCase() + k.slice(1)}</Label>
                    <Input
                      type="number"
                      min={AGE_MIN}
                      max={AGE_MAX}
                      value={draft.window?.[k] ?? ""}
                      onChange={(e) =>
                        patch({ window: { ...(draft.window ?? {}), [k]: e.target.value === "" ? undefined : Number(e.target.value) } })
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <Label>Window label</Label>
                <Input value={draft.window?.label ?? ""} onChange={(e) => patch({ window: { ...(draft.window ?? {}), label: e.target.value } })} />
              </div>
              <div className="mt-5">
                <Label>Can money buy this later? (override, 0 hard → 10 easy)</Label>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={typeof draft.buyability === "number"}
                    onChange={(on) => patch({ buyability: on ? 5 : undefined })}
                    label={typeof draft.buyability === "number" ? "Manual" : "Heuristic"}
                  />
                </div>
                {typeof draft.buyability === "number" && (
                  <SliderRow label="Buyability" value={draft.buyability} onChange={(v) => patch({ buyability: v })} tone="slate" />
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ---------- Components ---------- */}
        <TabsContent value="components" className="space-y-4">
          <p className="max-w-xl text-sm text-fg-muted">
            Break the experience into its parts. Replaceable parts can be bought again later. The others cannot.
          </p>
          <div className="space-y-2">
            {(draft.components ?? []).map((c, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <Input
                  className="min-w-0 flex-1"
                  value={c.label}
                  placeholder="Component"
                  onChange={(e) => {
                    const next = [...(draft.components ?? [])];
                    next[i] = { ...c, label: e.target.value };
                    patch({ components: next });
                  }}
                />
                <Select
                  value={c.kind}
                  onChange={(e) => {
                    const next = [...(draft.components ?? [])];
                    next[i] = { ...c, kind: e.target.value as ComponentKind };
                    patch({ components: next });
                  }}
                >
                  {COMPONENT_KINDS.map((k) => (
                    <option key={k.kind} value={k.kind}>
                      {k.label}
                    </option>
                  ))}
                </Select>
                <Button size="sm" variant="ghost" onClick={() => patch({ components: (draft.components ?? []).filter((_, j) => j !== i) })}>
                  Remove
                </Button>
              </div>
            ))}
          </div>
          <Button
            size="sm"
            onClick={() => {
              const next: ExperienceComponent = { label: "", kind: "replaceable" };
              patch({ components: [...(draft.components ?? []), next] });
            }}
          >
            Add component
          </Button>
          {(draft.components ?? []).length > 0 && (
            <p className="text-sm text-fg">
              <span className="tnum text-ochre">{nonReplaceable}</span> of {(draft.components ?? []).length} components cannot be recreated later.
            </p>
          )}
        </TabsContent>

        {/* ---------- Why ---------- */}
        <TabsContent value="why" className="space-y-5">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Intrinsic value" value={priority.intrinsic.toFixed(1)} sub={describeLevel(priority.intrinsic)} tone="accent" />
            <Stat
              label={`Expiration · ${ctx.profile.horizonYears}y`}
              value={`−${Math.round(priority.expiration.relativeLoss * 100)}%`}
              sub={`${pct(priority.expiration.now)} → ${pct(priority.expiration.future)}`}
              tone="ochre"
            />
            <Stat
              label={`Expiration · ${ctx.profile.secondaryHorizonYears}y`}
              value={`−${Math.round(secondary.relativeLoss * 100)}%`}
              sub={`${pct(secondary.now)} → ${pct(secondary.future)}`}
              tone="ochre"
            />
            <Stat label="Time-adjusted priority" value={priority.timeAdjusted.toFixed(1)} sub={`urgency weight ×${priority.urgency.toFixed(2)}`} />
          </div>
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Eyebrow>Why this ranks here</Eyebrow>
              <ClassificationBadge classification={priority.classification} />
            </div>
            <ul className="space-y-1 text-sm text-fg">
              {explainPriority(draft, priority, ctx.profile).map((line, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-fg-faint">·</span>
                  {line}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-fg-muted">
              <span className="font-medium text-fg">{CLASS_LABELS[priority.classification].label}.</span>{" "}
              {verdictCopy(priority.classification, priority.intrinsic, priority.expiration.relativeLoss, ctx.profile.horizonYears)}
            </p>
          </div>
          <div className="text-xs text-fg-muted">
            Intrinsic value and temporal urgency are kept separate. Priority = intrinsic × (1 + urgency × relative loss). Cost at comparison age:{" "}
            <span className="tnum">{formatEUR(priority.financial.futureAtComparison)}</span> if invested for {priority.financial.years} years instead.
          </div>
          <Disclaimer />
        </TabsContent>

        {/* ---------- Completion ---------- */}
        <TabsContent value="completion" className="space-y-5">
          <Switch checked={!!draft.completed} onChange={(v) => patch({ completed: v })} label={draft.completed ? "Completed" : "Not yet done"} />
          {draft.completed && (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>Year completed</Label>
                  <Input
                    type="number"
                    value={draft.completedAt ?? ""}
                    onChange={(e) => {
                      const year = e.target.value;
                      const age = year ? Number(year) - ctx.profile.birthYear : undefined;
                      patch({ completedAt: year || undefined, ageAtCompletion: age && age > 0 ? age : draft.ageAtCompletion });
                    }}
                  />
                </div>
                <div>
                  <Label>Age at completion</Label>
                  <Input type="number" value={draft.ageAtCompletion ?? ""} onChange={(e) => patch({ ageAtCompletion: e.target.value === "" ? undefined : Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <Eyebrow className="mb-1">Actual rating, in retrospect</Eyebrow>
                <p className="mb-2 text-xs text-fg-muted">How it actually felt, compared with how you expected it to feel.</p>
                <div className="grid gap-x-8 md:grid-cols-2">
                  {RATING_KEYS.map(({ key, label }) => (
                    <SliderRow
                      key={key}
                      label={label}
                      value={draft.actualRating?.[key] ?? 5}
                      onChange={(v) => patch({ actualRating: { ...(draft.actualRating ?? {}), [key]: v } })}
                      tone="ochre"
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>

      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        {confirmDelete ? (
          <>
            <span className="text-sm text-fg-muted">Delete this experience?</span>
            <Button size="sm" variant="danger" onClick={del}>
              Confirm delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}>
            Delete
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={duplicate}>
          Duplicate
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <Badge tone={draft.completed ? "moss" : "neutral"}>{draft.completed ? "Completed" : "Future"}</Badge>
          <Button variant="primary" onClick={save}>
            Save
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function verdictCopy(c: "now" | "wait" | "later" | "low", intrinsic: number, loss: number, horizon: number) {
  const lossPct = Math.round(loss * 100);
  switch (c) {
    case "now":
      return `Modelled value is ${describeLevel(intrinsic).toLowerCase()} and the opportunity is assumed to fall about ${lossPct}% within ${horizon} years. Waiting costs more than it saves.`;
    case "wait":
      return `Modelled value is ${describeLevel(intrinsic).toLowerCase()} and the window stays largely open over ${horizon} years. Timing is a choice, not a constraint.`;
    case "later":
      return `The opportunity is assumed to rise over the next ${horizon} years. Its natural life stage has not arrived yet.`;
    default:
      return `Modelled value sits below the bar under the current weights. Revisit if the inputs change.`;
  }
}
