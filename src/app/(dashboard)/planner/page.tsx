"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { StudyPlan, StudyPlanType, StudyTask } from "@/types/database";

export default function PlannerPage() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [viewMode, setViewMode] = useState<"daily" | "weekly">("weekly");
  const [subjectFilter, setSubjectFilter] = useState("all");

  // AI Plan Generator State
  const [subject, setSubject] = useState("");
  const [planType, setPlanType] = useState<StudyPlanType>("weekly");
  const [examDate, setExamDate] = useState("");
  const [dailyHours, setDailyHours] = useState(2);
  const [syllabus, setSyllabus] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Manual Task State
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskSubject, setNewTaskSubject] = useState("");
  const [newTaskDate, setNewTaskDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [newTaskMinutes, setNewTaskMinutes] = useState(45);

  async function refresh() {
    const [pRes, tRes] = await Promise.all([fetch("/api/plans"), fetch("/api/tasks")]);
    if (pRes.ok) {
      const pJson = (await pRes.json()) as { plans: StudyPlan[] };
      setPlans(pJson.plans);
    }
    if (tRes.ok) {
      const tJson = (await tRes.json()) as { tasks: StudyTask[] };
      setTasks(tJson.tasks);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleGeneratePlan(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError(null);

    const res = await fetch("/api/plans/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject,
        plan_type: planType,
        exam_date: examDate || null,
        daily_hours: Number(dailyHours),
        syllabus_topics: syllabus,
        learner_level: "intermediate",
      }),
    });

    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(json.error ?? "Unable to generate study plan.");
      setGenerating(false);
      return;
    }

    setSubject("");
    setSyllabus("");
    setGenerating(false);
    await refresh();
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTaskTitle.trim(),
        subject: newTaskSubject.trim() || null,
        scheduled_date: newTaskDate,
        duration_minutes: Number(newTaskMinutes),
      }),
    });

    if (res.ok) {
      setNewTaskTitle("");
      await refresh();
    }
  }

  async function toggleTask(task: StudyTask) {
    const nextStatus = task.status === "completed" ? "pending" : "completed";
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await refresh();
  }

  async function deleteTask(id: string) {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    await refresh();
  }

  const today = new Date().toISOString().slice(0, 10);
  const subjects = Array.from(
    new Set(tasks.map((t) => t.subject).filter((s): s is string => Boolean(s)))
  );

  const visibleTasks = tasks.filter((t) => {
    if (subjectFilter !== "all" && t.subject !== subjectFilter) return false;
    if (viewMode === "daily") return t.scheduled_date === today;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink">AI Study Planner</h1>
          <p className="text-sm text-ink-muted">
            Build daily schedules, weekly exam plans, and track subject tasks.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-secondary p-1">
          <button
            type="button"
            onClick={() => setViewMode("daily")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              viewMode === "daily" ? "bg-accent text-ink" : "text-ink-muted hover:text-ink"
            }`}
          >
            Daily View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("weekly")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              viewMode === "weekly" ? "bg-accent text-ink" : "text-ink-muted hover:text-ink"
            }`}
          >
            Weekly / All
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* AI Study Plan Form */}
        <Card className="lg:col-span-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent" />
            <h2 className="text-base font-semibold text-ink">Generate AI Study Plan</h2>
          </div>

          <form onSubmit={handleGeneratePlan} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs text-ink-muted">Subject</label>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Organic Chemistry, Calculus II"
                className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-ink-muted">Plan Type</label>
                <select
                  value={planType}
                  onChange={(e) => setPlanType(e.target.value as StudyPlanType)}
                  className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="daily">Daily Schedule</option>
                  <option value="weekly">Weekly Plan</option>
                  <option value="exam_prep">Exam Prep</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-muted">Hours / Day</label>
                <input
                  type="number"
                  min={0.5}
                  max={12}
                  step={0.5}
                  value={dailyHours}
                  onChange={(e) => setDailyHours(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-ink-muted">
                Exam Date (Optional)
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-ink-muted">
                Syllabus &amp; Topics
              </label>
              <textarea
                required
                rows={4}
                value={syllabus}
                onChange={(e) => setSyllabus(e.target.value)}
                placeholder="List chapters, weak areas, or exam goals..."
                className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            {error ? (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            ) : null}

            <Button type="submit" loading={generating} className="w-full">
              <Sparkles className="h-4 w-4" />
              Generate Schedule
            </Button>
          </form>

          {plans.length > 0 ? (
            <div className="mt-6 border-t border-white/[0.08] pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Active Plans ({plans.length})
              </h3>
              <ul className="mt-2.5 space-y-2">
                {plans.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-xl bg-primary/60 px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-ink">{p.title}</span>
                    <Badge tone="accent">{p.subject}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>

        {/* Task List & Quick Add */}
        <Card className="lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-accent" />
              <h2 className="text-base font-semibold text-ink">
                {viewMode === "daily" ? "Today's Tasks" : "Scheduled Study Tasks"}
              </h2>
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-primary px-3 py-1.5 text-xs text-ink"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <form
            onSubmit={handleAddTask}
            className="mt-4 grid gap-2 rounded-xl border border-white/[0.06] bg-primary/50 p-3 sm:grid-cols-12"
          >
            <input
              required
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add custom study task..."
              className="rounded-lg border border-white/10 bg-primary px-3 py-1.5 text-sm text-ink sm:col-span-5"
            />
            <input
              value={newTaskSubject}
              onChange={(e) => setNewTaskSubject(e.target.value)}
              placeholder="Subject"
              className="rounded-lg border border-white/10 bg-primary px-3 py-1.5 text-sm text-ink sm:col-span-3"
            />
            <input
              type="date"
              value={newTaskDate}
              onChange={(e) => setNewTaskDate(e.target.value)}
              className="rounded-lg border border-white/10 bg-primary px-2 py-1.5 text-xs text-ink sm:col-span-2"
            />
            <div className="flex items-center gap-1.5 sm:col-span-2">
              <input
                type="number"
                min={5}
                max={480}
                value={newTaskMinutes}
                onChange={(e) => setNewTaskMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-white/10 bg-primary px-2 py-1.5 text-xs text-ink"
              />
              <Button type="submit" size="sm" aria-label="Add task">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <div className="mt-4 space-y-2.5">
            {visibleTasks.length === 0 ? (
              <p className="py-10 text-center text-sm text-ink-muted">
                No tasks match this view. Generate an AI plan or add a task above.
              </p>
            ) : (
              visibleTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-primary/60 p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => void toggleTask(task)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    {task.status === "completed" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.status === "completed"
                            ? "text-ink-subtle line-through"
                            : "text-ink"
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description ? (
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {task.description}
                        </p>
                      ) : null}
                      <p className="mt-1 text-[11px] text-ink-subtle">
                        {task.subject || "General"} • {task.scheduled_date} •{" "}
                        {task.duration_minutes} mins
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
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
                    <button
                      type="button"
                      onClick={() => void deleteTask(task.id)}
                      aria-label="Delete task"
                      className="rounded-lg p-1.5 text-ink-subtle transition hover:bg-red-500/15 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
