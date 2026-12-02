import {
  apiError,
  apiSuccess,
  enforceAiAccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { runStructuredGeminiTask } from "@/lib/ai/gemini";
import { buildNotesPrompt } from "@/lib/ai/prompts";
import {
  generatedNotesJsonSchema,
  generatedNotesOutputSchema,
} from "@/lib/ai/schemas";
import { generateNotesSchema } from "@/lib/validators/schemas";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, generateNotesSchema);
  if (!body.ok) return body.response;

  const gate = await enforceAiAccess(auth.user.id, auth.planTier, "notes_generator");
  if (!gate.ok) return gate.response;

  try {
    const { data: aiNotes } = await runStructuredGeminiTask({
      userId: auth.user.id,
      planTier: auth.planTier,
      feature: "notes_generator",
      systemInstruction:
        "You are an expert educator creating clear, exam-ready Markdown study notes.",
      prompt: buildNotesPrompt(body.data),
      jsonSchema: generatedNotesJsonSchema,
      zodSchema: generatedNotesOutputSchema,
      metadata: {
        subject: body.data.subject,
        topic: body.data.topic,
        note_style: body.data.note_style,
      },
    });

    const { data: note, error } = await auth.supabase
      .from("notes")
      .insert({
        user_id: auth.user.id,
        title: aiNotes.title,
        subject: body.data.subject,
        topic: body.data.topic,
        note_style: body.data.note_style,
        short_notes: aiNotes.short_notes,
        detailed_notes: aiNotes.detailed_notes,
        important_points: aiNotes.important_points,
        revision_summary: aiNotes.revision_summary,
      })
      .select("*")
      .single();

    if (error) return apiError(error.message, 500);

    return apiSuccess({ note }, 201);
  } catch (err) {
    return apiError(
      err instanceof Error ? err.message : "Failed to generate notes.",
      502
    );
  }
}
