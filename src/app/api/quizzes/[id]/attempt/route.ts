import {
  apiError,
  apiSuccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { submitQuizAttemptSchema } from "@/lib/validators/schemas";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id: quizId } = await context.params;
  const body = await parseJsonBody(request, submitQuizAttemptSchema);
  if (!body.ok) return body.response;

  const { data: questions, error: qErr } = await auth.supabase
    .from("questions")
    .select("id, question_order, question_text, options, correct_option_index, explanation")
    .eq("quiz_id", quizId)
    .eq("user_id", auth.user.id)
    .order("question_order", { ascending: true });

  if (qErr || !questions || questions.length === 0) {
    return apiError("Quiz questions not found.", 404);
  }

  let score = 0;
  const breakdown = questions.map((q) => {
    const selectedIndex = body.data.answers[q.id] ?? -1;
    const isCorrect = selectedIndex === q.correct_option_index;
    if (isCorrect) score += 1;

    return {
      questionId: q.id,
      questionText: q.question_text,
      options: q.options,
      selectedIndex,
      correctIndex: q.correct_option_index,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const totalQuestions = questions.length;
  const percentage = Number(((score / totalQuestions) * 100).toFixed(2));

  const { data: attempt, error: insErr } = await auth.supabase
    .from("quiz_attempts")
    .insert({
      quiz_id: quizId,
      user_id: auth.user.id,
      answers: body.data.answers,
      score,
      total_questions: totalQuestions,
      percentage,
      time_spent_seconds: body.data.time_spent_seconds,
    })
    .select("*")
    .single();

  if (insErr) return apiError(insErr.message, 500);

  return apiSuccess({ attempt, breakdown }, 201);
}
