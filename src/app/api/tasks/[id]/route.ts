import {
  apiError,
  apiSuccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { updateTaskSchema } from "@/lib/validators/schemas";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await parseJsonBody(request, updateTaskSchema);
  if (!body.ok) return body.response;

  const patch: Record<string, unknown> = { ...body.data };
  if (body.data.status === "completed") {
    patch.completed_at = new Date().toISOString();
  } else if (body.data.status) {
    patch.completed_at = null;
  }

  const { data, error } = await auth.supabase
    .from("study_tasks")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error) return apiError(error.message, 404);

  return apiSuccess({ task: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.supabase
    .from("study_tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) return apiError(error.message, 500);

  return apiSuccess({ deleted: true });
}
