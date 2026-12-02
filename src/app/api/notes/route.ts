import { apiError, apiSuccess, requireAuthContext } from "@/lib/api/helpers";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject");

  let query = auth.supabase
    .from("notes")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (subject) {
    query = query.ilike("subject", `%${subject}%`);
  }

  const { data, error } = await query;
  if (error) return apiError(error.message, 500);

  return apiSuccess({ notes: data ?? [] });
}
