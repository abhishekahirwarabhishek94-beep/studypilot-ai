import {
  apiError,
  apiSuccess,
  enforceAiAccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { runStructuredGeminiTask } from "@/lib/ai/gemini";
import { buildStudyPlanPrompt } from "@/lib/ai/prompts";
import {
  generatedPlanJsonSchema,
  generatedPlanOutputSchema,
} from "@/lib/ai/schemas";
import { TIER_LIMITS } from "@/lib/security/quotas";
import { generateStudyPlanSchema } from "@/lib/validators/schemas";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, generateStudyPlanSchema);
  if (!body.ok) return body.response;

  const { count } = await auth.supabase
    .from("study_plans")
    .select("*", { count: "exact", head: true })
    .eq("user_id", auth.user.id)
    .eq("status", "active");

  const maxPlans = TIER_LIMITS[auth.planTier].maxActivePlans;
  if ((count ?? 0) >= maxPlans) {
    return apiError(
      `Active study plan limit (${maxPlans}) reached on your ${auth.planTier} tier.`,
      403
    );
  }

  const gate = await enforceAiAccess(auth.user.id, auth.planTier, "study_planner");
  if (!gate.ok) return gate.response;

  try {
    const { data: aiPlan } = await runStructuredGeminiTask({
      userId: auth.user.id,
      planTier: auth.planTier,
      feature: "study_planner",
      systemInstruction:
        "You are an expert academic study planner. Produce realistic, balanced daily/weekly study schedules.",
      prompt: buildStudyPlanPrompt(body.data),
      jsonSchema: generatedPlanJsonSchema,
      zodSchema: generatedPlanOutputSchema,
      metadata: { subject: body.data.subject, plan_type: body.data.plan_type },
    });

    const today = new Date();
    const startDate = today.toISOString().slice(0, 10);
    const maxOffset = Math.max(...aiPlan.tasks.map((t) => t.day_offset), 0);
    const end = new Date(today.getTime() + maxOffset * 86400_000)
      .toISOString()
      .slice(0, 10);

    const { data: plan, error: planErr } = await auth.supabase
      .from("study_plans")
      .insert({
        user_id: auth.user.id,
        title: aiPlan.title,
        subject: body.data.subject,
        plan_type: body.data.plan_type,
        exam_date: body.data.exam_date ?? null,
        start_date: startDate,
        end_date: end,
        daily_hours: body.data.daily_hours,
        ai_generated: true,
        status: "active",
      })
      .select("*")
      .single();

    if (planErr || !plan) {
      return apiError(planErr?.message ?? "Failed to save study plan.", 500);
    }

    const taskRows = aiPlan.tasks.map((t) => {
      const d = new Date(today.getTime() + t.day_offset * 86400_000);
      return {
        user_id: auth.user.id,
        plan_id: plan.id,
        title: t.title,
        description: t.description,
        subject: body.data.subject,
        scheduled_date: d.toISOString().slice(0, 10),
        duration_minutes: t.duration_minutes,
        priority: t.priority,
        status: "pending",
      };
    });

    const { data: tasks, error: tasksErr } = await auth.supabase
      .from("study_tasks")
      .insert(taskRows)
      .select("*");

    if (tasksErr) {
      return apiError(tasksErr.message, 500);
    }

    return apiSuccess({ plan, tasks: tasks ?? [] }, 201);
  } catch (err) {
    return apiError(
      err instanceof Error ? err.message : "Failed to generate study plan.",
      502
    );
  }
}
