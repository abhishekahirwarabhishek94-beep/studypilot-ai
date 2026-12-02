import type { AIFeature, PlanTier, SubscriptionStatus } from "@/types/database";

export interface TierLimits {
  study_planner: number;
  notes_generator: number;
  pdf_qa: number;
  quiz_generator: number;
  maxActivePlans: number;
  maxStoredPdfs: number;
  maxQuizQuestions: number;
  allowPdfQa: boolean;
  allowAdvancedAnalytics: boolean;
}

export const TIER_LIMITS: Record<PlanTier, TierLimits> = {
  free: {
    study_planner: 3,
    notes_generator: 5,
    pdf_qa: 0,
    quiz_generator: 3,
    maxActivePlans: 1,
    maxStoredPdfs: 0,
    maxQuizQuestions: 10,
    allowPdfQa: false,
    allowAdvancedAnalytics: false,
  },
  premium: {
    study_planner: 60,
    notes_generator: 120,
    pdf_qa: 200,
    quiz_generator: 120,
    maxActivePlans: 25,
    maxStoredPdfs: 20,
    maxQuizQuestions: 25,
    allowPdfQa: true,
    allowAdvancedAnalytics: true,
  },
};

export function resolvePlanTier(
  planTier?: string | null,
  status?: SubscriptionStatus | string | null
): PlanTier {
  if (planTier === "premium" && (status === "active" || status === "trialing")) {
    return "premium";
  }
  return "free";
}

export function checkFeatureQuota(
  tier: PlanTier,
  feature: AIFeature,
  usedThisMonth: number
): { allowed: boolean; limit: number; remaining: number; reason?: string } {
  const limits = TIER_LIMITS[tier];
  const limit = limits[feature];

  if (feature === "pdf_qa" && !limits.allowPdfQa) {
    return {
      allowed: false,
      limit: 0,
      remaining: 0,
      reason: "PDF Question Answering requires a Premium subscription.",
    };
  }

  if (usedThisMonth >= limit) {
    return {
      allowed: false,
      limit,
      remaining: 0,
      reason: `Monthly ${feature.replace("_", " ")} limit (${limit}) reached for the ${tier} plan.`,
    };
  }

  return {
    allowed: true,
    limit,
    remaining: limit - usedThisMonth,
  };
}
