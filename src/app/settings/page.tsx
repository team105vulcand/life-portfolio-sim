"use client";
import { Disclaimer, PageHeader } from "@/components/ui/primitives";
import { LifeStagesSettings, ProfileSettings } from "@/components/settings/ProfileSettings";
import { PhilosophySettings, WeightSettings } from "@/components/settings/PhilosophySettings";
import { FinanceSettings } from "@/components/settings/FinanceSettings";
import { DataSettings, ModelNotes } from "@/components/settings/DataSettings";

export default function SettingsPage() {
  return (
    <div>
      <PageHeader title="Settings" subtitle="The assumptions behind every ranking. Change them and the rest of the app follows." />
      <div className="space-y-6">
        <ProfileSettings />
        <PhilosophySettings />
        <WeightSettings />
        <FinanceSettings />
        <LifeStagesSettings />
        <DataSettings />
        <ModelNotes />
        <Disclaimer />
      </div>
    </div>
  );
}
