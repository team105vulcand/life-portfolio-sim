"use client";
import { Badge } from "@/components/ui/primitives";
import { CLASS_LABELS, type Classification } from "@/lib/model/scoring";

const TONE: Record<Classification, "ochre" | "accent" | "slate" | "neutral"> = {
  now: "ochre",
  wait: "accent",
  later: "slate",
  low: "neutral",
};

export function ClassificationBadge({ classification, className }: { classification: Classification; className?: string }) {
  return (
    <Badge tone={TONE[classification]} className={className}>
      {CLASS_LABELS[classification].short}
    </Badge>
  );
}
