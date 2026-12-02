import "server-only";
import { GoogleGenAI } from "@google/genai";
import type { ZodSchema } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AIFeature, PlanTier } from "@/types/database";

const PRIMARY_MODEL = process.env.GEMINI_PRIMARY_MODEL || "gemini-4-hydrogen";
const LITE_MODEL = process.env.GEMINI_LITE_MODEL || "gemini-3.5-flash-lite";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Server GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

export function selectModelForTier(planTier: PlanTier, feature: AIFeature): string {
  if (planTier === "premium" || feature === "pdf_qa") {
    return PRIMARY_MODEL;
  }
  return LITE_MODEL;
}

export async function runStructuredGeminiTask<T>(params: {
  userId: string;
  planTier: PlanTier;
  feature: AIFeature;
  systemInstruction: string;
  prompt: string;
  jsonSchema: Record<string, unknown>;
  zodSchema: ZodSchema<T>;
  metadata?: Record<string, unknown>;
}): Promise<{ data: T; modelUsed: string }> {
  const ai = getGeminiClient();
  const model = selectModelForTier(params.planTier, params.feature);
  const admin = createAdminClient();

  try {
    const interaction = await ai.interactions.create({
      model,
      system_instruction: params.systemInstruction,
      input: params.prompt,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: params.jsonSchema,
      },
    });

    const rawText = interaction.output_text;
    if (!rawText) {
      throw new Error("Gemini returned an empty response.");
    }

    const parsedJson = JSON.parse(rawText);
    const validated = params.zodSchema.parse(parsedJson);

    const usage = (interaction as unknown as {
      usage?: { input_tokens?: number; output_tokens?: number };
    }).usage;

    await admin.from("usage_logs").insert({
      user_id: params.userId,
      feature: params.feature,
      model_used: model,
      input_tokens: usage?.input_tokens ?? 0,
      output_tokens: usage?.output_tokens ?? 0,
      status: "success",
      metadata: params.metadata ?? {},
    });

    return { data: validated, modelUsed: model };
  } catch (err) {
    await admin.from("usage_logs").insert({
      user_id: params.userId,
      feature: params.feature,
      model_used: model,
      status: "error",
      metadata: {
        error: err instanceof Error ? err.message : "Unknown Gemini error",
      },
    });
    throw err;
  }
}
