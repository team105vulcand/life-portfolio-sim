"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge, Card, CardTitle, Eyebrow, PageHeader, Select, Stat, Textarea } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";
import { usePriorities } from "@/lib/store/usePriorities";
import { REVIEW_QUESTIONS } from "@/lib/data/seed";
import { formatCompact } from "@/lib/model/finance";
import { cn } from "@/lib/utils";
import type { ReviewAnswers } from "@/lib/types";

const CURRENT_YEAR = 2026;

const CENTRAL_QUESTION =
  "Given the person I am right now, what can I do in the next 12 months that would be substantially harder, less meaningful, or impossible ten years from now?";

const PRINCIPLE =
  "Do not blow up a life you love looking for the feeling you had at 20. Keep the life you love, but regularly put yourself in situations where you do not quite know what is going to happen.";

function experienceYear(birthYear: number, e: { targetAge?: number; completedAt?: string; ageAtCompletion?: number }) {
  if (e.completedAt) {
    const y = parseInt(e.completedAt.slice(0, 4), 10);
    if (!Number.isNaN(y)) return y;
  }
  if (e.ageAtCompletion) return birthYear + e.ageAtCompletion;
  if (e.targetAge) return birthYear + e.targetAge;
  return null;
}

export function AnnualReview() {
  const data = useLifeStore((s) => s.data);
  const saveReview = useLifeStore((s) => s.saveReview);
  const updateProfile = useLifeStore((s) => s.updateProfile);
  const ranked = usePriorities();
  const { profile, reviews, experiences } = data;

  const years = useMemo(() => {
    const from = profile.birthYear + 18;
    const to = CURRENT_YEAR + 1;
    const out: number[] = [];
    for (let y = to; y >= from; y--) out.push(y);
    return out;
  }, [profile.birthYear]);

  const [year, setYear] = useState(CURRENT_YEAR);
  const stored = reviews.find((r) => r.year === year);
  const [answers, setAnswers] = useState<ReviewAnswers>(stored?.answers ?? {});
  const [saved, setSaved] = useState<"idle" | "pending" | "saved">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadYear = useCallback(
    (y: number) => {
      if (timer.current) clearTimeout(timer.current);
      setYear(y);
      setAnswers(reviews.find((r) => r.year === y)?.answers ?? {});
      setSaved("idle");
    },
    [reviews],
  );

  const setAnswer = (id: string, v: string) => {
    const next = { ...answers, [id]: v };
    setAnswers(next);
    setSaved("pending");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      saveReview({ year, answers: next, updatedAt: new Date().toISOString() });
      setSaved("saved");
    }, 400);
  };

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // This year at a glance
  const glance = useMemo(() => {
    const inYear = experiences.filter((e) => experienceYear(profile.birthYear, e) === year);
    const nowIds = new Set(ranked.filter((r) => r.p.classification === "now").map((r) => r.exp.id));
    return {
      count: inYear.length,
      days: inYear.reduce((s, e) => s + (e.durationDays ?? 0), 0),
      cost: inYear.reduce((s, e) => s + e.estimatedCost, 0),
      now: inYear.filter((e) => nowIds.has(e.id)).length,
      names: inYear.map((e) => e.name),
    };
  }, [experiences, profile.birthYear, year, ranked]);

  const answered = REVIEW_QUESTIONS.filter((q) => (answers[q.id] ?? "").trim().length > 0).length;

  return (
    <div>
      <PageHeader title="Review" subtitle="An annual life inventory. Short honest answers beat long polished ones.">
        <div className="flex items-center gap-3">
          <Select value={year} onChange={(e) => loadYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>
                {y} · age {y - profile.birthYear}
              </option>
            ))}
          </Select>
          <span className={cn("text-xs tnum transition-opacity", saved === "saved" ? "text-accent" : "text-fg-faint", saved === "idle" && "opacity-0")}>
            {saved === "pending" ? "Saving…" : "Saved"}
          </span>
        </div>
      </PageHeader>

      <Card className="mb-6">
        <Eyebrow>The central question</Eyebrow>
        <p className="mt-2 max-w-3xl font-serif text-xl leading-snug text-fg">{CENTRAL_QUESTION}</p>
        <Textarea
          className="mt-4 min-h-[96px]"
          placeholder="Answer in a few sentences. This is the one answer the rest of the app is built around."
          value={profile.centralQuestionAnswer}
          onChange={(e) => updateProfile({ centralQuestionAnswer: e.target.value })}
        />
        <p className="mt-4 max-w-3xl font-serif text-[15px] italic leading-relaxed text-fg-muted">{PRINCIPLE}</p>
      </Card>

      <div className="grid gap-6 md:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <Card>
            <CardTitle hint={`${answered} of ${REVIEW_QUESTIONS.length} answered`}>{year} inventory</CardTitle>
            <div className="space-y-6">
              {REVIEW_QUESTIONS.map((q, i) => (
                <div key={q.id}>
                  <div className="mb-2 flex items-baseline gap-3">
                    <span className="text-[11px] tnum text-fg-faint">{String(i + 1).padStart(2, "0")}</span>
                    <label htmlFor={`q-${q.id}`} className="font-serif text-[17px] leading-snug text-fg">
                      {q.q}
                    </label>
                  </div>
                  <Textarea id={`q-${q.id}`} rows={3} value={answers[q.id] ?? ""} onChange={(e) => setAnswer(q.id, e.target.value)} />
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardTitle>{year} at a glance</CardTitle>
            <div className="grid grid-cols-2 gap-4">
              <Stat label="Experiences" value={glance.count} />
              <Stat label="Days" value={glance.days} />
              <Stat label="Cost" value={formatCompact(glance.cost)} tone="slate" />
              <Stat label="Classified now" value={glance.now} tone="ochre" />
            </div>
            {glance.names.length > 0 && (
              <ul className="mt-4 space-y-1 text-[13px] text-fg-muted">
                {glance.names.map((n) => (
                  <li key={n} className="truncate">{n}</li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[11px] text-fg-faint">Year = birth year + target age, or the completion date.</p>
          </Card>

          <Card>
            <CardTitle>Past reviews</CardTitle>
            {reviews.length === 0 ? (
              <p className="text-[13px] text-fg-faint">Nothing saved yet.</p>
            ) : (
              <ul className="space-y-1">
                {reviews.map((r) => {
                  const n = Object.values(r.answers).filter((a) => a.trim()).length;
                  return (
                    <li key={r.year}>
                      <button
                        onClick={() => loadYear(r.year)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-muted",
                          r.year === year && "bg-muted",
                        )}
                      >
                        <span className="tnum text-fg">{r.year}</span>
                        <Badge tone={n === REVIEW_QUESTIONS.length ? "accent" : "neutral"}>{n}/{REVIEW_QUESTIONS.length}</Badge>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
