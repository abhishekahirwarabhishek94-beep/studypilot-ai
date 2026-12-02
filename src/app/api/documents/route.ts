import { apiError, apiSuccess, requireAuthContext } from "@/lib/api/helpers";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("documents")
    .select("id, file_name, file_size_bytes, page_count, extraction_status, created_at")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) return apiError(error.message, 500);

  return apiSuccess({
    documents: data ?? [],
    planTier: auth.planTier,
  });
}
