"use client";
import { useState } from "react";
import { Disclaimer, PageHeader } from "@/components/ui/primitives";
import { AllocationView } from "@/components/portfolio/AllocationView";
import { Mismatches } from "@/components/portfolio/Mismatches";
import { CalendarReality } from "@/components/portfolio/CalendarReality";
import { TimeScales } from "@/components/portfolio/TimeScales";
import { OpportunityCostDashboard } from "@/components/portfolio/OpportunityCostDashboard";
import { PillarsLens } from "@/components/portfolio/PillarsLens";
import { BaselinePeaks } from "@/components/portfolio/BaselinePeaks";
import type { Dimension } from "@/components/portfolio/shared";

export default function PortfolioPage() {
  const [dimension, setDimension] = useState<Dimension>("hours");
  return (
    <div className="space-y-8">
      <PageHeader title="Portfolio" subtitle="Where time, money and attention actually go, set against what you say matters. Easy to fund later. Hard to recreate later." />
      <AllocationView dimension={dimension} onDimension={setDimension} />
      <Mismatches dimension={dimension} />
      <CalendarReality />
      <TimeScales />
      <OpportunityCostDashboard />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <PillarsLens />
        <BaselinePeaks />
      </div>
      <Disclaimer>Allocations are self-reported estimates. The model compares them to stated importance; it does not judge them.</Disclaimer>
    </div>
  );
}
