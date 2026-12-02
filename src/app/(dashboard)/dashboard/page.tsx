"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Flame,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { PlanTier, StudyTask } from "@/types/database";

interface DashboardPayload {
  profile: {
    full_name: string | null;
    daily_study_goal_minutes: number;
    learner_type: string;
  } | null;
  planTier: PlanTier;
  stats: {
    totalTasksCompleted: number;
    pendingTasksCount: number;
    studyMinutesWeek: number;
    avgQuizScore: number;
    notesCount: number;
  };
  upcomingTasks: StudyTask[];
  recentActivities: Array<{
    id: string;
    type: "note" | "quiz" | "document";
    title: string;
    subtitle: string;
    timestamp: string;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    setLoading(true);
    const res = await fetch("/api/dashboard");
    if (res.ok) {
      const json = (await res.json()) as DashboardPayload;
      setData(json);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  async function toggleTask(task: StudyTask) {
    const nextStatus = task.status === "completed" ? "pending" : "completed";
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await loadDashboard();
    }
  }

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-24 animate-pulse rounded-2xl bg-secondary" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-secondary" />
          ))}
        </div>
      </div>
    );
  }

  const firstName = data.profile?.full_name?.split(" ")[0] || "Learner";

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="border-accent/30 bg-gradient-to-r from-secondary via-secondary to-accent/10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone={data.planTier === "premium" ? "accent" : "neutral"}>
                {data.planTier === "premium" ? "Premium Plan" : "Free Plan"}
              </Badge>
              <span className="text-xs text-ink-muted">
                Daily goal: {data.profile?.daily_study_goal_minutes ?? 120} mins
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Ready to stay ahead? Pick a quick action or knock out your upcoming tasks.
            </p>
          </div>
          <Link
            href="/planner"
            className="inline-flex items-center gap-2 self-start rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-ink shadow-glow transition hover:bg-accent-hover sm:self-auto"
          >
            <Sparkles className="h-4 w-4" />
            Generate AI Study Plan
          </Link>
        </div>
      </Card>

      {/* Study Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">
              Weekly Study Time
            </span>
            <Clock className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-3 text-2xl font-bold text-ink">
            {Math.floor(data.stats.studyMinutesWeek / 60)}h{" "}
            {data.stats.studyMinutesWeek % 60}m
          </p>
          <p className="mt-1 text-xs text-ink-subtle">Last 7 days</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">
              Tasks Completed
            </span>
            <Flame className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-ink">
            {data.stats.totalTasksCompleted}
          </p>
          <p className="mt-1 text-xs text-ink-subtle">
            {data.stats.pendingTasksCount} pending tasks
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">
              Avg Quiz Score
            </span>
            <Trophy className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-ink">
            {data.stats.avgQuizScore}%
          </p>
          <p className="mt-1 text-xs text-ink-subtle">Across recent attempts</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">
              Saved Notes
            </span>
            <BookOpen className="h-4 w-4 text-violet-300" />
          </div>
          <p className="mt-3 text-2xl font-bold text-ink">{data.stats.notesCount}</p>
          <p className="mt-1 text-xs text-ink-subtle">AI study guides</p>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/planner"
          className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-secondary p-4 transition hover:border-accent/40"
        >
          <div className="rounded-xl bg-accent/15 p-2.5 text-violet-300">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Study Planner</p>
            <p className="text-xs text-ink-muted">Schedule daily &amp; exam prep</p>
          </div>
        </Link>

        <Link
          href="/notes"
          className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-secondary p-4 transition hover:border-accent/40"
        >
          <div className="rounded-xl bg-accent/15 p-2.5 text-violet-300">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">AI Notes</p>
            <p className="text-xs text-ink-muted">Short &amp; revision summaries</p>
          </div>
        </Link>

        <Link
          href="/pdf-qa"
          className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-secondary p-4 transition hover:border-accent/40"
        >
          <div className="rounded-xl bg-accent/15 p-2.5 text-violet-300">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">PDF Q&amp;A</p>
            <p className="text-xs text-ink-muted">Ask with page references</p>
          </div>
        </Link>

        <Link
          href="/quizzes"
          className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-secondary p-4 transition hover:border-accent/40"
        >
          <div className="rounded-xl bg-accent/15 p-2.5 text-violet-300">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">AI Quiz</p>
            <p className="text-xs text-ink-muted">Test knowledge with MCQs</p>
          </div>
        </Link>
      </div>

      {/* Upcoming Tasks & Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Upcoming Tasks</h2>
            <Link href="/planner" className="text-xs text-violet-300 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {data.upcomingTasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">
                No upcoming tasks yet. Create one in the Study Planner.
              </p>
            ) : (
              data.upcomingTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-primary/60 px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => void toggleTask(task)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {task.status === "completed" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-ink-subtle" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {task.title}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {task.subject || "General"} • {task.scheduled_date} •{" "}
                        {task.duration_minutes}m
                      </p>
                    </div>
                  </button>
                  <Badge
                    tone={
                      task.priority === "high"
                        ? "danger"
                        : task.priority === "medium"
                        ? "warning"
                        : "neutral"
                    }
                  >
                    {task.priority}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-ink">Recent Activities</h2>
          <div className="mt-4 space-y-3">
            {data.recentActivities.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">
                Your recent notes, quizzes, and PDF uploads will appear here.
              </p>
            ) : (
              data.recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-primary/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {act.title}
                    </p>
                    <p className="text-xs text-ink-muted">{act.subtitle}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-ink-subtle">
                    {new Date(act.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
