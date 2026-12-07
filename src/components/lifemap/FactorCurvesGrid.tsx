"use client";
import { CurveEditor } from "@/components/charts/CurveEditor";
import { Card, CardTitle } from "@/components/ui/primitives";
import { useLifeStore } from "@/lib/store/useLifeStore";

export function FactorCurvesGrid() {
  const factorCurves = useLifeStore((s) => s.data.factorCurves);
  const currentAge = useLifeStore((s) => s.data.profile.currentAge);
  const updateFactorCurve = useLifeStore((s) => s.updateFactorCurve);

  return (
    <section>
      <div className="mb-4">
        <h2 className="text-2xl text-fg">Underlying factor curves</h2>
        <p className="mt-1 text-sm text-fg-muted">These feed composite experience curves via a weighted geometric mean.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {factorCurves.map((fc) => (
          <Card key={fc.key}>
            <CardTitle>{fc.label}</CardTitle>
            <CurveEditor points={fc.points} onChange={(pts) => updateFactorCurve(fc.key, pts)} currentAge={currentAge} showToolbar height={190} />
          </Card>
        ))}
      </div>
    </section>
  );
}
