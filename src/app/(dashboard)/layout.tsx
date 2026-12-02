import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SidebarNav } from "@/components/layout/SidebarNav";
import type { PlanTier } from "@/types/database";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: subscription }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("plan_tier, status")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const isActivePremium =
    subscription?.plan_tier === "premium" &&
    (subscription.status === "active" || subscription.status === "trialing");
  const planTier: PlanTier = isActivePremium ? "premium" : "free";

  return (
    <div className="min-h-screen bg-primary text-ink lg:flex">
      <SidebarNav
        userEmail={profile?.email ?? user.email ?? ""}
        userName={profile?.full_name ?? null}
        planTier={planTier}
      />
      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
