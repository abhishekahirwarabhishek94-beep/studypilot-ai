"use client";

import { useEffect, useState } from "react";
import { FileText, Send, Trash2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { UpgradeGate } from "@/components/ui/UpgradeGate";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import type { PlanTier } from "@/types/database";

interface DocSummary {
  id: string;
  file_name: string;
  file_size_bytes: number;
  page_count: number;
  extraction_status: string;
  created_at: string;
}

interface QaTurn {
  id: string;
  question: string;
  answer: string;
  grounded: boolean;
  citations: Array<{ page: number; quote: string }>;
}

export default function PdfQaPage() {
  const [planTier, setPlanTier] = useState<PlanTier | null>(null);
  const [docs, setDocs] = useState<DocSummary[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [history, setHistory] = useState<QaTurn[]>([]);

  async function loadDocs() {
    const res = await fetch("/api/documents");
    if (res.ok) {
      const json = (await res.json()) as {
        documents: DocSummary[];
        planTier: PlanTier;
      };
      setPlanTier(json.planTier);
      setDocs(json.documents);
      if (!selectedDocId && json.documents.length > 0) {
        setSelectedDocId(json.documents[0].id);
      }
    }
  }

  useEffect(() => {
    void loadDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/documents/upload", {
      method: "POST",
      body: formData,
    });

    const json = (await res.json()) as { document?: DocSummary; error?: string };
    if (!res.ok || !json.document) {
      setUploadError(json.error ?? "PDF upload failed.");
      setUploading(false);
      return;
    }

    setDocs((prev) => [json.document!, ...prev]);
    setSelectedDocId(json.document.id);
    setHistory([]);
    setUploading(false);
    e.target.value = "";
  }

  async function handleDeleteDoc(id: string) {
    await fetch(`/api/documents/${id}`, { method: "DELETE" });
    setDocs((prev) => prev.filter((d) => d.id !== id));
    if (selectedDocId === id) {
      setSelectedDocId(null);
      setHistory([]);
    }
  }

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDocId || !question.trim()) return;

    setAsking(true);
    setAskError(null);

    const res = await fetch(`/api/documents/${selectedDocId}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: question.trim() }),
    });

    const json = (await res.json()) as {
      answer?: string;
      grounded?: boolean;
      citations?: Array<{ page: number; quote: string }>;
      error?: string;
    };

    if (!res.ok || !json.answer) {
      setAskError(json.error ?? "Failed to answer question.");
      setAsking(false);
      return;
    }

    setHistory((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        question: question.trim(),
        answer: json.answer!,
        grounded: json.grounded ?? true,
        citations: json.citations ?? [],
      },
    ]);
    setQuestion("");
    setAsking(false);
  }

  if (planTier === null) {
    return <div className="h-48 animate-pulse rounded-2xl bg-secondary" />;
  }

  if (planTier !== "premium") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">PDF Question Answering</h1>
          <p className="text-sm text-ink-muted">
            Upload study PDFs, extract page-indexed text, and get AI answers with page citations.
          </p>
        </div>
        <UpgradeGate
          title="Unlock PDF Question Answering with Premium"
          description="Upload textbooks, research papers, and lecture slides (up to 10 MB / 50 pages) and ask Gemini AI questions grounded with exact page numbers."
        />
      </div>
    );
  }

  const selectedDoc = docs.find((d) => d.id === selectedDocId) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">PDF Question Answering</h1>
        <p className="text-sm text-ink-muted">
          Upload PDFs (max 10 MB, 50 pages) and ask questions with verified page citations.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-accent/40 bg-primary/60 p-6 text-center transition hover:border-accent">
              <UploadCloud className="h-8 w-8 text-accent" />
              <span className="mt-2 text-sm font-medium text-ink">
                {uploading ? "Validating & extracting PDF..." : "Upload PDF Document"}
              </span>
              <span className="mt-1 text-xs text-ink-muted">
                PDF only • Max 10 MB • Max 50 pages
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={uploading}
                onChange={(e) => void handleFileUpload(e)}
                className="hidden"
              />
            </label>
            {uploadError ? (
              <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {uploadError}
              </p>
            ) : null}
          </Card>

          <Card>
            <h2 className="text-sm font-semibold text-ink">Your PDFs ({docs.length})</h2>
            <div className="mt-3 space-y-2">
              {docs.length === 0 ? (
                <p className="py-4 text-center text-xs text-ink-muted">
                  No PDFs uploaded yet.
                </p>
              ) : (
                docs.map((doc) => (
                  <div
                    key={doc.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition ${
                      selectedDocId === doc.id
                        ? "border-accent/50 bg-accent/10"
                        : "border-white/[0.06] bg-primary/60"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDocId(doc.id);
                        setHistory([]);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-medium text-ink">
                        {doc.file_name}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {doc.page_count} pages •{" "}
                        {(doc.file_size_bytes / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteDoc(doc.id)}
                      className="rounded-lg p-1.5 text-ink-subtle hover:bg-red-500/15 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <Card className="flex min-h-[500px] flex-col justify-between lg:col-span-8">
          {selectedDoc ? (
            <>
              <div>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-accent" />
                    <span className="text-sm font-semibold text-ink">
                      {selectedDoc.file_name}
                    </span>
                  </div>
                  <Badge tone="accent">{selectedDoc.page_count} pages indexed</Badge>
                </div>

                <div className="mt-4 max-h-[380px] space-y-4 overflow-y-auto pr-1">
                  {history.length === 0 ? (
                    <p className="py-12 text-center text-sm text-ink-muted">
                      Ask a question about <strong className="text-ink">{selectedDoc.file_name}</strong> below.
                    </p>
                  ) : (
                    history.map((turn) => (
                      <div key={turn.id} className="space-y-2.5">
                        <div className="rounded-xl bg-accent/15 px-4 py-2.5 text-sm text-ink">
                          {turn.question}
                        </div>
                        <div className="rounded-xl border border-white/[0.08] bg-primary/70 p-4">
                          <MarkdownContent content={turn.answer} />
                          {turn.citations.length > 0 ? (
                            <div className="mt-3 space-y-1.5 border-t border-white/[0.08] pt-3">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                Page References
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {turn.citations.map((c, idx) => (
                                  <span
                                    key={idx}
                                    title={c.quote}
                                    className="rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs text-violet-200"
                                  >
                                    Page {c.page}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form onSubmit={handleAsk} className="mt-4 space-y-2 border-t border-white/[0.08] pt-4">
                {askError ? (
                  <p className="text-xs text-red-300">{askError}</p>
                ) : null}
                <div className="flex gap-2">
                  <input
                    required
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask anything from this PDF..."
                    className="flex-1 rounded-xl border border-white/10 bg-primary px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <Button type="submit" loading={asking}>
                    <Send className="h-4 w-4" />
                    Ask
                  </Button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-20 text-center">
              <FileText className="h-10 w-10 text-ink-subtle" />
              <p className="mt-3 text-sm text-ink-muted">
                Upload or select a PDF document to start asking questions.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
