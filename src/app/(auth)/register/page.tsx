"use client";

import { useState } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { GoogleOAuthButton } from "@/components/auth/GoogleOAuthButton";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-primary px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/20 text-violet-300 ring-1 ring-accent/40">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold text-ink">
              StudyPilot <span className="text-accent">AI</span>
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-bold text-ink">Create your account</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Start free with AI study plans, notes, and quizzes
          </p>
        </div>

        <Card>
          {success ? (
            <div className="space-y-3 text-center">
              <h2 className="text-lg font-semibold text-emerald-300">
                Check your email to confirm
              </h2>
              <p className="text-sm text-ink-muted">
                We sent a verification link to <span className="text-ink">{email}</span>.
                Click the link to activate your StudyPilot AI account.
              </p>
              <Link
                href="/login"
                className="inline-block text-sm font-medium text-violet-300 hover:underline"
              >
                Return to Login
              </Link>
            </div>
          ) : (
            <>
              <GoogleOAuthButton label="Sign up with Google" />

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-xs text-ink-subtle">OR</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-white/10 bg-primary px-3.5 py-2.5 text-sm text-ink placeholder-ink-subtle focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full rounded-xl border border-white/10 bg-primary px-3.5 py-2.5 text-sm text-ink placeholder-ink-subtle focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                    Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-primary px-3.5 py-2.5 text-sm text-ink placeholder-ink-subtle focus:border-accent focus:outline-none"
                  />
                </div>

                {error ? (
                  <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {error}
                  </p>
                ) : null}

                <Button type="submit" loading={loading} className="w-full">
                  Create Free Account
                </Button>
              </form>
            </>
          )}
        </Card>

        <p className="text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-violet-300 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
