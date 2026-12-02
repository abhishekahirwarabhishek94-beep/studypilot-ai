"use client";

import { useEffect, useState } from "react";
import { BrainCircuit, CheckCircle2, Sparkles, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { Quiz, QuizAttempt, QuizDifficulty } from "@/types/database";

interface ClientQuestion {
  id: string;
  quiz_id: string;
  question_order: number;
  question_text: string;
  options: string[];
}

interface BreakdownItem {
  questionId: string;
  questionText: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);

  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("medium");
  const [questionCount, setQuestionCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState<number>(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    attempt: QuizAttempt;
    breakdown: BreakdownItem[];
  } | null>(null);

  async function loadQuizzes() {
    const res = await fetch("/api/quizzes");
    if (res.ok) {
      const json = (await res.json()) as {
        quizzes: Quiz[];
        attempts: QuizAttempt[];
      };
      setQuizzes(json.quizzes);
      setAttempts(json.attempts);
    }
  }

  useEffect(() => {
    void loadQuizzes();
  }, []);

  async function handleGenerateQuiz(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    setResult(null);

    const res = await fetch("/api/quizzes/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject,
        topic,
        difficulty,
        question_count: Number(questionCount),
      }),
    });

    const json = (await res.json()) as {
      quiz?: Quiz;
      questions?: ClientQuestion[];
      error?: string;
    };

    if (!res.ok || !json.quiz || !json.questions) {
      setError(json.error ?? "Failed to generate quiz.");
      setGenerating(false);
      return;
    }

    setActiveQuiz(json.quiz);
    setQuestions(json.questions);
    setAnswers({});
    setStartedAt(Date.now());
    setSubject("");
    setTopic("");
    setGenerating(false);
    await loadQuizzes();
  }

  async function startExistingQuiz(quizId: string) {
    setResult(null);
    const res = await fetch(`/api/quizzes/${quizId}`);
    if (res.ok) {
      const json = (await res.json()) as {
        quiz: Quiz;
        questions: ClientQuestion[];
      };
      setActiveQuiz(json.quiz);
      setQuestions(json.questions);
      setAnswers({});
      setStartedAt(Date.now());
    }
  }

  async function handleSubmitQuiz() {
    if (!activeQuiz) return;
    setSubmitting(true);

    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startedAt) / 1000)
    );

    const res = await fetch(`/api/quizzes/${activeQuiz.id}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        answers,
        time_spent_seconds: elapsedSeconds,
      }),
    });

    if (res.ok) {
      const json = (await res.json()) as {
        attempt: QuizAttempt;
        breakdown: BreakdownItem[];
      };
      setResult(json);
      await loadQuizzes();
    }
    setSubmitting(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">AI Quiz Generator</h1>
        <p className="text-sm text-ink-muted">
          Generate adaptive MCQs by difficulty, evaluate instantly, and review explanations.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Generator & History */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <h2 className="text-base font-semibold text-ink">Create New Quiz</h2>
            </div>

            <form onSubmit={handleGenerateQuiz} className="mt-4 space-y-3">
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject (e.g., Operating Systems)"
                className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
              <input
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic (e.g., Virtual Memory & Paging)"
                className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as QuizDifficulty)}
                  className="rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
                <input
                  type="number"
                  min={3}
                  max={25}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              {error ? (
                <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </p>
              ) : null}

              <Button type="submit" loading={generating} className="w-full">
                <Sparkles className="h-4 w-4" />
                Generate MCQs
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="text-sm font-semibold text-ink">
              Quiz History ({attempts.length})
            </h2>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {quizzes.length === 0 ? (
                <p className="py-4 text-center text-xs text-ink-muted">
                  No quizzes generated yet.
                </p>
              ) : (
                quizzes.map((q) => {
                  const latestAttempt = attempts.find((a) => a.quiz_id === q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => void startExistingQuiz(q.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-primary/60 p-3 text-left transition hover:border-accent/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {q.title}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {q.difficulty} • {q.question_count} Qs
                        </p>
                      </div>
                      {latestAttempt ? (
                        <Badge tone="success">
                          {Math.round(Number(latestAttempt.percentage))}%
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Retake</Badge>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </Card>
        </div>

        {/* Right: Active Quiz Runner / Results */}
        <Card className="lg:col-span-8">
          {result ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/10 p-5">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-violet-300">
                    Evaluation Complete
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-ink">
                    Score: {result.attempt.score} / {result.attempt.total_questions} (
                    {Math.round(Number(result.attempt.percentage))}%)
                  </h2>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setResult(null);
                    setAnswers({});
                    setStartedAt(Date.now());
                  }}
                >
                  Retake Quiz
                </Button>
              </div>

              <div className="space-y-4">
                {result.breakdown.map((item, idx) => (
                  <div
                    key={item.questionId}
                    className="rounded-xl border border-white/[0.08] bg-primary/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-ink">
                        {idx + 1}. {item.questionText}
                      </p>
                      {item.isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-red-400" />
                      )}
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {item.options.map((opt, optIdx) => {
                        const isCorrect = optIdx === item.correctIndex;
                        const isSelected = optIdx === item.selectedIndex;
                        return (
                          <div
                            key={optIdx}
                            className={`rounded-lg border px-3 py-2 text-xs ${
                              isCorrect
                                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                                : isSelected
                                ? "border-red-500/50 bg-red-500/15 text-red-200"
                                : "border-white/[0.06] bg-secondary/50 text-ink-muted"
                            }`}
                          >
                            {opt}
                          </div>
                        );
                      })}
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                      <span className="font-semibold text-violet-300">Explanation: </span>
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : activeQuiz && questions.length > 0 ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div>
                  <Badge tone="accent">{activeQuiz.difficulty}</Badge>
                  <h2 className="mt-2 text-xl font-bold text-ink">{activeQuiz.title}</h2>
                </div>
                <span className="text-xs text-ink-muted">
                  {Object.keys(answers).length} / {questions.length} answered
                </span>
              </div>

              <div className="space-y-4">
                {questions.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-white/[0.08] bg-primary/60 p-4"
                  >
                    <p className="text-sm font-medium text-ink">
                      {q.question_order}. {q.question_text}
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt, idx) => {
                        const chosen = answers[q.id] === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: idx }))
                            }
                            className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                              chosen
                                ? "border-accent bg-accent/20 text-ink"
                                : "border-white/10 bg-secondary/60 text-ink-muted hover:border-white/25 hover:text-ink"
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <Button
                onClick={() => void handleSubmitQuiz()}
                loading={submitting}
                disabled={Object.keys(answers).length < questions.length}
                className="w-full"
              >
                Submit &amp; Evaluate Answers
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <BrainCircuit className="h-10 w-10 text-ink-subtle" />
              <p className="mt-3 text-sm text-ink-muted">
                Generate a new quiz or select one from your history to start practicing.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
