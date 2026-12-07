"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader, Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/primitives";
import { DelaySimulator } from "@/components/simulator/DelaySimulator";
import { ScenarioSimulator } from "@/components/simulator/ScenarioSimulator";
import { RegretSimulator } from "@/components/simulator/RegretSimulator";

function SimulatorInner() {
  const params = useSearchParams();
  const id = params.get("id") ?? undefined;
  return (
    <div>
      <PageHeader
        title="Simulator"
        subtitle="What waiting costs, what each shape of the next decade looks like, and what you would mind having skipped."
      />
      <Tabs defaultValue="delay">
        <TabsList className="mb-6">
          <TabsTrigger value="delay">Delay simulator</TabsTrigger>
          <TabsTrigger value="scenarios">Scenarios</TabsTrigger>
          <TabsTrigger value="regret">Regret</TabsTrigger>
        </TabsList>
        <TabsContent value="delay">
          <DelaySimulator key={id ?? "default"} initialId={id} />
        </TabsContent>
        <TabsContent value="scenarios">
          <ScenarioSimulator />
        </TabsContent>
        <TabsContent value="regret">
          <RegretSimulator />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function SimulatorPage() {
  return (
    <Suspense fallback={null}>
      <SimulatorInner />
    </Suspense>
  );
}
