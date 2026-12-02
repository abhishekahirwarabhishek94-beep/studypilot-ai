"use client";

import Link from "next/link";
import { Lock, Sparkles } from "lucide-react";
import { Card } from "./Card";

export function UpgradeGate({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="border-accent/30 bg-gradient-to-br from-secondary via-secondary to-accent/10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/40 bg-accent/15 text-violet-300">
        <Lock className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-xl font-semibold text-ink">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/settings?tab=billing"
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-ink shadow-glow transition hover:bg-accent-hover"
        >
          <Sparkles className="h-4 w-4" />
          Upgrade to Premium
        </Link>
      </div>
    </Card>
  );
}
