import { apiError, apiSuccess, requireAuthContext } from "@/lib/api/helpers";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { data, error } = await auth.supabase
    .from("documents")
    .select("id, file_name, file_size_bytes, page_count, extraction_status, created_at")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .single();

  if (error) return apiError("Document not found.", 404);

  return apiSuccess({ document: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { data: doc, error: findErr } = await auth.supabase
    .from("documents")
    .select("id, storage_path")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .single();

  if (findErr || !doc) return apiError("Document not found.", 404);

  await auth.supabase.storage.from("user-pdfs").remove([doc.storage_path]);

  const { error: delErr } = await auth.supabase
    .from("documents")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (delErr) return apiError(delErr.message, 500);

  return apiSuccess({ deleted: true });
}
