"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Pause, Play, RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { UpgradeGate } from "@/components/ui/UpgradeGate";
import type { PlanTier, StudyTask } from "@/types/database";

interface ProgressPayload {
  planTier: PlanTier;
  allowAdvancedAnalytics: boolean;
  summary: {
    totalMinutes: number;
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    avgQuizScore: number;
    quizzesTaken: number;
  };
  weeklySeries: Array<{
    date: string;
    label: string;
    studyMinutes: number;
    completedTasks: number;
  }>;
  recentScores: Array<{ date: string; percentage: number }>;
  subjectBreakdown: Record<
    string,
    { total: number; completed: number; minutes: number }
  > | null;
}

export default function ProgressPage() {
  const [data, setData] = useState<ProgressPayload | null>(null);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [savingTime, setSavingTime] = useState(false);

  async function loadAll() {
    const [pRes, tRes] = await Promise.all([
      fetch("/api/progress"),
      fetch("/api/tasks"),
    ]);
    if (pRes.ok) {
      setData((await pRes.json()) as ProgressPayload);
    }
    if (tRes.ok) {
      const tJson = (await tRes.json()) as { tasks: StudyTask[] };
      setTasks(tJson.tasks);
      if (!selectedTaskId && tJson.tasks.length > 0) {
        setSelectedTaskId(tJson.tasks[0].id);
      }
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  async function logSession() {
    if (!selectedTaskId || seconds < 60) return;
    setSavingTime(true);
    const target = tasks.find((t) => t.id === selectedTaskId);
    const addedMinutes = Math.round(seconds / 60);
    const nextTotal = (target?.actual_minutes_spent ?? 0) + addedMinutes;

    await fetch(`/api/tasks/${selectedTaskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actual_minutes_spent: nextTotal }),
    });

    setRunning(false);
    setSeconds(0);
    setSavingTime(false);
    await loadAll();
  }

  if (!data) {
    return <div className="h-48 animate-pulse rounded-2xl bg-secondary" />;
  }

  const maxWeeklyMinutes = Math.max(
    60,
    ...data.weeklySeries.map((d) => d.studyMinutes)
  );

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Progress Tracking</h1>
        <p className="text-sm text-ink-muted">
          Track study time, task completion, quiz scores, and weekly learning trends.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <span className="text-xs text-ink-muted">Total Study Time</span>
          <p className="mt-2 text-2xl font-bold text-ink">
            {Math.floor(data.summary.totalMinutes / 60)}h{" "}
            {data.summary.totalMinutes % 60}m
          </p>
        </Card>
        <Card>
          <span className="text-xs text-ink-muted">Task Completion Rate</span>
          <p className="mt-2 text-2xl font-bold text-emerald-300">
            {data.summary.completionRate}%
          </p>
          <p className="text-xs text-ink-subtle">
            {data.summary.completedTasks} / {data.summary.totalTasks} tasks
          </p>
        </Card>
        <Card>
          <span className="text-xs text-ink-muted">Average Quiz Score</span>
          <p className="mt-2 text-2xl font-bold text-amber-300">
            {data.summary.avgQuizScore}%
          </p>
        </Card>
        <Card>
          <span className="text-xs text-ink-muted">Quizzes Completed</span>
          <p className="mt-2 text-2xl font-bold text-violet-300">
            {data.summary.quizzesTaken}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Study Time Tracker */}
        <Card className="lg:col-span-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-accent" />
            <h2 className="text-base font-semibold text-ink">Study Focus Timer</h2>
          </div>

          <div className="mt-5 rounded-2xl border border-white/[0.08] bg-primary/70 py-6 text-center">
            <p className="font-mono text-4xl font-bold tracking-wider text-ink">
              {mm}:{ss}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button
                size="sm"
                onClick={() => setRunning(!running)}
                variant={running ? "secondary" : "primary"}
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? "Pause" : "Start"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setRunning(false);
                  setSeconds(0);
                }}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <label className="block text-xs text-ink-muted">Log time to task</label>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink"
            >
              {tasks.length === 0 ? (
                <option value="">Create a task in Study Planner first</option>
              ) : (
                tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))
              )}
            </select>

            <Button
              onClick={() => void logSession()}
              loading={savingTime}
              disabled={!selectedTaskId || seconds < 60}
              className="w-full"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save Study Minutes
            </Button>
          </div>
        </Card>

        {/* Weekly Analytics Bar Chart */}
        <Card className="lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              Weekly Study Analytics (Last 7 Days)
            </h2>
            <Trophy className="h-4 w-4 text-accent" />
          </div>

          <div className="mt-6 flex h-52 items-end justify-between gap-3 rounded-2xl border border-white/[0.06] bg-primary/50 p-4">
            {data.weeklySeries.map((day) => {
              const heightPct = Math.max(
                6,
                Math.round((day.studyMinutes / maxWeeklyMinutes) * 100)
              );
              return (
                <div
                  key={day.date}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <span className="text-[11px] text-ink-muted">
                    {day.studyMinutes}m
                  </span>
                  <div className="flex h-32 w-full items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-accent/60 to-violet-400 transition-all"
                    />
                  </div>
                  <span className="text-xs font-medium text-ink-muted">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Subject Mastery Breakdown (Premium) */}
      {data.allowAdvancedAnalytics && data.subjectBreakdown ? (
        <Card>
          <h2 className="text-base font-semibold text-ink">
            Subject Mastery Breakdown
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(data.subjectBreakdown).map(([subj, info]) => {
              const pct =
                info.total > 0
                  ? Math.round((info.completed / info.total) * 100)
                  : 0;
              return (
                <div
                  key={subj}
                  className="rounded-xl border border-white/[0.06] bg-primary/60 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink">{subj}</span>
                    <span className="text-xs text-violet-300">{pct}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-accent"
                    />
                  </div>
                  <p className="mt-2 text-xs text-ink-muted">
                    {info.completed}/{info.total} tasks • {info.minutes} mins logged
                  </p>
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        <UpgradeGate
          title="Unlock Advanced Subject Analytics"
          description="Upgrade to StudyPilot Premium for subject-by-subject mastery tracking, extended score trends, and PDF Q&A."
        />
      )}
    </div>
  );
}
