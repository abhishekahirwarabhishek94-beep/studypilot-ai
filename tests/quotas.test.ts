import { describe, expect, it } from "vitest";
import {
  checkFeatureQuota,
  resolvePlanTier,
  TIER_LIMITS,
} from "@/lib/security/quotas";

describe("Subscription tiers and quotas", () => {
  it("resolves active or trialing premium subscriptions only", () => {
    expect(resolvePlanTier("premium", "active")).toBe("premium");
    expect(resolvePlanTier("premium", "trialing")).toBe("premium");
    expect(resolvePlanTier("premium", "canceled")).toBe("free");
    expect(resolvePlanTier("free", "active")).toBe("free");
    expect(resolvePlanTier(null, null)).toBe("free");
  });

  it("blocks PDF Q&A on Free tier and allows on Premium tier", () => {
    const freeRes = checkFeatureQuota("free", "pdf_qa", 0);
    expect(freeRes.allowed).toBe(false);

    const proRes = checkFeatureQuota("premium", "pdf_qa", 10);
    expect(proRes.allowed).toBe(true);
    expect(proRes.remaining).toBe(TIER_LIMITS.premium.pdf_qa - 10);
  });

  it("enforces monthly note generation cap on Free tier", () => {
    const cap = TIER_LIMITS.free.notes_generator;
    expect(checkFeatureQuota("free", "notes_generator", cap - 1).allowed).toBe(true);
    expect(checkFeatureQuota("free", "notes_generator", cap).allowed).toBe(false);
  });
});
