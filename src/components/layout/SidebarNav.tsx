"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  BrainCircuit,
  CalendarDays,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/Badge";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/planner", label: "Study Planner", icon: CalendarDays },
  { href: "/notes", label: "AI Notes", icon: BookOpen },
  { href: "/pdf-qa", label: "PDF Q&A", icon: FileText, premium: true },
  { href: "/quizzes", label: "AI Quizzes", icon: BrainCircuit },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function SidebarNav({
  userEmail,
  userName,
  planTier,
}: {
  userEmail: string;
  userName: string | null;
  planTier: "free" | "premium";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link
          href="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-2 py-2"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/20 text-violet-300 ring-1 ring-accent/40">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-ink">
              StudyPilot <span className="text-accent">AI</span>
            </span>
            <span className="block text-[11px] text-ink-subtle">Learning Companion</span>
          </div>
        </Link>

        <nav className="mt-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-accent/15 text-ink ring-1 ring-accent/40"
                    : "text-ink-muted hover:bg-white/5 hover:text-ink"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? "text-accent" : "text-ink-muted"}`} />
                  {item.label}
                </span>
                {item.premium && planTier !== "premium" ? (
                  <Badge tone="accent">Pro</Badge>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-white/[0.08] pt-4">
        {planTier === "free" ? (
          <Link
            href="/settings?tab=billing"
            onClick={() => setMobileOpen(false)}
            className="block rounded-xl border border-accent/30 bg-accent/10 p-3 transition hover:bg-accent/15"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              Upgrade to Premium
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              Unlock PDF Q&amp;A, higher limits &amp; advanced analytics.
            </p>
          </Link>
        ) : null}

        <div className="flex items-center justify-between gap-2 rounded-xl bg-primary/60 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">
              {userName || "Student"}
            </p>
            <p className="truncate text-[11px] text-ink-muted">{userEmail}</p>
          </div>
          <Badge tone={planTier === "premium" ? "accent" : "neutral"}>
            {planTier === "premium" ? "Premium" : "Free"}
          </Badge>
        </div>

        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink-muted transition hover:bg-white/5 hover:text-red-300"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/[0.08] bg-secondary/70 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile / Tablet Top Header */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.08] bg-secondary/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20 text-violet-300">
            <GraduationCap className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold text-ink">
            StudyPilot <span className="text-accent">AI</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="rounded-lg border border-white/10 p-2 text-ink-muted hover:text-ink"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 border-r border-white/[0.08] bg-secondary">
            {navContent}
          </div>
        </div>
      ) : null}
    </>
  );
}
