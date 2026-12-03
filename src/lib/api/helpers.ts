import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { z, type ZodTypeAny } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { checkFeatureQuota, resolvePlanTier, TIER_LIMITS } from "@/lib/security/quotas";
import type { AIFeature, PlanTier } from "@/types/database";

export function apiError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status }
  );
}

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export async function requireAuthContext(): Promise<
  | {
      ok: true;
      user: User;
      supabase: Awaited<ReturnType<typeof createClient>>;
      planTier: PlanTier;
    }
  | { ok: false; response: NextResponse }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false, response: apiError("Authentication required.", 401) };
  }

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("plan_tier, status")
    .eq("user_id", user.id)
    .maybeSingle();

  const planTier = resolvePlanTier(sub?.plan_tier, sub?.status);

  return { ok: true, user, supabase, planTier };
}

export async function parseJsonBody<TSchema extends ZodTypeAny>(
  request: Request,
  schema: TSchema
): Promise<
  { ok: true; data: z.infer<TSchema> } | { ok: false; response: NextResponse }
> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: apiError("Invalid JSON request body.", 400) };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: apiError("Validation failed.", 400, parsed.error.flatten()),
    };
  }

  return { ok: true, data: parsed.data };
}

export async function enforceAiAccess(
  userId: string,
  planTier: PlanTier,
  feature: AIFeature
): Promise<
  | { ok: true; remainingAfter: number }
  | { ok: false; response: NextResponse }
> {
  // 1. Burst rate limit: 15 AI calls / minute / user
  const burst = checkRateLimit(`ai:${userId}`, 15, 60_000);
  if (!burst.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Too many AI requests. Please wait a moment and try again." },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.ceil((burst.resetAt - Date.now()) / 1000)),
          },
        }
      ),
    };
  }

  // 2. Check feature tier gate & monthly quota
  if (feature === "pdf_qa" && !TIER_LIMITS[planTier].allowPdfQa) {
    return {
      ok: false,
      response: apiError(
        "PDF Question Answering is a Premium feature. Please upgrade your plan.",
        403
      ),
    };
  }

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const admin = createAdminClient();
  const { count, error } = await admin
    .from("usage_logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("feature", feature)
    .eq("status", "success")
    .gte("created_at", monthStart.toISOString());

  if (error) {
    return {
      ok: false,
      response: apiError("Unable to verify usage quota right now.", 500),
    };
  }

  const quota = checkFeatureQuota(planTier, feature, count ?? 0);
  if (!quota.allowed) {
    return {
      ok: false,
      response: apiError(quota.reason ?? "Quota exceeded.", 403),
    };
  }

  return { ok: true, remainingAfter: quota.remaining - 1 };
}
