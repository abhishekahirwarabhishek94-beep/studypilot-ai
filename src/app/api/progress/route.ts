import { apiError, apiSuccess, requireAuthContext } from "@/lib/api/helpers";
import { TIER_LIMITS } from "@/lib/security/quotas";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const [{ data: tasks, error: tErr }, { data: attempts, error: aErr }] =
    await Promise.all([
      auth.supabase
        .from("study_tasks")
        .select(
          "id, subject, scheduled_date, duration_minutes, actual_minutes_spent, status, completed_at"
        )
        .eq("user_id", auth.user.id)
        .order("scheduled_date", { ascending: true }),
      auth.supabase
        .from("quiz_attempts")
        .select("id, quiz_id, score, total_questions, percentage, time_spent_seconds, completed_at")
        .eq("user_id", auth.user.id)
        .order("completed_at", { ascending: true }),
    ]);

  if (tErr || aErr) return apiError("Failed to load progress analytics.", 500);

  const allTasks = tasks ?? [];
  const allAttempts = attempts ?? [];

  // Build 7-day rolling window
  const dailyMap = new Map<
    string,
    { date: string; label: string; studyMinutes: number; completedTasks: number }
  >();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    dailyMap.set(iso, { date: iso, label, studyMinutes: 0, completedTasks: 0 });
  }

  let totalMinutes = 0;
  let completedCount = 0;
  const subjectBreakdown: Record<string, { total: number; completed: number; minutes: number }> =
    {};

  for (const task of allTasks) {
    const mins =
      task.actual_minutes_spent > 0
        ? task.actual_minutes_spent
        : task.status === "completed"
        ? task.duration_minutes
        : 0;
    totalMinutes += mins;

    if (task.status === "completed") {
      completedCount += 1;
    }

    const subj = task.subject || "General";
    if (!subjectBreakdown[subj]) {
      subjectBreakdown[subj] = { total: 0, completed: 0, minutes: 0 };
    }
    subjectBreakdown[subj].total += 1;
    subjectBreakdown[subj].minutes += mins;
    if (task.status === "completed") {
      subjectBreakdown[subj].completed += 1;
    }

    const dayKey = (task.completed_at ?? task.scheduled_date).slice(0, 10);
    const bucket = dailyMap.get(dayKey);
    if (bucket) {
      bucket.studyMinutes += mins;
      if (task.status === "completed") bucket.completedTasks += 1;
    }
  }

  const avgQuizScore =
    allAttempts.length > 0
      ? Math.round(
          allAttempts.reduce((sum, a) => sum + Number(a.percentage), 0) /
            allAttempts.length
        )
      : 0;

  return apiSuccess({
    planTier: auth.planTier,
    allowAdvancedAnalytics: TIER_LIMITS[auth.planTier].allowAdvancedAnalytics,
    summary: {
      totalMinutes,
      totalTasks: allTasks.length,
      completedTasks: completedCount,
      completionRate:
        allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0,
      avgQuizScore,
      quizzesTaken: allAttempts.length,
    },
    weeklySeries: Array.from(dailyMap.values()),
    recentScores: allAttempts.slice(-10).map((a) => ({
      date: a.completed_at.slice(0, 10),
      percentage: Number(a.percentage),
    })),
    subjectBreakdown: TIER_LIMITS[auth.planTier].allowAdvancedAnalytics
      ? subjectBreakdown
      : null,
  });
}
