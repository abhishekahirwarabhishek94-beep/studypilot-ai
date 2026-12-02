import { apiError, apiSuccess, requireAuthContext } from "@/lib/api/helpers";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const [{ data: quizzes, error: qErr }, { data: attempts, error: aErr }] =
    await Promise.all([
      auth.supabase
        .from("quizzes")
        .select("*")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false }),
      auth.supabase
        .from("quiz_attempts")
        .select("*")
        .eq("user_id", auth.user.id)
        .order("completed_at", { ascending: false })
        .limit(30),
    ]);

  if (qErr || aErr) return apiError("Failed to load quizzes.", 500);

  return apiSuccess({
    quizzes: quizzes ?? [],
    attempts: attempts ?? [],
  });
}
