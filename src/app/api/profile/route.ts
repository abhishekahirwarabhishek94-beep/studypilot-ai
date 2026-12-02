import {
  apiError,
  apiSuccess,
  parseJsonBody,
  requireAuthContext,
} from "@/lib/api/helpers";
import { profileUpdateSchema } from "@/lib/validators/schemas";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const [{ data: profile, error: profErr }, { data: subscription }] =
    await Promise.all([
      auth.supabase
        .from("profiles")
        .select("*")
        .eq("id", auth.user.id)
        .single(),
      auth.supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", auth.user.id)
        .maybeSingle(),
    ]);

  if (profErr) return apiError(profErr.message, 500);

  return apiSuccess({
    profile,
    subscription,
    planTier: auth.planTier,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, profileUpdateSchema);
  if (!body.ok) return body.response;

  const { data, error } = await auth.supabase
    .from("profiles")
    .update(body.data)
    .eq("id", auth.user.id)
    .select("*")
    .single();

  if (error) return apiError(error.message, 500);

  return apiSuccess({ profile: data });
}
