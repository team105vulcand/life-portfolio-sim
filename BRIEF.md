# Life Portfolio — builder brief (read fully before coding)

Project: <repo root> (Next.js 16 app router, React 19, TS strict, Tailwind v4, Recharts 3, zustand).
Run `npx tsc --noEmit` and `npx eslint src` to verify. Do NOT run `next build` or `next dev` (other agents share the repo). Do not edit files outside your assignment except to add exports you need; never modify src/lib/types.ts, src/lib/model/*, src/lib/data/seed.ts, src/components/ui/primitives.tsx, src/components/charts/CurveEditor.tsx, src/components/shell/AppShell.tsx, src/app/globals.css, src/app/layout.tsx. If you need a helper that belongs in the model, put it in your own file under src/lib/model/ with a new filename and note it in your final report.

## Read first
- src/lib/types.ts — domain types (Experience, LifeData, etc.)
- src/lib/model/curves.ts — presets, interpolate(points, age), sampleCurve, weightedGeometricMean, AGE_MIN/AGE_MAX
- src/lib/model/finance.ts — futureValue, projectWealth, freedomUtility, marginalUtility, formatEUR, formatCompact
- src/lib/model/scoring.ts — alivenessScore, dividendScore, dividendStream, opportunityAt, expiration, intrinsicValue, computePriority (→ Priority with classification now|wait|later|low), simulateDelay, costAt, buyability, memoryDensity, alivenessSignature, similarity, sharedIngredients, explainPriority, describeLevel, CLASS_LABELS, label maps
- src/lib/data/seed.ts — SEED_DATA, PEOPLE, REVIEW_QUESTIONS
- src/lib/store/useLifeStore.ts — `useLifeStore((s)=>s.data)` + mutators; `useModelContext()`
- src/lib/store/usePriorities.ts — `usePriorities()` → Ranked[] sorted by timeAdjusted; `useExperience(id)`
- src/components/ui/primitives.tsx — Card, CardTitle, PageHeader, Eyebrow, Disclaimer, Badge(tone), Button, Input, Textarea, Select, Label, Slider, SliderRow, PolarSlider, Tip, Tabs*, Switch, Dialog, Stat, Meter
- src/components/charts/CurveEditor.tsx — reusable age-curve editor (points, onChange, preset, onPresetChange, currentAge, markerAge, references, readOnly)
- src/lib/utils.ts — cn, pct, uid

## Design rules (non-negotiable)
- Tone: calm, premium, intellectually serious. Think wealth-management UI / data journalism. Lots of whitespace. Serif headings (h1–h3 already serif), sans body.
- Colour tokens (Tailwind classes): bg-bg, bg-elev, bg-muted, text-fg, text-fg-muted, text-fg-faint, border-border, border-border-strong; semantic: accent (teal — primary/value), ochre (warm — expiring/urgency/time), slate (cool — financial/compounding), rose (caution, use sparingly), moss (health/growth). Each has a `-soft` background variant. In Recharts use CSS vars: "var(--accent)", "var(--ochre)", "var(--slate)", "var(--moss)", "var(--rose)", "var(--fg-faint)", "var(--border)".
- Copy: short, intelligent, no motivational clichés, no emoji, no "your life score is 84/100", no red warnings, no moralising. Use words like estimate, assumed, modelled, relative, scenario. Good examples: "Easy to fund later. Hard to recreate later." "Business can absorb almost unlimited time. This experience cannot." "Some opportunities compound. Others expire."
- Every calculated ranking must be explainable in words (use explainPriority / describeLevel), and show intrinsic value and temporal urgency as separate visible concepts.
- All pages are client components ("use client"). Mark page.tsx with "use client" or render a client component.
- Desktop-first, but must work at 375px wide (use grid with md: breakpoints; charts inside ResponsiveContainer with fixed height).
- Recharts 3: import { ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, ScatterChart, Scatter, ZAxis, Cell, Legend } from "recharts". Tooltip content: use `contentStyle={{ background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}`.
- Ages: profile.currentAge (28). Horizon: profile.horizonYears (10) and secondaryHorizonYears (5) — show both where expiration is shown.
- Money: EUR via formatEUR / formatCompact.
- Keep components in src/components/<area>/ and pages thin in src/app/<route>/page.tsx.
- Put the Disclaimer component near the bottom of model-heavy sections — elegant, once per page, not nagging.

## Shared conventions
- Classification badges: now → tone "ochre" label "Now"; wait → "accent" "Either"; later → "slate" "Later"; low → "neutral" "Low". Use CLASS_LABELS.
- Experience links: /experiences?id=<id> opens that experience's detail dialog (Experiences page must support ?id= via useSearchParams wrapped in Suspense).
- Simulator deep link: /simulator?id=<id>.
