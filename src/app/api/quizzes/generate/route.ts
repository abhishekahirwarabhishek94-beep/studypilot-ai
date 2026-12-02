import {
  apiError,
  apiSuccess,
  enforceAiAccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { runStructuredGeminiTask } from "@/lib/ai/gemini";
import { buildQuizPrompt } from "@/lib/ai/prompts";
import {
  generatedQuizJsonSchema,
  generatedQuizOutputSchema,
} from "@/lib/ai/schemas";
import { TIER_LIMITS } from "@/lib/security/quotas";
import { generateQuizSchema } from "@/lib/validators/schemas";
import type { ExtractedPage } from "@/types/database";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, generateQuizSchema);
  if (!body.ok) return body.response;

  const maxQ = TIER_LIMITS[auth.planTier].maxQuizQuestions;
  if (body.data.question_count > maxQ) {
    return apiError(
      `Your ${auth.planTier} tier supports up to ${maxQ} questions per quiz.`,
      403
    );
  }

  const gate = await enforceAiAccess(auth.user.id, auth.planTier, "quiz_generator");
  if (!gate.ok) return gate.response;

  let sourceContent = "";
  if (body.data.source_note_id) {
    const { data: note } = await auth.supabase
      .from("notes")
      .select("detailed_notes, short_notes, revision_summary")
      .eq("id", body.data.source_note_id)
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (note) {
      sourceContent = [note.short_notes, note.detailed_notes, note.revision_summary]
        .filter(Boolean)
        .join("\n\n");
    }
  } else if (body.data.source_document_id) {
    const { data: doc } = await auth.supabase
      .from("documents")
      .select("extracted_pages")
      .eq("id", body.data.source_document_id)
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (doc?.extracted_pages) {
      sourceContent = (doc.extracted_pages as ExtractedPage[])
        .slice(0, 10)
        .map((p) => `[Page ${p.page}] ${p.text}`)
        .join("\n");
    }
  }

  try {
    const { data: aiQuiz } = await runStructuredGeminiTask({
      userId: auth.user.id,
      planTier: auth.planTier,
      feature: "quiz_generator",
      systemInstruction:
        "You are an educational assessment designer. Create accurate, unambiguous multiple-choice questions with concise explanations.",
      prompt: buildQuizPrompt({
        ...body.data,
        sourceContent: sourceContent || undefined,
      }),
      jsonSchema: generatedQuizJsonSchema,
      zodSchema: generatedQuizOutputSchema,
      metadata: {
        subject: body.data.subject,
        difficulty: body.data.difficulty,
        question_count: body.data.question_count,
      },
    });

    const { data: quiz, error: qErr } = await auth.supabase
      .from("quizzes")
      .insert({
        user_id: auth.user.id,
        title: aiQuiz.title,
        subject: body.data.subject,
        topic: body.data.topic,
        difficulty: body.data.difficulty,
        source_note_id: body.data.source_note_id ?? null,
        source_document_id: body.data.source_document_id ?? null,
        question_count: aiQuiz.questions.length,
      })
      .select("*")
      .single();

    if (qErr || !quiz) {
      return apiError(qErr?.message ?? "Failed to create quiz.", 500);
    }

    const questionRows = aiQuiz.questions.map((q, idx) => ({
      quiz_id: quiz.id,
      user_id: auth.user.id,
      question_order: idx + 1,
      question_text: q.question_text,
      options: q.options,
      correct_option_index: q.correct_option_index,
      explanation: q.explanation,
    }));

    const { data: insertedQuestions, error: insErr } = await auth.supabase
      .from("questions")
      .insert(questionRows)
      .select("id, quiz_id, question_order, question_text, options");

    if (insErr) {
      return apiError(insErr.message, 500);
    }

    return apiSuccess({ quiz, questions: insertedQuestions ?? [] }, 201);
  } catch (err) {
    return apiError(
      err instanceof Error ? err.message : "Failed to generate quiz.",
      502
    );
  }
}
