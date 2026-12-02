"use client";

import { useEffect, useState } from "react";
import { Check, CreditCard, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { LearnerType, PlanTier, Profile, Subscription } from "@/types/database";

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [planTier, setPlanTier] = useState<PlanTier>("free");

  const [fullName, setFullName] = useState("");
  const [learnerType, setLearnerType] = useState<LearnerType>("college");
  const [dailyGoal, setDailyGoal] = useState(120);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/profile");
      if (res.ok) {
        const json = (await res.json()) as {
          profile: Profile;
          subscription: Subscription | null;
          planTier: PlanTier;
        };
        setProfile(json.profile);
        setSubscription(json.subscription);
        setPlanTier(json.planTier);
        setFullName(json.profile.full_name ?? "");
        setLearnerType(json.profile.learner_type);
        setDailyGoal(json.profile.daily_study_goal_minutes);
      }
    }
    void load();
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: fullName,
        learner_type: learnerType,
        daily_study_goal_minutes: Number(dailyGoal),
      }),
    });

    if (res.ok) {
      setSavedMsg("Profile preferences saved.");
    }
    setSaving(false);
  }

  async function handleUpgrade() {
    setUpgrading(true);
    setBillingError(null);
    const res = await fetch("/api/billing/checkout", { method: "POST" });
    const json = (await res.json()) as { url?: string; error?: string };

    if (!res.ok || !json.url) {
      setBillingError(json.error ?? "Unable to start checkout.");
      setUpgrading(false);
      return;
    }

    window.location.href = json.url;
  }

  if (!profile) {
    return <div className="h-48 animate-pulse rounded-2xl bg-secondary" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Profile &amp; Subscription</h1>
        <p className="text-sm text-ink-muted">
          Manage your learning profile, daily study targets, and plan tier.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Form */}
        <Card>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-accent" />
            <h2 className="text-base font-semibold text-ink">User Profile</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs text-ink-muted">Email</label>
              <input
                disabled
                value={profile.email}
                className="w-full rounded-xl border border-white/10 bg-primary/40 px-3.5 py-2 text-sm text-ink-muted"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-ink-muted">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-primary px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-ink-muted">
                  Learner Category
                </label>
                <select
                  value={learnerType}
                  onChange={(e) => setLearnerType(e.target.value as LearnerType)}
                  className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="school">School Student</option>
                  <option value="college">College Student</option>
                  <option value="competitive_exam">Competitive Exam</option>
                  <option value="self_learner">Self Learner</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-muted">
                  Daily Goal (mins)
                </label>
                <input
                  type="number"
                  min={15}
                  max={720}
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {savedMsg ? (
              <p className="flex items-center gap-1.5 text-xs text-emerald-300">
                <Check className="h-3.5 w-3.5" />
                {savedMsg}
              </p>
            ) : null}

            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
          </form>
        </Card>

        {/* Subscription Card */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-accent" />
                <h2 className="text-base font-semibold text-ink">Subscription Plan</h2>
              </div>
              <Badge tone={planTier === "premium" ? "accent" : "neutral"}>
                {planTier === "premium" ? "Premium Active" : "Free Tier"}
              </Badge>
            </div>

            <p className="mt-3 text-sm text-ink-muted">
              {planTier === "premium"
                ? `Your Premium subscription is ${subscription?.status ?? "active"} with full access to PDF Q&A, higher AI limits, and advanced analytics.`
                : "You are currently on the Free plan. Upgrade to unlock PDF Question Answering, higher AI usage limits, and advanced analytics."}
            </p>

            <ul className="mt-4 space-y-2 text-xs text-ink/90">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-accent" />
                Server-verified billing via Stripe webhooks
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-accent" />
                PDF Upload &amp; Page-Cited Question Answering
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-accent" />
                Expanded Monthly AI Notes, Quizzes &amp; Study Plans
              </li>
            </ul>
          </div>

          <div className="mt-6">
            {billingError ? (
              <p className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {billingError}
              </p>
            ) : null}

            {planTier === "free" ? (
              <Button
                onClick={() => void handleUpgrade()}
                loading={upgrading}
                className="w-full"
              >
                <Sparkles className="h-4 w-4" />
                Upgrade to Premium
              </Button>
            ) : (
              <p className="text-xs text-emerald-300">
                Premium benefits are active on your account.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
