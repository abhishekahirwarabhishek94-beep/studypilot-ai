import {
  apiError,
  apiSuccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { updateNoteSchema } from "@/lib/validators/schemas";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { data, error } = await auth.supabase
    .from("notes")
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .single();

  if (error) return apiError("Note not found.", 404);

  return apiSuccess({ note: data });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await parseJsonBody(request, updateNoteSchema);
  if (!body.ok) return body.response;

  const { data, error } = await auth.supabase
    .from("notes")
    .update(body.data)
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error) return apiError(error.message, 404);

  return apiSuccess({ note: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) return apiError(error.message, 500);

  return apiSuccess({ deleted: true });
}
