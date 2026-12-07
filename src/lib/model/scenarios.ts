import type { Experience, FactorCurve, Finances, Profile, Scenario } from "@/lib/types";
import { clamp01 } from "./curves";
import { opportunityAt } from "./scoring";

export type ScenarioRow = {
  age: number;
  year: number;
  wealthLow: number;
  wealthMid: number;
  wealthHigh: number;
  /** Relative index — cumulative experiential value captured so far. Not a currency. */
  cumulativeExperienceValue: number;
  /** 0..1 share of "now"-classified experiences' opportunity captured, given the adventure-day budget. */
  expiringCaptured: number;
  healthIndex: number; // 0..1
  relationshipIndex: number; // 0..1
  freeHours: number; // hrs / week
  businessHours: number;
};

export type ScenarioProjection = {
  scenario: Scenario;
  rows: ScenarioRow[];
  assumptions: string[];
};

export const SCENARIO_ASSUMPTIONS: string[] = [
  "Income starts from your expected annual income (Settings › Finances); it grows with real income growth scaled by 0.6 + 0.6 × business intensity.",
  "Savings each year = income × savings rate − experience spend. Negative savings draw down wealth.",
  "Wealth band uses the real return ±2 percentage points. No tax modelled — sale proceeds are entered net.",
  "An exit adds the proceeds at the exit age. Gap years have no income and spend the gap budget; each counts as ~200 adventure days. Work resumes afterwards at the re-entry fraction of prior income.",
  "Experience value is a relative index: spend and adventure days, scaled by the average modelled opportunity of your future experiences at that age.",
  "Expiring capture compares the adventure-day budget over the horizon with the total duration of experiences currently classified 'Now' (each capped at 60 days), weighted by how much opportunity remains at that age.",
  "Health index is driven by sport hours with a mild age decay. Relationship index is driven by relationship hours. Both saturate — more hours help less and less.",
  "Free hours = 168 − 56 sleep − business hours (30 + 30 × intensity) − sport − relationship hours.",
];

export function isGapYear(s: Scenario, age: number) {
  return !!s.exit && age > s.exit.age && age <= s.exit.age + s.exit.gapYears;
}

function wealthPath(
  s: Scenario,
  finances: Finances,
  baseIncome: number,
  startAge: number,
  years: number,
  realReturn: number,
) {
  const growth = finances.incomeGrowth * (0.6 + 0.6 * s.businessIntensity);
  let wealth = finances.currentWealth;
  let income = baseIncome;
  let resumed = false;
  const out: number[] = [wealth];
  for (let y = 1; y <= years; y++) {
    const age = startAge + y;
    if (s.exit && age === s.exit.age) wealth += s.exit.proceeds;
    let savings: number;
    if (isGapYear(s, age)) {
      savings = -s.exit!.gapSpend;
    } else {
      if (s.exit && age > s.exit.age && !resumed) {
        income = baseIncome * s.exit.reentryIncome;
        resumed = true;
      }
      savings = income * s.savingsRate - s.experienceSpend;
      income = income * (1 + growth);
    }
    wealth = Math.max(0, wealth * (1 + realReturn) + savings);
    out.push(wealth);
  }
  return out;
}

export function projectScenario(
  s: Scenario,
  finances: Finances,
  profile: Profile,
  experiences: Experience[],
  factorCurves: FactorCurve[],
  years = 30,
  opts: { baseIncome?: number; nowIds?: string[] } = {},
): ScenarioProjection {
  const baseIncome = opts.baseIncome ?? finances.annualIncome;
  const r = finances.realReturn;
  const low = wealthPath(s, finances, baseIncome, profile.currentAge, years, r - 0.02);
  const mid = wealthPath(s, finances, baseIncome, profile.currentAge, years, r);
  const high = wealthPath(s, finances, baseIncome, profile.currentAge, years, r + 0.02);

  const future = experiences.filter((e) => !e.completed);
  const nowExps = opts.nowIds ? future.filter((e) => opts.nowIds!.includes(e.id)) : future;
  // Days the "now" experiences need, spread over the horizon. Long commitments capped so one item cannot swamp the budget.
  const nowDuration = nowExps.reduce((sum, e) => sum + Math.min(60, e.durationDays ?? 5), 0);
  const budgetOverHorizon = s.adventureDays * Math.max(1, profile.horizonYears);

  const businessHours = 30 + 30 * s.businessIntensity;
  const freeHours = Math.max(0, 168 - 56 - businessHours - s.sportHours - s.relationshipHours);

  const rows: ScenarioRow[] = [];
  let cumulative = 0;
  for (let y = 0; y <= years; y++) {
    const age = profile.currentAge + y;
    const avgOpp =
      future.length === 0
        ? 0.5
        : future.reduce((sum, e) => sum + opportunityAt(e, age, factorCurves), 0) / future.length;

    if (y > 0) {
      const gap = isGapYear(s, age);
      const spend = gap ? s.exit!.gapSpend : s.experienceSpend;
      const days = gap ? 200 : s.adventureDays;
      const raw = (spend / 1000) * 0.5 + (days / 10) * 1.2;
      cumulative += raw * (0.35 + 0.65 * avgOpp);
    }

    // Expiring capture: how much of the now-experiences' opportunity the adventure-day budget could cover.
    // Gap years count as ~200 free days each within the horizon.
    const gapBonus =
      s.exit && s.exit.age <= profile.currentAge + profile.horizonYears
        ? 200 * Math.min(s.exit.gapYears, Math.max(0, profile.currentAge + profile.horizonYears - s.exit.age))
        : 0;
    const coverage = nowDuration === 0 ? 1 : clamp01((budgetOverHorizon + gapBonus) / nowDuration);
    const nowOpp =
      nowExps.length === 0
        ? 0
        : nowExps.reduce((sum, e) => sum + opportunityAt(e, age, factorCurves), 0) / nowExps.length;
    const expiringCaptured = clamp01(coverage * (0.3 + 0.7 * nowOpp));

    const ageDecay = 1 - Math.max(0, age - 30) * 0.006;
    const healthIndex = clamp01((1 - Math.exp(-s.sportHours / 5)) * ageDecay);
    const relationshipIndex = clamp01(1 - Math.exp(-s.relationshipHours / 10));

    rows.push({
      age,
      year: y,
      wealthLow: low[y],
      wealthMid: mid[y],
      wealthHigh: high[y],
      cumulativeExperienceValue: Math.round(cumulative * 10) / 10,
      expiringCaptured,
      healthIndex,
      relationshipIndex,
      freeHours,
      businessHours,
    });
  }
  return { scenario: s, rows, assumptions: SCENARIO_ASSUMPTIONS };
}

export const SCENARIO_COLOURS = ["var(--accent)", "var(--ochre)", "var(--slate)", "var(--moss)", "var(--rose)"];
export function scenarioColour(i: number) {
  return SCENARIO_COLOURS[i % SCENARIO_COLOURS.length];
}
