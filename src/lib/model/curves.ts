import type { CurvePoint, CurvePreset, OpportunityCurve } from "@/lib/types";

export const AGE_MIN = 18;
export const AGE_MAX = 80;

export const CURVE_PRESETS: Record<
  Exclude<CurvePreset, "custom">,
  { label: string; description: string; points: CurvePoint[] }
> = {
  timeless: {
    label: "Almost timeless",
    description: "Stays available for most of life.",
    points: [
      { age: 18, opportunity: 0.9 },
      { age: 40, opportunity: 0.95 },
      { age: 65, opportunity: 0.9 },
      { age: 80, opportunity: 0.7 },
    ],
  },
  gradual: {
    label: "Gradually declining",
    description: "Slow erosion over decades.",
    points: [
      { age: 18, opportunity: 0.95 },
      { age: 35, opportunity: 0.85 },
      { age: 50, opportunity: 0.65 },
      { age: 65, opportunity: 0.4 },
      { age: 80, opportunity: 0.15 },
    ],
  },
  youth: {
    label: "Strongly youth-weighted",
    description: "Easiest and most vivid when young.",
    points: [
      { age: 18, opportunity: 1 },
      { age: 25, opportunity: 0.95 },
      { age: 30, opportunity: 0.7 },
      { age: 38, opportunity: 0.35 },
      { age: 50, opportunity: 0.15 },
      { age: 80, opportunity: 0.05 },
    ],
  },
  narrow: {
    label: "Narrow window",
    description: "A specific event or short window.",
    points: [
      { age: 18, opportunity: 0.05 },
      { age: 27, opportunity: 0.2 },
      { age: 29, opportunity: 1 },
      { age: 31, opportunity: 0.2 },
      { age: 80, opportunity: 0.05 },
    ],
  },
  parent: {
    label: "Parent / family dependent",
    description: "Depends on parents' health and everyone's flexibility.",
    points: [
      { age: 18, opportunity: 0.75 },
      { age: 28, opportunity: 0.95 },
      { age: 33, opportunity: 0.85 },
      { age: 38, opportunity: 0.55 },
      { age: 43, opportunity: 0.36 },
      { age: 50, opportunity: 0.2 },
      { age: 58, opportunity: 0.05 },
      { age: 80, opportunity: 0 },
    ],
  },
  physical: {
    label: "Physical-performance dependent",
    description: "Competitive physical capability.",
    points: [
      { age: 18, opportunity: 1 },
      { age: 28, opportunity: 0.95 },
      { age: 32, opportunity: 0.7 },
      { age: 36, opportunity: 0.35 },
      { age: 42, opportunity: 0.1 },
      { age: 80, opportunity: 0 },
    ],
  },
  friends: {
    label: "Friend-coordination dependent",
    description: "Marriages, children and dispersion make synchronising harder.",
    points: [
      { age: 18, opportunity: 0.9 },
      { age: 28, opportunity: 0.92 },
      { age: 32, opportunity: 0.7 },
      { age: 36, opportunity: 0.45 },
      { age: 45, opportunity: 0.3 },
      { age: 60, opportunity: 0.4 },
      { age: 80, opportunity: 0.2 },
    ],
  },
  wealth: {
    label: "Wealth-dependent, increasing",
    description: "Gets easier as resources grow.",
    points: [
      { age: 18, opportunity: 0.2 },
      { age: 28, opportunity: 0.45 },
      { age: 40, opportunity: 0.75 },
      { age: 55, opportunity: 0.95 },
      { age: 70, opportunity: 0.85 },
      { age: 80, opportunity: 0.6 },
    ],
  },
  later: {
    label: "Later-life opportunity",
    description: "Its natural life stage comes later.",
    points: [
      { age: 18, opportunity: 0.05 },
      { age: 30, opportunity: 0.3 },
      { age: 36, opportunity: 0.9 },
      { age: 50, opportunity: 0.8 },
      { age: 65, opportunity: 0.5 },
      { age: 80, opportunity: 0.2 },
    ],
  },
};

export function presetCurve(preset: CurvePreset): OpportunityCurve {
  if (preset === "custom") {
    return { preset, controlPoints: CURVE_PRESETS.timeless.points.map((p) => ({ ...p })) };
  }
  return { preset, controlPoints: CURVE_PRESETS[preset].points.map((p) => ({ ...p })) };
}

/** Monotone cubic (Fritsch–Carlson) interpolation — smooth, no overshoot. */
export function interpolate(points: CurvePoint[], age: number): number {
  const pts = [...points].sort((a, b) => a.age - b.age);
  if (pts.length === 0) return 0;
  if (pts.length === 1) return clamp01(pts[0].opportunity);
  if (age <= pts[0].age) return clamp01(pts[0].opportunity);
  if (age >= pts[pts.length - 1].age) return clamp01(pts[pts.length - 1].opportunity);

  const n = pts.length;
  const xs = pts.map((p) => p.age);
  const ys = pts.map((p) => p.opportunity);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const h = xs[i + 1] - xs[i];
    d.push(h === 0 ? 0 : (ys[i + 1] - ys[i]) / h);
  }
  const m: number[] = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  }
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / d[i];
      const b = m[i + 1] / d[i];
      const s = a * a + b * b;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        m[i] = t * a * d[i];
        m[i + 1] = t * b * d[i];
      }
    }
  }
  let i = 0;
  while (i < n - 2 && age > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i];
  const t = (age - xs[i]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return clamp01(h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1]);
}

export function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

export function sampleCurve(points: CurvePoint[], from = AGE_MIN, to = AGE_MAX, step = 1) {
  const out: { age: number; value: number }[] = [];
  for (let a = from; a <= to; a += step) out.push({ age: a, value: interpolate(points, a) });
  return out;
}

/** Simple smoothing: average each interior point with its neighbours. */
export function smoothPoints(points: CurvePoint[]): CurvePoint[] {
  const pts = [...points].sort((a, b) => a.age - b.age);
  return pts.map((p, i) => {
    if (i === 0 || i === pts.length - 1) return p;
    const o = (pts[i - 1].opportunity + 2 * p.opportunity + pts[i + 1].opportunity) / 4;
    return { age: p.age, opportunity: clamp01(o) };
  });
}

/** Weighted geometric mean of factor values — avoids the collapse of raw multiplication. */
export function weightedGeometricMean(values: { value: number; weight: number }[]): number {
  const totalW = values.reduce((s, v) => s + v.weight, 0);
  if (totalW === 0) return 0;
  const eps = 0.01;
  const logSum = values.reduce(
    (s, v) => s + v.weight * Math.log(Math.max(eps, clamp01(v.value))),
    0,
  );
  return clamp01(Math.exp(logSum / totalW));
}
