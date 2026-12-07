"use client";
import { PageHeader } from "@/components/ui/primitives";
import { AgeTimeline } from "@/components/lifemap/AgeTimeline";
import { OpportunityOverlay } from "@/components/lifemap/OpportunityOverlay";
import { FactorCurvesGrid } from "@/components/lifemap/FactorCurvesGrid";
import { InfiniteGame } from "@/components/lifemap/InfiniteGame";
import { ExpirationTable } from "@/components/lifemap/ExpirationTable";

export default function LifeMapPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Life Map" subtitle="Life stages, experience windows and the opportunity curves underneath them. Some opportunities compound. Others expire." />
      <AgeTimeline />
      <OpportunityOverlay />
      <FactorCurvesGrid />
      <InfiniteGame />
      <ExpirationTable />
    </div>
  );
}
