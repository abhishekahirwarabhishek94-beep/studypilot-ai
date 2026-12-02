import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  Check,
  FileText,
  GraduationCap,
  LineChart,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const features = [
  {
    icon: CalendarDays,
    title: "AI Study Planner",
    description:
      "Generate daily schedules and weekly exam-prep plans tailored to your subjects and available hours.",
  },
  {
    icon: BookOpen,
    title: "AI Notes Generator",
    description:
      "Turn any topic into short notes, detailed guides, key formula points, and quick revision summaries.",
  },
  {
    icon: FileText,
    title: "PDF Question Answering",
    description:
      "Upload textbooks or lecture slides, ask questions, and receive grounded answers with exact page references.",
  },
  {
    icon: BrainCircuit,
    title: "AI Quiz Generator",
    description:
      "Practice with adaptive MCQs across easy, medium, and hard difficulties with instant grading and explanations.",
  },
  {
    icon: LineChart,
    title: "Progress Tracking",
    description:
      "Monitor study hours, task completion streaks, and quiz score improvements with weekly analytics.",
  },
  {
    icon: ShieldCheck,
    title: "Private & Secure",
    description:
      "Row-level data isolation, encrypted auth, and server-side AI orchestration keep your study workspace safe.",
  },
];

const audiences = [
  "School Students",
  "College Students",
  "Competitive Exam Students",
  "Self Learners",
];

const freePlanFeatures = [
  "Basic Study Planner (1 active plan)",
  "Limited AI Notes (5 generations / month)",
  "Limited AI Quizzes (3 generations / month)",
  "Basic Student Dashboard & Task Tracking",
];

const premiumPlanFeatures = [
  "Higher AI Usage Limits across all tools",
  "Advanced AI Study Planner & Exam Prep",
  "Advanced AI Notes & Revision Summaries",
  "PDF Question Answering with Page Citations",
  "Advanced Weekly Learning Analytics",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-primary text-ink">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-primary/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/20 text-violet-300 ring-1 ring-accent/40">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              StudyPilot <span className="text-accent">AI</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-ink-muted md:flex">
            <a href="#features" className="transition hover:text-ink">
              Features
            </a>
            <a href="#pricing" className="transition hover:text-ink">
              Pricing
            </a>
            <Link href="/login" className="transition hover:text-ink">
              Log In
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-ink-muted transition hover:bg-white/5 hover:text-ink md:hidden"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-ink shadow-glow transition hover:bg-accent-hover"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center">
          <div className="h-80 w-[42rem] rounded-full bg-accent/20 blur-[120px]" />
        </div>

        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1 text-xs font-medium text-violet-300">
            <Sparkles className="h-3.5 w-3.5" />
            Your Personal AI Learning Companion
          </div>

          <h1 className="mt-6 text-4xl font-bold tracking-tight text-ink sm:text-6xl">
            Study Smarter. Plan Faster.{" "}
            <span className="bg-gradient-to-r from-violet-400 to-indigo-300 bg-clip-text text-transparent">
              Master Every Exam.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-ink-muted sm:text-lg">
            StudyPilot AI unifies personalized study schedules, instant structured notes,
            page-cited PDF Q&amp;A, and adaptive practice quizzes in one sleek dark
            workspace.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-base font-medium text-ink shadow-glow transition hover:bg-accent-hover sm:w-auto"
            >
              Start Learning Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-secondary px-6 py-3.5 text-base font-medium text-ink transition hover:bg-surface sm:w-auto"
            >
              Open Dashboard
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
            {audiences.map((item) => (
              <span
                key={item}
                className="rounded-full border border-white/10 bg-secondary/80 px-3.5 py-1 text-xs text-ink-muted"
              >
                Built for {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Everything You Need to Accelerate Learning
          </h2>
          <p className="mt-3 text-sm text-ink-muted sm:text-base">
            Powered by Google Gemini AI and backed by real progress analytics.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-white/[0.08] bg-secondary p-6 transition hover:border-accent/40"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-violet-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-ink">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">Simple Freemium Pricing</h2>
          <p className="mt-3 text-sm text-ink-muted sm:text-base">
            Start free today and upgrade to Premium when you need unlimited depth and PDF Q&amp;A.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {/* Free */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-secondary p-7">
            <div>
              <span className="text-sm font-medium text-ink-muted">Free Plan</span>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-4xl font-bold text-ink">$0</span>
                <span className="text-sm text-ink-muted">/ forever</span>
              </div>
              <p className="mt-3 text-sm text-ink-muted">
                Essential study planning, AI notes, and practice quizzes to get started.
              </p>
              <ul className="mt-6 space-y-3">
                {freePlanFeatures.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-ink/90">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href="/register"
              className="mt-8 block rounded-xl border border-white/10 bg-primary px-4 py-3 text-center text-sm font-medium text-ink transition hover:bg-surface"
            >
              Get Started Free
            </Link>
          </div>

          {/* Premium */}
          <div className="flex flex-col justify-between rounded-2xl border border-accent/50 bg-gradient-to-b from-secondary to-accent/10 p-7 shadow-glow">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-violet-300">Premium Plan</span>
                <span className="rounded-full bg-accent/20 px-2.5 py-0.5 text-xs font-medium text-violet-200">
                  Most Popular
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-ink">Pro Access</span>
              </div>
              <p className="mt-3 text-sm text-ink-muted">
                Designed for serious students &amp; exam candidates needing PDF Q&amp;A and deep analytics.
              </p>
              <ul className="mt-6 space-y-3">
                {premiumPlanFeatures.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-ink/90">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href="/register?plan=premium"
              className="mt-8 block rounded-xl bg-accent px-4 py-3 text-center text-sm font-medium text-ink shadow-glow transition hover:bg-accent-hover"
            >
              Start with StudyPilot Premium
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.08] py-8 text-center text-xs text-ink-subtle">
        <p>© {new Date().getFullYear()} StudyPilot AI. Your Personal AI Learning Companion.</p>
      </footer>
    </div>
  );
}
