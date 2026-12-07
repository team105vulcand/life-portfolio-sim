"use client";
import { useMemo } from "react";
import { useLifeStore } from "./useLifeStore";
import { computePriority, type Priority } from "@/lib/model/scoring";
import type { Experience } from "@/lib/types";

export type Ranked = { exp: Experience; p: Priority };

/** All future (not completed) experiences with computed priorities, sorted by time-adjusted priority. */
export function usePriorities(): Ranked[] {
  const data = useLifeStore((s) => s.data);
  return useMemo(() => {
    const ctx = {
      profile: data.profile,
      philosophy: data.philosophy,
      weights: data.weights,
      finances: data.finances,
      factorCurves: data.factorCurves,
    };
    return data.experiences
      .filter((e) => !e.completed)
      .map((exp) => ({ exp, p: computePriority(exp, ctx) }))
      .sort((a, b) => b.p.timeAdjusted - a.p.timeAdjusted);
  }, [data]);
}

export function useExperience(id: string | undefined) {
  return useLifeStore((s) => s.data.experiences.find((e) => e.id === id));
}
