import type { Finances } from "@/lib/types";

/** futureValue = presentCost × (1 + realReturn)^years */
export function futureValue(presentCost: number, realReturn: number, years: number) {
  return presentCost * Math.pow(1 + realReturn, Math.max(0, years));
}

export function presentValue(futureCost: number, realReturn: number, years: number) {
  return futureCost / Math.pow(1 + realReturn, Math.max(0, years));
}

/** Projected wealth by age given savings growing with income. */
export function projectWealth(
  fin: Finances,
  currentAge: number,
  toAge: number,
  opts: { annualSavings?: number; realReturn?: number; extraSpendPerYear?: number } = {},
) {
  const r = opts.realReturn ?? fin.realReturn;
  let wealth = fin.currentWealth;
  let savings = opts.annualSavings ?? fin.annualSavings;
  const series: { age: number; wealth: number }[] = [{ age: currentAge, wealth }];
  for (let age = currentAge + 1; age <= toAge; age++) {
    wealth = wealth * (1 + r) + savings - (opts.extraSpendPerYear ?? 0);
    savings = savings * (1 + fin.incomeGrowth);
    series.push({ age, wealth: Math.max(0, wealth) });
  }
  return series;
}

/**
 * Diminishing marginal utility of wealth.
 * Piecewise: utility rises steeply to the security threshold, then through
 * comfortable/high-freedom/abundance with decreasing slope. Output 0..1.
 */
export function freedomUtility(wealth: number, t: Finances["thresholds"]) {
  const stops: [number, number][] = [
    [0, 0],
    [t.security, 0.45],
    [t.comfortable, 0.7],
    [t.highFreedom, 0.88],
    [t.abundance, 0.97],
    [t.abundance * 4, 1],
  ];
  if (wealth <= 0) return 0;
  for (let i = 1; i < stops.length; i++) {
    const [x0, y0] = stops[i - 1];
    const [x1, y1] = stops[i];
    if (wealth <= x1) {
      const f = (wealth - x0) / Math.max(1, x1 - x0);
      // ease within segment for a smoother curve
      return y0 + (y1 - y0) * (1 - Math.pow(1 - f, 1.6));
    }
  }
  return 1;
}

export function marginalUtility(wealth: number, delta: number, t: Finances["thresholds"]) {
  return freedomUtility(wealth + delta, t) - freedomUtility(wealth, t);
}

export function formatEUR(v: number, digits = 0) {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: digits,
  }).format(v);
}

export function formatCompact(v: number) {
  if (Math.abs(v) >= 1_000_000) return `€${(v / 1_000_000).toFixed(1)}m`;
  if (Math.abs(v) >= 1_000) return `€${Math.round(v / 1_000)}k`;
  return `€${Math.round(v)}`;
}
