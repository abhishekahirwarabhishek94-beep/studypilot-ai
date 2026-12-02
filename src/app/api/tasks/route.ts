import {
  apiError,
  apiSuccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { createTaskSchema } from "@/lib/validators/schemas";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const planId = searchParams.get("planId");

  let query = auth.supabase
    .from("study_tasks")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("scheduled_date", { ascending: true })
    .order("created_at", { ascending: true });

  if (planId) {
    query = query.eq("plan_id", planId);
  }

  const { data, error } = await query;
  if (error) return apiError(error.message, 500);

  return apiSuccess({ tasks: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, createTaskSchema);
  if (!body.ok) return body.response;

  const { data, error } = await auth.supabase
    .from("study_tasks")
    .insert({
      user_id: auth.user.id,
      ...body.data,
    })
    .select("*")
    .single();

  if (error) return apiError(error.message, 500);

  return apiSuccess({ task: data }, 201);
}
