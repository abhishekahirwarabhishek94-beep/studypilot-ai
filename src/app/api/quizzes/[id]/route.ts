import { apiError, apiSuccess, requireAuthContext } from "@/lib/api/helpers";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const [{ data: quiz, error: qErr }, { data: questions, error: qsErr }] =
    await Promise.all([
      auth.supabase
        .from("quizzes")
        .select("*")
        .eq("id", id)
        .eq("user_id", auth.user.id)
        .single(),
      // Intentionally omit correct_option_index & explanation during active test-taking
      auth.supabase
        .from("questions")
        .select("id, quiz_id, question_order, question_text, options")
        .eq("quiz_id", id)
        .eq("user_id", auth.user.id)
        .order("question_order", { ascending: true }),
    ]);

  if (qErr || !quiz) return apiError("Quiz not found.", 404);
  if (qsErr) return apiError(qsErr.message, 500);

  return apiSuccess({ quiz, questions: questions ?? [] });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.supabase
    .from("quizzes")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) return apiError(error.message, 500);

  return apiSuccess({ deleted: true });
}
