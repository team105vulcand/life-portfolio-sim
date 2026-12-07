# Life Portfolio — temporal value simulator

A local-first decision-support tool for allocating the next several years of a life.
It makes hidden trade-offs visible: which opportunities expire, which compound, and what "later" actually costs.

Not a productivity app, habit tracker or retirement calculator. Every number is a subjective control for thinking.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. Data lives in `localStorage` (export/import JSON from Settings).

## Phone / offline

`npm run build` produces a fully static site in `out/`. Host that folder anywhere (Vercel, Netlify, Cloudflare Pages — free tiers are fine; any
static host works) and open it on your phone. It ships a manifest and service worker, so after the first load it works offline and can be
added to the home screen as an app. Data stays in that device's browser storage; export/import JSON in Settings to move it between devices.

## Example data

The app ships with a seeded profile so the charts have something to draw on first
run — a fictional 30-year-old, invented finances, and a set of example experiences.
None of it is real. Replace it in Settings; your own numbers stay in that browser's
`localStorage` and are never sent anywhere.

## Architecture

```
src/lib/types.ts              Domain types (Experience, LifeData, curves, scenarios…)
src/lib/model/curves.ts       Curve presets, monotone-cubic interpolation, weighted geometric mean
src/lib/model/finance.ts      Compounding, wealth projection, freedom-utility curve
src/lib/model/scoring.ts      Aliveness, dividend, opportunity, expiration, intrinsic value,
                              time-adjusted priority, classification, delay simulation, explainability
src/lib/model/scenarios.ts    Scenario projections (ranges, not predictions)
src/lib/model/frontier.ts     Life Frontier sweep + Pareto subset
src/lib/data/seed.ts          Seeded profile, experiences, factor curves, allocations, scenarios
src/lib/store/                zustand store + persistence adapter (swap localStorage for Supabase later)
src/components/charts/CurveEditor.tsx   Reusable age-curve editor (drag / add / presets / smooth)
src/components/<area>/        One folder per view
src/app/<route>/page.tsx      Thin pages: Today · Life Map · Experiences · Simulator · Portfolio ·
                              Frontier · Memories · Review · Settings
```

## Model defaults (all editable in Settings or `seed.ts`)

- `futureValue = cost × (1 + realReturn)^years`, real return 5%
- `expirationPressure = max(0, opp(now) − opp(now + horizon))`, `relativeLoss = 1 − opp(future)/opp(now)`, horizons 10y and 5y
- `intrinsicValue = weightedAverage(meaning, aliveness, dividend, relationship, growth, health, identity)`
- `timeAdjustedPriority = intrinsicValue × (1 + expirationWeight × relativeLoss)`
- Composite opportunity = weighted geometric mean of base curve and factor curves
- Classification: intrinsic < 5 → Low; opportunity rising > 15% over horizon → Later; relativeLoss ≥ 0.3 or pressure ≥ 0.25 → Now; otherwise Either
