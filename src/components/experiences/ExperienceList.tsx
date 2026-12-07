"use client";
import { useCallback, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Disclaimer, Input, PageHeader, Select, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";
import { ExperienceCard, CADENCE_LABELS, PRODUCTIVITY_LABELS } from "@/components/experiences/ExperienceCard";
import { ExperienceDialog, CATEGORIES, blankExperience } from "@/components/experiences/ExperienceDialog";
import { BuyLaterMatrix } from "@/components/experiences/BuyLaterMatrix";
import { NowLaterView } from "@/components/experiences/NowLaterView";
import { CLASS_LABELS, alivenessScore, computePriority, dividendScore, type Priority } from "@/lib/model/scoring";
import { PEOPLE } from "@/lib/data/seed";
import { useLifeStore, useModelContext } from "@/lib/store/useLifeStore";
import type { Cadence, Category, Experience, ProductivityTag } from "@/lib/types";

type Status = "future" | "completed" | "all";
type SortKey = "priority" | "intrinsic" | "expiration" | "cost" | "name";

const SORT_LABELS: Record<SortKey, string> = {
  priority: "Time-adjusted priority",
  intrinsic: "Intrinsic value",
  expiration: "Expiration",
  cost: "Cost",
  name: "Name",
};

function csvCell(v: string | number | undefined) {
  const s = v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function ExperienceList() {
  const router = useRouter();
  const params = useSearchParams();
  const experiences = useLifeStore((s) => s.data.experiences);
  const ctx = useModelContext();

  const [q, setQ] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [cadence, setCadence] = useState<Cadence | "">("");
  const [person, setPerson] = useState("");
  const [productivity, setProductivity] = useState<ProductivityTag | "">("");
  const [status, setStatus] = useState<Status>("future");
  const [sort, setSort] = useState<SortKey>("priority");
  const [view, setView] = useState("cards");

  // ?id= deep link is the source of truth for which saved experience is open.
  const openId = params.get("id");
  const [pending, setPending] = useState<Experience | null>(null); // unsaved new draft

  const open = useCallback(
    (id: string) => {
      setPending(null);
      router.replace(`/experiences?id=${id}`, { scroll: false });
    },
    [router],
  );
  const close = useCallback(() => {
    setPending(null);
    router.replace("/experiences", { scroll: false });
  }, [router]);

  const scored = useMemo(
    () => experiences.map((exp) => ({ exp, p: computePriority(exp, ctx) })),
    [experiences, ctx],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = scored.filter(({ exp }) => {
      if (status === "future" && exp.completed) return false;
      if (status === "completed" && !exp.completed) return false;
      if (category && exp.category !== category && !exp.secondaryCategories?.includes(category)) return false;
      if (cadence && exp.cadence !== cadence) return false;
      if (person && !exp.people.includes(person)) return false;
      if (productivity && exp.productivity !== productivity) return false;
      if (needle) {
        const hay = `${exp.name} ${exp.description ?? ""} ${exp.tags.join(" ")} ${exp.category}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const cmp: Record<SortKey, (a: { exp: Experience; p: Priority }, b: { exp: Experience; p: Priority }) => number> = {
      priority: (a, b) => b.p.timeAdjusted - a.p.timeAdjusted,
      intrinsic: (a, b) => b.p.intrinsic - a.p.intrinsic,
      expiration: (a, b) => b.p.expiration.relativeLoss - a.p.expiration.relativeLoss,
      cost: (a, b) => b.exp.estimatedCost - a.exp.estimatedCost,
      name: (a, b) => a.exp.name.localeCompare(b.exp.name),
    };
    return [...list].sort(cmp[sort]);
  }, [scored, q, category, cadence, person, productivity, status, sort]);

  const current = pending ?? experiences.find((e) => e.id === openId) ?? null;

  const exportCsv = () => {
    const header = [
      "id",
      "name",
      "category",
      "cost",
      "targetAge",
      "meaning",
      "alivenessScore",
      "dividendScore",
      "intrinsic",
      "opportunityNow",
      `opportunityPlus${ctx.profile.horizonYears}y`,
      "relativeLoss",
      "classification",
    ];
    const rows = scored.map(({ exp, p }) => [
      exp.id,
      exp.name,
      exp.category,
      exp.estimatedCost,
      exp.targetAge,
      exp.values.meaning,
      alivenessScore(exp.aliveness).toFixed(2),
      dividendScore(exp.dividend).toFixed(2),
      p.intrinsic.toFixed(2),
      p.expiration.now.toFixed(3),
      p.expiration.future.toFixed(3),
      p.expiration.relativeLoss.toFixed(3),
      CLASS_LABELS[p.classification].short,
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "life-portfolio-experiences.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader title="Experiences" subtitle="Some opportunities compound. Others expire. Each entry carries its own value, its own window, and its own reasons.">
        <div className="flex gap-2">
          <Button onClick={exportCsv}>Export CSV</Button>
          <Button
            variant="primary"
            onClick={() => {
              setPending(blankExperience(ctx.profile.currentAge));
            }}
          >
            New experience
          </Button>
        </div>
      </PageHeader>

      <Tabs value={view} onValueChange={setView}>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <TabsList>
            <TabsTrigger value="cards">Cards</TabsTrigger>
            <TabsTrigger value="nowlater">Now · Later · Either</TabsTrigger>
            <TabsTrigger value="matrix">Matrix</TabsTrigger>
          </TabsList>
          <span className="text-xs text-fg-faint">
            {filtered.length} of {experiences.length}
          </span>
        </div>

        <TabsContent value="cards">
          <div className="mb-5 grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
            <Input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="col-span-2" />
            <Select value={category} onChange={(e) => setCategory(e.target.value as Category | "")}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select value={cadence} onChange={(e) => setCadence(e.target.value as Cadence | "")}>
              <option value="">Any cadence</option>
              {(Object.keys(CADENCE_LABELS) as Cadence[]).map((c) => (
                <option key={c} value={c}>
                  {CADENCE_LABELS[c]}
                </option>
              ))}
            </Select>
            <Select value={person} onChange={(e) => setPerson(e.target.value)}>
              <option value="">Anyone</option>
              {PEOPLE.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
            <Select value={productivity} onChange={(e) => setProductivity(e.target.value as ProductivityTag | "")}>
              <option value="">Any productivity</option>
              {(Object.keys(PRODUCTIVITY_LABELS) as ProductivityTag[]).map((p) => (
                <option key={p} value={p}>
                  {PRODUCTIVITY_LABELS[p]}
                </option>
              ))}
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              <option value="future">Future</option>
              <option value="completed">Completed</option>
              <option value="all">All</option>
            </Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                <option key={k} value={k}>
                  Sort: {SORT_LABELS[k]}
                </option>
              ))}
            </Select>
          </div>

          {filtered.length === 0 ? (
            <p className="py-16 text-center text-sm text-fg-faint">Nothing matches these filters.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map(({ exp, p }) => (
                <ExperienceCard
                  key={exp.id}
                  exp={exp}
                  p={p}
                  factorCurves={ctx.factorCurves}
                  currentAge={ctx.profile.currentAge}
                  horizonYears={ctx.profile.horizonYears}
                  onOpen={open}
                />
              ))}
            </div>
          )}
          <Disclaimer className="mt-8" />
        </TabsContent>

        <TabsContent value="nowlater">
          <NowLaterView />
          <Disclaimer className="mt-8" />
        </TabsContent>

        <TabsContent value="matrix">
          <BuyLaterMatrix onOpen={open} />
        </TabsContent>
      </Tabs>

      <ExperienceDialog
        exp={current}
        open={!!current}
        onOpenChange={(o) => {
          if (!o) close();
        }}
        onSwitch={open}
      />
    </div>
  );
}
