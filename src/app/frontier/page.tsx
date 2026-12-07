"use client";
import { PageHeader } from "@/components/ui/primitives";
import { FrontierScatter } from "@/components/frontier/FrontierScatter";
import { FreedomCapital } from "@/components/frontier/FreedomCapital";
import { MarginalUtilityTable } from "@/components/frontier/MarginalUtilityTable";
import { WealthPath } from "@/components/frontier/WealthPath";

export default function FrontierPage() {
  return (
    <div>
      <PageHeader
        title="Frontier"
        subtitle="Where financial compounding and experiential value trade off. A modelled map of reasonable allocations, not a single answer."
      />
      <div className="space-y-6">
        <FrontierScatter />
        <FreedomCapital />
        <MarginalUtilityTable />
        <WealthPath />
      </div>
    </div>
  );
}
