"use client";
import { useRef, useState } from "react";
import { Button, Card, CardTitle, Dialog } from "@/components/ui/primitives";
import { useLifeStore, useModelContext } from "@/lib/store/useLifeStore";
import { computePriority, alivenessScore, dividendScore, opportunityAt } from "@/lib/model/scoring";
import type { LifeData } from "@/lib/types";

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvCell(v: unknown) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function DataSettings() {
  const data = useLifeStore((s) => s.data);
  const importData = useLifeStore((s) => s.importData);
  const resetToSeed = useLifeStore((s) => s.resetToSeed);
  const ctx = useModelContext();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const exportJSON = () => download(`life-portfolio-${today}.json`, JSON.stringify(data, null, 2), "application/json");

  const exportCSV = () => {
    const h = ctx.profile.horizonYears;
    const header = ["id", "name", "category", "cost", "targetAge", "meaning", "alivenessScore", "dividendScore", "intrinsic", "oppNow", `opp+${h}y`, "relativeLoss", "classification"];
    const rows = data.experiences.map((e) => {
      const p = computePriority(e, ctx);
      return [
        e.id,
        e.name,
        e.category,
        e.estimatedCost,
        e.targetAge ?? "",
        e.values.meaning,
        alivenessScore(e.aliveness).toFixed(2),
        dividendScore(e.dividend).toFixed(2),
        p.intrinsic.toFixed(2),
        opportunityAt(e, ctx.profile.currentAge, ctx.factorCurves).toFixed(3),
        opportunityAt(e, ctx.profile.currentAge + h, ctx.factorCurves).toFixed(3),
        p.expiration.relativeLoss.toFixed(3),
        p.classification,
      ];
    });
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    download(`life-portfolio-experiences-${today}.csv`, csv, "text/csv");
  };

  const onImport = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<LifeData>;
      if (typeof parsed.version !== "number" || !Array.isArray(parsed.experiences)) {
        setMessage("That file does not look like a Life Portfolio export (missing version or experiences).");
        return;
      }
      importData({ ...data, ...(parsed as LifeData) });
      setMessage(`Imported ${parsed.experiences.length} experiences from ${file.name}.`);
    } catch {
      setMessage("Could not read that file as JSON.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Card>
      <CardTitle hint="Data stays on this device">Data</CardTitle>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={exportJSON}>Export JSON</Button>
        <Button size="sm" onClick={() => fileRef.current?.click()}>Import JSON</Button>
        <Button size="sm" onClick={exportCSV}>Export experiences CSV</Button>
        <Button size="sm" variant="danger" onClick={() => setConfirmReset(true)}>Reset to seed data</Button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
      </div>
      {message && <p className="mt-3 text-[13px] text-fg-muted">{message}</p>}
      <p className="mt-3 text-xs text-fg-faint">
        Everything is stored in local storage in this browser. Export before clearing site data or switching devices.
      </p>
      <Dialog open={confirmReset} onOpenChange={setConfirmReset} title="Reset to seed data?">
        <p className="text-sm text-fg-muted">
          This replaces every experience, setting and review on this device with the original seed. Export first if you want to keep anything.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={() => setConfirmReset(false)}>Keep my data</Button>
          <Button
            variant="danger"
            onClick={() => {
              resetToSeed();
              setConfirmReset(false);
              setMessage("Reset to seed data.");
            }}
          >
            Reset
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}

const NOTES: string[] = [
  "Opportunity curves are subjective. They describe how available an experience feels at each age, not a measured probability.",
  "Composite opportunity combines factor curves with a weighted geometric mean, so one weak factor lowers the result without collapsing it to zero.",
  "Intrinsic value is a weighted average of seven 0–10 components; the philosophy sliders nudge those weights.",
  "Time-adjusted priority multiplies intrinsic value by 1 + expiration weight × relative opportunity loss over the horizon.",
  "Classification: intrinsic below 5 → Low. Opportunity rising more than 15% over the horizon → Later. Relative loss of 30% or more, or pressure of 0.25 or more → Now. Otherwise Either.",
  "Finance uses real returns with no tax, inflation shocks or windfalls. Future value = present cost × (1 + real return)^years.",
  "Freedom utility is a piecewise curve through your thresholds. It encodes a preference, not a fact about money.",
];

export function ModelNotes() {
  return (
    <Card>
      <CardTitle>Model notes</CardTitle>
      <ol className="space-y-2.5 text-[13px] leading-relaxed text-fg-muted">
        {NOTES.map((n, i) => (
          <li key={i} className="flex gap-3">
            <span className="tnum text-fg-faint">{String(i + 1).padStart(2, "0")}</span>
            <span>{n}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
