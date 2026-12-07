"use client";
import { Suspense } from "react";
import { ExperienceList } from "@/components/experiences/ExperienceList";

export default function ExperiencesPage() {
  return (
    <Suspense fallback={<div className="h-40" />}>
      <ExperienceList />
    </Suspense>
  );
}
