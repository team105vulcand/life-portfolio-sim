"use client";
import { create } from "zustand";
import type {
  AllocationCategory,
  Experience,
  FactorCurve,
  Finances,
  LifeData,
  Philosophy,
  Profile,
  RegretComparison,
  Scenario,
  ValueWeights,
  YearlyReview,
} from "@/lib/types";
import { EXIT_SCENARIO, SEED_DATA } from "@/lib/data/seed";
import { localStorageAdapter, type PersistenceAdapter } from "./persistence";

const adapter: PersistenceAdapter = localStorageAdapter;

type Store = {
  data: LifeData;
  hydrated: boolean;
  hydrate: () => void;
  set: (patch: Partial<LifeData>) => void;
  updateProfile: (p: Partial<Profile>) => void;
  updateFinances: (f: Partial<Finances>) => void;
  updatePhilosophy: (p: Partial<Philosophy>) => void;
  updateWeights: (w: Partial<ValueWeights>) => void;
  upsertExperience: (e: Experience) => void;
  deleteExperience: (id: string) => void;
  updateAllocation: (category: AllocationCategory["category"], patch: Partial<AllocationCategory>) => void;
  updateFactorCurve: (key: FactorCurve["key"], points: FactorCurve["points"]) => void;
  upsertScenario: (s: Scenario) => void;
  deleteScenario: (id: string) => void;
  saveReview: (r: YearlyReview) => void;
  updateRegret: (id: string, lean: number) => void;
  addRegret: (r: RegretComparison) => void;
  setMatrixOverride: (id: string, pos: { x: number; y: number } | null) => void;
  importData: (d: LifeData) => void;
  resetToSeed: () => void;
};

function persist(data: LifeData) {
  adapter.save(data);
  return data;
}

export const useLifeStore = create<Store>((set, get) => {
  const mutate = (fn: (d: LifeData) => LifeData) => set({ data: persist(fn(get().data)) });
  return {
    data: SEED_DATA,
    hydrated: false,
    hydrate: () => {
      if (get().hydrated) return;
      const loaded = adapter.load();
      if (loaded) {
        // Light migration for data saved before fields were added.
        loaded.finances = { ...SEED_DATA.finances, ...loaded.finances };
        if (!loaded.finances.annualIncome) loaded.finances.annualIncome = SEED_DATA.finances.annualIncome;
        if ((loaded.version ?? 1) < 2) {
          // v2: the long-haul trip was re-seeded as a trip with a parent.
          const reseeded = SEED_DATA.experiences.find((e) => e.id === "long-haul-parent")!;
          loaded.experiences = loaded.experiences.map((e) => (e.id === "long-haul-parent" ? reseeded : e));
          loaded.finances.annualSavings = SEED_DATA.finances.annualSavings;
          loaded.version = 2;
        }
        if ((loaded.version ?? 1) < 3) {
          // v3: seeded exit + gap year scenario.
          if (!loaded.scenarios.some((s) => s.id === EXIT_SCENARIO.id)) loaded.scenarios.push(EXIT_SCENARIO);
          loaded.version = 3;
        }
      }
      set({ data: loaded ?? SEED_DATA, hydrated: true });
    },
    set: (patch) => mutate((d) => ({ ...d, ...patch })),
    updateProfile: (p) => mutate((d) => ({ ...d, profile: { ...d.profile, ...p } })),
    updateFinances: (f) => mutate((d) => ({ ...d, finances: { ...d.finances, ...f } })),
    updatePhilosophy: (p) => mutate((d) => ({ ...d, philosophy: { ...d.philosophy, ...p } })),
    updateWeights: (w) => mutate((d) => ({ ...d, weights: { ...d.weights, ...w } })),
    upsertExperience: (e) =>
      mutate((d) => {
        const i = d.experiences.findIndex((x) => x.id === e.id);
        const experiences = [...d.experiences];
        if (i >= 0) experiences[i] = e;
        else experiences.push(e);
        return { ...d, experiences };
      }),
    deleteExperience: (id) => mutate((d) => ({ ...d, experiences: d.experiences.filter((x) => x.id !== id) })),
    updateAllocation: (category, patch) =>
      mutate((d) => ({
        ...d,
        allocations: d.allocations.map((a) => (a.category === category ? { ...a, ...patch } : a)),
      })),
    updateFactorCurve: (key, points) =>
      mutate((d) => ({ ...d, factorCurves: d.factorCurves.map((c) => (c.key === key ? { ...c, points } : c)) })),
    upsertScenario: (s) =>
      mutate((d) => {
        const i = d.scenarios.findIndex((x) => x.id === s.id);
        const scenarios = [...d.scenarios];
        if (i >= 0) scenarios[i] = s;
        else scenarios.push(s);
        return { ...d, scenarios };
      }),
    deleteScenario: (id) => mutate((d) => ({ ...d, scenarios: d.scenarios.filter((x) => x.id !== id) })),
    saveReview: (r) =>
      mutate((d) => {
        const others = d.reviews.filter((x) => x.year !== r.year);
        return { ...d, reviews: [...others, r].sort((a, b) => b.year - a.year) };
      }),
    updateRegret: (id, lean) => mutate((d) => ({ ...d, regrets: d.regrets.map((r) => (r.id === id ? { ...r, lean } : r)) })),
    addRegret: (r) => mutate((d) => ({ ...d, regrets: [...d.regrets, r] })),
    setMatrixOverride: (id, pos) =>
      mutate((d) => {
        const matrixOverrides = { ...d.matrixOverrides };
        if (pos) matrixOverrides[id] = pos;
        else delete matrixOverrides[id];
        return { ...d, matrixOverrides };
      }),
    importData: (d) => set({ data: persist(d) }),
    resetToSeed: () => {
      adapter.clear();
      set({ data: SEED_DATA });
    },
  };
});

/** Convenience: the computation context most views need. */
export function useModelContext() {
  const d = useLifeStore((s) => s.data);
  return {
    profile: d.profile,
    philosophy: d.philosophy,
    weights: d.weights,
    finances: d.finances,
    factorCurves: d.factorCurves,
  };
}
