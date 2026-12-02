import {
  apiError,
  apiSuccess,
  enforceAiAccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { runStructuredGeminiTask } from "@/lib/ai/gemini";
import { buildPdfQaPrompt, selectRelevantPages } from "@/lib/ai/prompts";
import { pdfAnswerJsonSchema, pdfAnswerOutputSchema } from "@/lib/ai/schemas";
import { pdfAskSchema } from "@/lib/validators/schemas";
import type { ExtractedPage } from "@/types/database";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await parseJsonBody(request, pdfAskSchema);
  if (!body.ok) return body.response;

  const gate = await enforceAiAccess(auth.user.id, auth.planTier, "pdf_qa");
  if (!gate.ok) return gate.response;

  const { data: doc, error } = await auth.supabase
    .from("documents")
    .select("id, file_name, extracted_pages, extraction_status")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .single();

  if (error || !doc) {
    return apiError("Document not found.", 404);
  }

  if (doc.extraction_status !== "ready") {
    return apiError("Document text is not ready for questioning.", 400);
  }

  const pages = (doc.extracted_pages as ExtractedPage[]) ?? [];
  if (pages.length === 0) {
    return apiError("No extractable text found in this PDF.", 400);
  }

  const relevantPages = selectRelevantPages(pages, body.data.question, 12);

  try {
    const { data: qa } = await runStructuredGeminiTask({
      userId: auth.user.id,
      planTier: auth.planTier,
      feature: "pdf_qa",
      systemInstruction:
        "You are a precise academic assistant. Answer strictly from the provided PDF pages and cite exact page numbers.",
      prompt: buildPdfQaPrompt(doc.file_name, relevantPages, body.data.question),
      jsonSchema: pdfAnswerJsonSchema,
      zodSchema: pdfAnswerOutputSchema,
      metadata: { document_id: doc.id, pages_inspected: relevantPages.length },
    });

    return apiSuccess({
      answer: qa.answer,
      grounded: qa.grounded,
      citations: qa.citations,
    });
  } catch (err) {
    return apiError(
      err instanceof Error ? err.message : "Failed to answer PDF question.",
      502
    );
  }
}
