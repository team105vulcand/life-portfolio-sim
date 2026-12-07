import type { LifeData, Scenario } from "@/lib/types";
import { projectWealth } from "./finance";
import { opportunityAt } from "./scoring";

export type FrontierPoint = {
  id: string;
  label?: string;
  named: boolean;
  savingsRate: number;
  experienceSpend: number;
  businessIntensity: number;
  /** Projected financial capital at finances.comparisonAge (EUR). */
  capital: number;
  /** Relative index — life-stage-adjusted experiential value. Not a currency. */
  experiential: number;
  pareto: boolean;
};

export const FRONTIER_ASSUMPTIONS: string[] = [
  "Income starts from your expected annual income, scaled by 0.6 + 0.6 × business intensity.",
  "Annual savings = income × savings rate − experience spend. Wealth compounds at the real return via projectWealth.",
  "Experiential value = Σ over years of (experience spend ÷ 1000) × average opportunity of future experiences at that age × (1 + 0.5 × (1 − business intensity)). A relative index.",
  "The Pareto-efficient subset is the set of strategies no other strategy beats on both axes.",
];

function evaluate(
  data: LifeData,
  params: { savingsRate: number; experienceSpend: number; businessIntensity: number },
) {
  const { finances, profile, experiences, factorCurves } = data;
  const years = Math.max(1, finances.comparisonAge - profile.currentAge);
  const baseIncome = finances.annualIncome * (0.6 + 0.6 * params.businessIntensity);
  const annualSavings = baseIncome * params.savingsRate - params.experienceSpend;
  const path = projectWealth(finances, profile.currentAge, finances.comparisonAge, { annualSavings });
  const capital = path[path.length - 1]?.wealth ?? 0;

  const future = experiences.filter((e) => !e.completed);
  const timeFactor = 1 + 0.5 * (1 - params.businessIntensity);
  let experiential = 0;
  for (let y = 1; y <= years; y++) {
    const age = profile.currentAge + y;
    const avgOpp =
      future.length === 0
        ? 0.5
        : future.reduce((s, e) => s + opportunityAt(e, age, factorCurves), 0) / future.length;
    experiential += (params.experienceSpend / 1000) * avgOpp * timeFactor;
  }
  return { capital, experiential: Math.round(experiential * 10) / 10 };
}

function markPareto(points: FrontierPoint[]) {
  for (const p of points) {
    p.pareto = !points.some(
      (q) => q !== p && q.capital >= p.capital && q.experiential >= p.experiential && (q.capital > p.capital || q.experiential > p.experiential),
    );
  }
}

/** ~25 swept strategies plus the named scenarios, with the Pareto-efficient subset flagged. */
export function frontierPoints(data: LifeData): FrontierPoint[] {
  const steps = 5;
  const out: FrontierPoint[] = [];
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < steps; j++) {
      const t = i / (steps - 1);
      const u = j / (steps - 1);
      const savingsRate = 0.1 + 0.5 * t;
      const experienceSpend = 4000 + 36000 * u;
      // Business intensity tracks the savings sweep: higher savers assumed to work harder.
      const businessIntensity = 0.4 + 0.6 * t;
      const params = { savingsRate, experienceSpend, businessIntensity };
      out.push({ id: `s-${i}-${j}`, named: false, ...params, ...evaluate(data, params), pareto: false });
    }
  }
  for (const s of data.scenarios as Scenario[]) {
    const params = { savingsRate: s.savingsRate, experienceSpend: s.experienceSpend, businessIntensity: s.businessIntensity };
    out.push({ id: s.id, label: s.name, named: true, ...params, ...evaluate(data, params), pareto: false });
  }
  markPareto(out);
  return out;
}

export function paretoLine(points: FrontierPoint[]) {
  return points.filter((p) => p.pareto).sort((a, b) => a.capital - b.capital);
}
