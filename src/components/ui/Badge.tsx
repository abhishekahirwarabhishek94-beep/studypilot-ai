import React from "react";

type BadgeTone = "accent" | "success" | "warning" | "danger" | "neutral";

const toneMap: Record<BadgeTone, string> = {
  accent: "bg-accent/15 text-violet-300 border-accent/30",
  success: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  warning: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  danger: "bg-red-500/15 text-red-300 border-red-500/30",
  neutral: "bg-white/5 text-ink-muted border-white/10",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneMap[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
