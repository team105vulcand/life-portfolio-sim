import type {
  AlivenessInputs,
  DividendInputs,
  Experience,
  FactorCurve,
  Finances,
  Philosophy,
  Profile,
  ValueWeights,
} from "@/lib/types";
import { clamp01, interpolate, weightedGeometricMean } from "./curves";
import { futureValue } from "./finance";

/* ---------- Aliveness ---------- */

export const ALIVENESS_KEYS: (keyof AlivenessInputs)[] = [
  "novelty",
  "uncertainty",
  "agency",
  "physicalEngagement",
  "socialConnection",
  "skillChallenge",
  "environmentalChange",
  "presence",
  "emotionalSignificance",
  "storyValue",
  "identityExpansion",
];

export const ALIVENESS_LABELS: Record<keyof AlivenessInputs, string> = {
  novelty: "Novelty",
  uncertainty: "Uncertainty",
  agency: "Agency",
  physicalEngagement: "Physical engagement",
  socialConnection: "Social connection",
  skillChallenge: "Skill challenge",
  environmentalChange: "Environmental change",
  presence: "Presence / absorption",
  emotionalSignificance: "Emotional significance",
  storyValue: "Story value",
  identityExpansion: "Identity expansion",
};

export type AlivenessWeights = Record<keyof AlivenessInputs, number>;
export const DEFAULT_ALIVENESS_WEIGHTS: AlivenessWeights = {
  novelty: 1.2,
  uncertainty: 1,
  agency: 1,
  physicalEngagement: 1,
  socialConnection: 1,
  skillChallenge: 1,
  environmentalChange: 1,
  presence: 1.2,
  emotionalSignificance: 1,
  storyValue: 0.8,
  identityExpansion: 1,
};

/** 0..10 weighted average of aliveness ingredients. */
export function alivenessScore(a: AlivenessInputs, w: AlivenessWeights = DEFAULT_ALIVENESS_WEIGHTS) {
  let s = 0;
  let tw = 0;
  for (const k of ALIVENESS_KEYS) {
    s += a[k] * w[k];
    tw += w[k];
  }
  return tw ? s / tw : 0;
}

/* ---------- Experience dividend ---------- */

export const DIVIDEND_KEYS: (keyof DividendInputs)[] = [
  "intensity",
  "memoryDurability",
  "socialSharing",
  "identityImpact",
  "repeatRecall",
  "relationshipStrengthening",
  "storyValue",
  "skillPersistence",
];
export const DIVIDEND_LABELS: Record<keyof DividendInputs, string> = {
  intensity: "Expected intensity",
  memoryDurability: "Memory durability",
  socialSharing: "Social sharing",
  identityImpact: "Identity impact",
  repeatRecall: "Repeat recall",
  relationshipStrengthening: "Relationship strengthening",
  storyValue: "Story value",
  skillPersistence: "Skill persistence",
};

/** 0..10. Durability and recall dominate the long tail; intensity dominates year one. */
export function dividendScore(d: DividendInputs) {
  const long =
    (d.memoryDurability * 1.3 +
      d.repeatRecall * 1.2 +
      d.identityImpact +
      d.relationshipStrengthening +
      d.storyValue * 0.8 +
      d.socialSharing * 0.7 +
      d.skillPersistence * 0.8) /
    6.8;
  return (d.intensity * 0.3 + long * 0.7);
}

/**
 * Annual stream of experienced value (arbitrary units, relative) for `years` after the event.
 * Year 0 = the event itself. Memory dividend decays with a half-life driven by durability.
 */
export function dividendStream(d: DividendInputs, years = 30) {
  const out: { year: number; immediate: number; memory: number }[] = [];
  const durability = d.memoryDurability / 10; // 0..1
  const halfLife = 2 + durability * 18; // 2–20 years
  const recallBoost = 0.3 + (d.repeatRecall + d.socialSharing + d.storyValue) / 30 * 0.7;
  const identityFloor = (d.identityImpact / 10) * 0.08; // persistent tail
  for (let y = 0; y <= years; y++) {
    const immediate = y === 0 ? d.intensity : 0;
    const memory =
      y === 0
        ? 0
        : (d.intensity * 0.35 * recallBoost) * Math.pow(0.5, y / halfLife) +
          d.intensity * identityFloor;
    out.push({ year: y, immediate, memory });
  }
  return out;
}

/* ---------- Opportunity & expiration ---------- */

export function opportunityAt(
  exp: Experience,
  age: number,
  factorCurves: FactorCurve[],
): number {
  if (exp.compositeFactors && exp.compositeFactors.length) {
    const vals = exp.compositeFactors.map((f) => {
      const c = factorCurves.find((fc) => fc.key === f.factor);
      return { value: c ? interpolate(c.points, age) : 1, weight: f.weight };
    });
    const base = interpolate(exp.opportunityCurve.controlPoints, age);
    // Combine base curve (e.g. event timing) with factors.
    return weightedGeometricMean([{ value: base, weight: 1 }, ...vals]);
  }
  return interpolate(exp.opportunityCurve.controlPoints, age);
}

export type Expiration = {
  now: number;
  future: number;
  /** max(0, now - future) */
  pressure: number;
  /** 1 - future/now */
  relativeLoss: number;
  horizon: number;
};

export function expiration(
  exp: Experience,
  currentAge: number,
  horizon: number,
  factorCurves: FactorCurve[],
): Expiration {
  const now = opportunityAt(exp, currentAge, factorCurves);
  const future = opportunityAt(exp, currentAge + horizon, factorCurves);
  return {
    now,
    future,
    pressure: clamp01(Math.max(0, now - future)),
    relativeLoss: now === 0 ? 0 : clamp01(1 - future / now),
    horizon,
  };
}

/* ---------- Intrinsic value & priority ---------- */

export const WEIGHT_LABELS: Record<keyof ValueWeights, string> = {
  meaning: "Meaning",
  aliveness: "Aliveness",
  memoryDividend: "Experience dividend",
  relationshipValue: "Relationship value",
  growthValue: "Growth value",
  healthValue: "Health value",
  identityValue: "Identity value",
};

export type ValueBreakdown = {
  meaning: number;
  aliveness: number;
  memoryDividend: number;
  relationshipValue: number;
  growthValue: number;
  healthValue: number;
  identityValue: number;
};

export function valueBreakdown(exp: Experience): ValueBreakdown {
  return {
    meaning: exp.values.meaning,
    aliveness: alivenessScore(exp.aliveness),
    memoryDividend: dividendScore(exp.dividend),
    relationshipValue: exp.values.relationshipValue,
    growthValue: exp.values.growthValue,
    healthValue: exp.values.healthValue,
    identityValue: exp.values.identityValue,
  };
}

/** Philosophy sliders nudge the component weights. Returns effective weights. */
export function effectiveWeights(w: ValueWeights, p: Philosophy): ValueWeights {
  const peak = 1 - p.peakVsBaseline; // 0..1 preference for peaks
  const novelty = 1 - p.noveltyVsStability;
  return {
    meaning: w.meaning * (0.8 + 0.4 * (1 - peak)),
    aliveness: w.aliveness * (0.6 + 0.8 * peak) * (0.7 + 0.6 * novelty),
    memoryDividend: w.memoryDividend,
    relationshipValue: w.relationshipValue * (0.8 + 0.4 * (1 - novelty)),
    growthValue: w.growthValue,
    healthValue: w.healthValue * (0.8 + 0.4 * (1 - peak)),
    identityValue: w.identityValue * (0.8 + 0.4 * novelty),
  };
}

/** 0..10 weighted average of the value components. */
export function intrinsicValue(exp: Experience, weights: ValueWeights, p: Philosophy) {
  const b = valueBreakdown(exp);
  const w = effectiveWeights(weights, p);
  let s = 0;
  let tw = 0;
  (Object.keys(b) as (keyof ValueBreakdown)[]).forEach((k) => {
    s += b[k] * w[k];
    tw += w[k];
  });
  return tw ? s / tw : 0;
}

/** Effective urgency weight from profile + philosophy (compounding ↔ expiration slider). */
export function urgencyWeight(profile: Profile, p: Philosophy) {
  return profile.expirationWeight * (0.5 + p.compoundingVsExpiration) * (0.6 + 0.8 * (1 - p.presentVsFuture));
}

export type Priority = {
  intrinsic: number; // 0..10
  expiration: Expiration;
  urgency: number; // weight applied
  timeAdjusted: number; // intrinsic × (1 + urgency × pressure)
  classification: Classification;
  financial: { cost: number; futureAtComparison: number; years: number; wealthShare: number };
};

export type Classification = "now" | "wait" | "later" | "low";

export const CLASS_LABELS: Record<Classification, { label: string; short: string }> = {
  now: { label: "Strong candidate for now", short: "Now" },
  wait: { label: "Could reasonably wait", short: "Either" },
  later: { label: "Better later", short: "Later" },
  low: { label: "Low priority", short: "Low" },
};

export function classify(
  intrinsic: number,
  e: Expiration,
  risingLater: boolean,
): Classification {
  if (intrinsic < 5) return "low";
  if (risingLater) return "later";
  if (e.relativeLoss >= 0.3 || e.pressure >= 0.25) return "now";
  return "wait";
}

export function computePriority(
  exp: Experience,
  ctx: {
    profile: Profile;
    philosophy: Philosophy;
    weights: ValueWeights;
    finances: Finances;
    factorCurves: FactorCurve[];
  },
): Priority {
  const { profile, philosophy, weights, finances, factorCurves } = ctx;
  const intrinsic = intrinsicValue(exp, weights, philosophy);
  const e = expiration(exp, profile.currentAge, profile.horizonYears, factorCurves);
  const urgency = urgencyWeight(profile, philosophy);
  const timeAdjusted = intrinsic * (1 + urgency * e.relativeLoss);
  const peakLater =
    opportunityAt(exp, profile.currentAge + profile.horizonYears, factorCurves) >
    e.now * 1.15;
  const years = finances.comparisonAge - profile.currentAge;
  return {
    intrinsic,
    expiration: e,
    urgency,
    timeAdjusted,
    classification: classify(intrinsic, e, peakLater),
    financial: {
      cost: exp.estimatedCost,
      futureAtComparison: futureValue(exp.estimatedCost, finances.realReturn, years),
      years,
      wealthShare: finances.currentWealth > 0 ? exp.estimatedCost / finances.currentWealth : 1,
    },
  };
}

/* ---------- Delay simulation ---------- */

export type DelayPoint = {
  age: number;
  opportunity: number;
  cost: number;
  /** what today's cost would be worth if invested until `age` */
  investedValue: number;
  /** estimated experience intensity retained (opportunity-scaled aliveness) */
  intensity: number;
  /** projected memory dividend retained */
  dividend: number;
  /** time-adjusted experiential value retained vs doing it at currentAge */
  valueRetained: number;
  factors: { key: string; label: string; value: number }[];
};

export function costAt(exp: Experience, age: number) {
  if (exp.costCurve && exp.costCurve.length) {
    const pts = exp.costCurve.map((c) => ({ age: c.age, opportunity: c.estimatedCost }));
    // interpolate on raw cost (not clamped) — simple linear here
    const s = [...pts].sort((a, b) => a.age - b.age);
    if (age <= s[0].age) return s[0].opportunity;
    if (age >= s[s.length - 1].age) return s[s.length - 1].opportunity;
    for (let i = 0; i < s.length - 1; i++) {
      if (age >= s[i].age && age <= s[i + 1].age) {
        const f = (age - s[i].age) / (s[i + 1].age - s[i].age);
        return s[i].opportunity + f * (s[i + 1].opportunity - s[i].opportunity);
      }
    }
  }
  return exp.estimatedCost;
}

export function simulateDelay(
  exp: Experience,
  ctx: { profile: Profile; finances: Finances; factorCurves: FactorCurve[] },
  fromAge?: number,
  toAge = 70,
): DelayPoint[] {
  const { profile, finances, factorCurves } = ctx;
  const start = fromAge ?? profile.currentAge;
  const baseOpp = opportunityAt(exp, profile.currentAge, factorCurves);
  const out: DelayPoint[] = [];
  for (let age = start; age <= toAge; age++) {
    const opp = opportunityAt(exp, age, factorCurves);
    const years = age - profile.currentAge;
    const ratio = baseOpp === 0 ? 0 : opp / baseOpp;
    const factors = (exp.compositeFactors ?? []).map((f) => {
      const c = factorCurves.find((fc) => fc.key === f.factor);
      return { key: f.factor, label: c?.label ?? f.factor, value: c ? interpolate(c.points, age) : 1 };
    });
    out.push({
      age,
      opportunity: opp,
      cost: costAt(exp, age),
      investedValue: futureValue(exp.estimatedCost, finances.realReturn, years),
      intensity: clamp01(0.25 + 0.75 * ratio),
      dividend: clamp01(0.3 + 0.7 * ratio),
      valueRetained: clamp01(ratio),
      factors,
    });
  }
  return out;
}

/* ---------- Buyability (Can money buy this later?) ---------- */

export function buyability(exp: Experience): number {
  if (typeof exp.buyability === "number") return exp.buyability;
  // Heuristic: consumption-heavy, low-relationship, low-skill experiences are easy to buy later.
  const consumption = 10 - exp.values.participation;
  const rel = exp.values.relationshipValue;
  const specific = (exp.components ?? []).filter((c) => c.kind !== "replaceable").length;
  return clamp01((consumption * 0.5 + (10 - rel) * 0.3 + (10 - Math.min(10, specific * 3)) * 0.2) / 10) * 10;
}

/* ---------- Memory density ---------- */

export function memoryDensity(exps: Experience[]): number {
  // Reflective heuristic: novelty, environmental change, first-times, emotional significance, skill.
  if (!exps.length) return 1;
  let s = 1;
  for (const e of exps) {
    const a = e.aliveness;
    const v =
      (a.novelty * 1.2 + a.environmentalChange + a.emotionalSignificance + a.skillChallenge * 0.7 + a.identityExpansion) /
      4.9;
    const dur = Math.min(1, (e.durationDays ?? 3) / 30);
    s += (v / 10) * (0.6 + 0.4 * dur) * 2.5;
  }
  return s;
}

/* ---------- Aliveness signature & pattern matching ---------- */

export function alivenessSignature(completed: Experience[]) {
  const rated = completed.filter((e) => e.completed);
  if (!rated.length) return null;
  const avg: Record<string, number> = {};
  for (const k of ALIVENESS_KEYS) {
    avg[k] = rated.reduce((s, e) => s + e.aliveness[k], 0) / rated.length;
  }
  // Weight by actual aliveness rating where available.
  const weighted: Record<string, number> = {};
  const tw = rated.reduce((s, e) => s + (e.actualRating?.aliveness ?? 7), 0);
  for (const k of ALIVENESS_KEYS) {
    weighted[k] = rated.reduce((s, e) => s + e.aliveness[k] * (e.actualRating?.aliveness ?? 7), 0) / tw;
  }
  const ranked = ALIVENESS_KEYS.map((k) => ({ key: k, label: ALIVENESS_LABELS[k], value: weighted[k] })).sort(
    (a, b) => b.value - a.value,
  );
  return { ranked, n: rated.length };
}

export function similarity(a: Experience, b: Experience) {
  // cosine similarity across aliveness vectors
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const k of ALIVENESS_KEYS) {
    dot += a.aliveness[k] * b.aliveness[k];
    na += a.aliveness[k] ** 2;
    nb += b.aliveness[k] ** 2;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export function sharedIngredients(a: Experience, b: Experience, threshold = 7) {
  return ALIVENESS_KEYS.filter((k) => a.aliveness[k] >= threshold && b.aliveness[k] >= threshold).map(
    (k) => ALIVENESS_LABELS[k],
  );
}

/* ---------- Explainability ---------- */

export function describeLevel(v: number, scale = 10) {
  const f = v / scale;
  if (f >= 0.85) return "Very high";
  if (f >= 0.7) return "High";
  if (f >= 0.5) return "Moderate";
  if (f >= 0.3) return "Low";
  return "Very low";
}

export function explainPriority(exp: Experience, p: Priority, profile: Profile): string[] {
  const b = valueBreakdown(exp);
  const lines: string[] = [];
  lines.push(`${describeLevel(b.meaning)} intrinsic meaning`);
  lines.push(`${describeLevel(b.aliveness)} aliveness potential`);
  lines.push(`${describeLevel(b.relationshipValue)} relationship value`);
  lines.push(`${describeLevel(b.memoryDividend)} experience dividend`);
  if (b.growthValue >= 7) lines.push("High growth value");
  if (b.healthValue >= 7) lines.push("High health value");
  const loss = Math.round(p.expiration.relativeLoss * 100);
  if (p.classification === "later") {
    lines.push(`Opportunity rises over the next ${profile.horizonYears} years`);
  } else if (loss >= 50) {
    lines.push(`Opportunity falls ~${loss}% over the next ${profile.horizonYears} years`);
  } else if (loss >= 25) {
    lines.push(`Opportunity falls ~${loss}% over the next ${profile.horizonYears} years`);
  } else {
    lines.push(`Opportunity is roughly stable over ${profile.horizonYears} years (−${loss}%)`);
  }
  if (p.financial.wealthShare < 0.1) lines.push("Low cost relative to assumed finances");
  else if (p.financial.wealthShare < 0.3) lines.push("Moderate cost relative to assumed finances");
  else lines.push("Significant cost relative to assumed finances");
  return lines;
}
