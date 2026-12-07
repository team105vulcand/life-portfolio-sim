import type { AllocationCategory, Category, Experience, FactorCurve } from "@/lib/types";
import { expiration } from "@/lib/model/scoring";

export type Dimension = "hours" | "days" | "money" | "attention";

export const DIMENSIONS: { key: Dimension; label: string; unit: string }[] = [
  { key: "hours", label: "Hours", unit: "h/week" },
  { key: "days", label: "Days per year", unit: "days/yr" },
  { key: "money", label: "Money per year", unit: "€/yr" },
  { key: "attention", label: "Attention", unit: "/10" },
];

export function dimensionValue(a: AllocationCategory, d: Dimension) {
  switch (d) {
    case "hours":
      return a.hoursPerWeek;
    case "days":
      return a.daysPerYear;
    case "money":
      return a.moneyPerYear;
    case "attention":
      return a.attention;
  }
}

export function shares(allocations: AllocationCategory[], d: Dimension) {
  const total = allocations.reduce((s, a) => s + dimensionValue(a, d), 0) || 1;
  return Object.fromEntries(allocations.map((a) => [a.category, dimensionValue(a, d) / total])) as Record<Category, number>;
}

export function importanceShares(allocations: AllocationCategory[]) {
  const total = allocations.reduce((s, a) => s + a.importance, 0) || 1;
  return Object.fromEntries(allocations.map((a) => [a.category, a.importance / total])) as Record<Category, number>;
}

export function touchesCategory(e: Experience, c: Category) {
  return e.category === c || (e.secondaryCategories ?? []).includes(c);
}

/** Max relative loss among future experiences in a category (primary or secondary). */
export function categoryPressure(experiences: Experience[], c: Category, currentAge: number, horizon: number, factorCurves: FactorCurve[]) {
  let max = 0;
  for (const e of experiences) {
    if (e.completed || !touchesCategory(e, c)) continue;
    max = Math.max(max, expiration(e, currentAge, horizon, factorCurves).relativeLoss);
  }
  return max;
}

export const CATEGORY_COLOURS = ["var(--accent)", "var(--ochre)", "var(--slate)", "var(--moss)", "var(--rose)", "var(--fg-faint)"];
