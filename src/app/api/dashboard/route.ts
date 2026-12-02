import { apiError, apiSuccess, requireAuthContext } from "@/lib/api/helpers";
import { TIER_LIMITS } from "@/lib/security/quotas";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 6 * 86400_000).toISOString();

  const [
    { data: profile, error: profErr },
    { data: tasks, error: taskErr },
    { data: notes, error: noteErr },
    { data: attempts, error: attErr },
    { data: docs, error: docErr },
  ] = await Promise.all([
    auth.supabase
      .from("profiles")
      .select("full_name, daily_study_goal_minutes, learner_type")
      .eq("id", auth.user.id)
      .single(),
    auth.supabase
      .from("study_tasks")
      .select("id, title, subject, scheduled_date, duration_minutes, actual_minutes_spent, priority, status, completed_at")
      .eq("user_id", auth.user.id)
      .order("scheduled_date", { ascending: true })
      .limit(50),
    auth.supabase
      .from("notes")
      .select("id, title, subject, topic, created_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    auth.supabase
      .from("quiz_attempts")
      .select("id, quiz_id, percentage, score, total_questions, completed_at")
      .eq("user_id", auth.user.id)
      .order("completed_at", { ascending: false })
      .limit(10),
    auth.supabase
      .from("documents")
      .select("id, file_name, page_count, created_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  if (profErr || taskErr || noteErr || attErr || docErr) {
    return apiError("Failed to load dashboard data.", 500);
  }

  const allTasks = tasks ?? [];
  const completedTasks = allTasks.filter((t) => t.status === "completed");
  const upcomingTasks = allTasks
    .filter((t) => t.status !== "completed" && t.scheduled_date >= today)
    .slice(0, 6);

  const studyMinutesWeek = allTasks
    .filter((t) => (t.completed_at ?? t.scheduled_date) >= weekAgo.slice(0, 10))
    .reduce(
      (sum, t) =>
        sum +
        (t.actual_minutes_spent > 0
          ? t.actual_minutes_spent
          : t.status === "completed"
          ? t.duration_minutes
          : 0),
      0
    );

  const avgQuizScore =
    attempts && attempts.length > 0
      ? Math.round(
          attempts.reduce((acc, a) => acc + Number(a.percentage), 0) / attempts.length
        )
      : 0;

  const recentActivities = [
    ...(notes ?? []).map((n) => ({
      id: `note-${n.id}`,
      type: "note" as const,
      title: `Created notes: ${n.title}`,
      subtitle: n.subject,
      timestamp: n.created_at,
    })),
    ...(attempts ?? []).slice(0, 4).map((a) => ({
      id: `quiz-${a.id}`,
      type: "quiz" as const,
      title: `Completed quiz (${a.score}/${a.total_questions})`,
      subtitle: `${Math.round(Number(a.percentage))}% score`,
      timestamp: a.completed_at,
    })),
    ...(docs ?? []).map((d) => ({
      id: `doc-${d.id}`,
      type: "document" as const,
      title: `Uploaded PDF: ${d.file_name}`,
      subtitle: `${d.page_count} pages`,
      timestamp: d.created_at,
    })),
  ]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 8);

  return apiSuccess({
    profile,
    planTier: auth.planTier,
    limits: TIER_LIMITS[auth.planTier],
    stats: {
      totalTasksCompleted: completedTasks.length,
      pendingTasksCount: allTasks.filter((t) => t.status !== "completed").length,
      studyMinutesWeek,
      avgQuizScore,
      notesCount: (notes ?? []).length,
    },
    upcomingTasks,
    recentActivities,
  });
}
