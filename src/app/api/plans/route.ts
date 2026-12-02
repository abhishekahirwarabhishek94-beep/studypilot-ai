import {
  apiError,
  apiSuccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { TIER_LIMITS } from "@/lib/security/quotas";
import { createStudyPlanSchema } from "@/lib/validators/schemas";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("study_plans")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) return apiError(error.message, 500);

  return apiSuccess({ plans: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, createStudyPlanSchema);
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

  const { data, error } = await auth.supabase
    .from("study_plans")
    .insert({
      user_id: auth.user.id,
      ...body.data,
      ai_generated: false,
    })
    .select("*")
    .single();

  if (error) return apiError(error.message, 500);

  return apiSuccess({ plan: data }, 201);
}
