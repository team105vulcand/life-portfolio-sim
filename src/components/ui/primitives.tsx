"use client";
import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Card ---------- */
export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-2xl border border-border bg-elev p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, hint }: { className?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className={cn("mb-3 flex items-baseline justify-between gap-3", className)}>
      <h3 className="text-[15px] font-medium text-fg">{children}</h3>
      {hint && <span className="text-xs text-fg-faint">{hint}</span>}
    </div>
  );
}

/* ---------- Typography ---------- */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 fade-up">
      <div>
        <h1 className="text-3xl font-normal tracking-tight text-fg md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-fg-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("text-[11px] font-medium uppercase tracking-[0.14em] text-fg-faint", className)}>{children}</div>;
}

export function Disclaimer({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <p className={cn("text-xs leading-relaxed text-fg-faint", className)}>
      {children ?? "A modelled estimate, not a prediction. The point is to make hidden trade-offs visible."}
    </p>
  );
}

/* ---------- Badge ---------- */
type Tone = "neutral" | "accent" | "ochre" | "slate" | "rose" | "moss";
const toneCls: Record<Tone, string> = {
  neutral: "bg-muted text-fg-muted",
  accent: "bg-accent-soft text-accent",
  ochre: "bg-ochre-soft text-ochre",
  slate: "bg-slate-soft text-slate",
  rose: "bg-rose-soft text-rose",
  moss: "bg-moss-soft text-moss",
};
export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium leading-4", toneCls[tone], className)}>
      {children}
    </span>
  );
}

/* ---------- Button ---------- */
export function Button({
  variant = "default",
  size = "md",
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "primary" | "ghost" | "danger"; size?: "sm" | "md" }) {
  const v = {
    default: "border border-border bg-elev hover:bg-muted text-fg",
    primary: "bg-accent text-white hover:opacity-90",
    ghost: "hover:bg-muted text-fg-muted hover:text-fg",
    danger: "border border-rose/30 text-rose hover:bg-rose-soft",
  }[variant];
  const s = size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-4 text-sm";
  return (
    <button
      className={cn("inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50", v, s, className)}
      {...rest}
    />
  );
}

/* ---------- Inputs ---------- */
export function Input({ className, ...rest }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-lg border border-border bg-elev px-3 text-sm text-fg outline-none focus:ring-2 focus:ring-[var(--ring)] tnum",
        className,
      )}
      {...rest}
    />
  );
}
export function Textarea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-lg border border-border bg-elev px-3 py-2 text-sm leading-relaxed text-fg outline-none focus:ring-2 focus:ring-[var(--ring)]",
        className,
      )}
      {...rest}
    />
  );
}
export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn("h-9 rounded-lg border border-border bg-elev px-2 text-sm text-fg outline-none focus:ring-2 focus:ring-[var(--ring)]", className)}
      {...rest}
    >
      {children}
    </select>
  );
}
export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <label className={cn("mb-1 block text-xs font-medium text-fg-muted", className)}>{children}</label>;
}

/* ---------- Slider ---------- */
export function Slider({
  value,
  onChange,
  min = 0,
  max = 10,
  step = 1,
  className,
  tone = "accent",
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  tone?: "accent" | "ochre" | "slate";
}) {
  const color = { accent: "bg-accent", ochre: "bg-ochre", slate: "bg-slate" }[tone];
  return (
    <SliderPrimitive.Root
      className={cn("relative flex h-5 w-full touch-none select-none items-center", className)}
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={([v]) => onChange(v)}
    >
      <SliderPrimitive.Track className="relative h-1 w-full grow rounded-full bg-border-strong/70">
        <SliderPrimitive.Range className={cn("absolute h-full rounded-full", color)} />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block h-4 w-4 rounded-full border-2 border-elev bg-fg shadow transition-transform focus:outline-none focus:ring-2 focus:ring-[var(--ring)] hover:scale-110" />
    </SliderPrimitive.Root>
  );
}

export function SliderRow({
  label,
  value,
  onChange,
  min,
  max,
  step,
  format,
  hint,
  tone,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
  hint?: string;
  tone?: "accent" | "ochre" | "slate";
}) {
  return (
    <div className="py-1.5">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[13px] text-fg">{label}</span>
        <span className="text-xs tnum text-fg-muted">{format ? format(value) : value}</span>
      </div>
      <Slider value={value} onChange={onChange} min={min} max={max} step={step} tone={tone} />
      {hint && <div className="mt-1 text-[11px] text-fg-faint">{hint}</div>}
    </div>
  );
}

/** Two-ended philosophical slider */
export function PolarSlider({
  left,
  right,
  value,
  onChange,
}: {
  left: string;
  right: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="py-2">
      <div className="mb-1 flex justify-between text-xs text-fg-muted">
        <span className={cn(value < 0.45 && "text-fg font-medium")}>{left}</span>
        <span className={cn(value > 0.55 && "text-fg font-medium")}>{right}</span>
      </div>
      <Slider value={value} onChange={onChange} min={0} max={1} step={0.05} />
    </div>
  );
}

/* ---------- Tooltip ---------- */
export function Tip({ content, children }: { content: React.ReactNode; children: React.ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={150}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            sideOffset={6}
            className="z-50 max-w-xs rounded-lg border border-border bg-elev px-3 py-2 text-xs leading-relaxed text-fg shadow-lg"
          >
            {content}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

/* ---------- Tabs ---------- */
export const Tabs = TabsPrimitive.Root;
export function TabsList({ className, ...rest }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn("inline-flex gap-1 rounded-lg bg-muted p-1", className)} {...rest} />;
}
export function TabsTrigger({ className, ...rest }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "rounded-md px-3 py-1.5 text-xs font-medium text-fg-muted transition-colors data-[state=active]:bg-elev data-[state=active]:text-fg data-[state=active]:shadow-sm",
        className,
      )}
      {...rest}
    />
  );
}
export const TabsContent = TabsPrimitive.Content;

/* ---------- Switch ---------- */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-fg-muted">
      <SwitchPrimitive.Root
        checked={checked}
        onCheckedChange={onChange}
        className="relative h-5 w-9 rounded-full bg-border-strong data-[state=checked]:bg-accent"
      >
        <SwitchPrimitive.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-[18px]" />
      </SwitchPrimitive.Root>
      {label}
    </label>
  );
}

/* ---------- Dialog ---------- */
export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  wide,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[95vw] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-bg p-6 shadow-2xl",
            wide ? "max-w-4xl" : "max-w-2xl",
          )}
        >
          <div className="mb-4 flex items-center justify-between">
            <DialogPrimitive.Title className="font-serif text-xl">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close className="rounded-md p-1 text-fg-muted hover:bg-muted">
              <X size={16} />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* ---------- Stat ---------- */
export function Stat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: Tone }) {
  const color = tone ? { neutral: "text-fg", accent: "text-accent", ochre: "text-ochre", slate: "text-slate", rose: "text-rose", moss: "text-moss" }[tone] : "text-fg";
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-fg-faint">{label}</div>
      <div className={cn("mt-0.5 font-serif text-2xl tnum", color)}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-fg-muted">{sub}</div>}
    </div>
  );
}

/** Subtle level bar 0..1 */
export function Meter({ value, tone = "accent", className }: { value: number; tone?: "accent" | "ochre" | "slate" | "moss" | "rose"; className?: string }) {
  const color = { accent: "bg-accent", ochre: "bg-ochre", slate: "bg-slate", moss: "bg-moss", rose: "bg-rose" }[tone];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", color)} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}
