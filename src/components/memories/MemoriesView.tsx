"use client";
import { useMemo, useState } from "react";
import { Eyebrow, PageHeader } from "@/components/ui/primitives";
import { ExperienceDialog } from "@/components/experiences/ExperienceDialog";
import { MemoryCard } from "@/components/memories/MemoryCards";
import { AlivenessSignature, PatternMatching } from "@/components/memories/Patterns";
import { DividendTimeline } from "@/components/memories/DividendTimeline";
import { MemoryDensity } from "@/components/memories/MemoryDensity";
import { useLifeStore } from "@/lib/store/useLifeStore";

export function MemoriesView() {
  const experiences = useLifeStore((s) => s.data.experiences);
  const birthYear = useLifeStore((s) => s.data.profile.birthYear);
  const [openId, setOpenId] = useState<string | null>(null);

  const completed = useMemo(
    () =>
      experiences
        .filter((e) => e.completed)
        .sort((a, b) => Number(b.completedAt?.slice(0, 4) ?? 0) - Number(a.completedAt?.slice(0, 4) ?? 0)),
    [experiences],
  );
  const future = useMemo(() => experiences.filter((e) => !e.completed), [experiences]);
  const current = experiences.find((e) => e.id === openId) ?? null;

  return (
    <div className="space-y-10">
      <PageHeader
        title="Memories"
        subtitle="What already happened, scored in retrospect. The record is small, so treat every pattern as a hypothesis about yourself."
      />

      <section>
        <Eyebrow className="mb-3">Completed · {completed.length}</Eyebrow>
        {completed.length === 0 ? (
          <p className="text-sm text-fg-muted">No completed experiences yet. Open an experience and toggle Completion to start the record.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {completed.map((e) => (
              <MemoryCard key={e.id} exp={e} onOpen={setOpenId} />
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <AlivenessSignature completed={completed} />
        <DividendTimeline experiences={experiences} initialId={completed[0]?.id} />
      </section>

      <section>
        <PatternMatching future={future} completed={completed} />
      </section>

      <section>
        <MemoryDensity experiences={experiences} birthYear={birthYear} />
      </section>

      <ExperienceDialog exp={current} open={!!current} onOpenChange={(o) => !o && setOpenId(null)} onSwitch={setOpenId} />
    </div>
  );
}
