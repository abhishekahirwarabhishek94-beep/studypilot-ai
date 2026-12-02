"use client";

import { useEffect, useState } from "react";
import { BookOpen, Copy, Search, Sparkles, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import type { Note, NoteStyle } from "@/types/database";

type NoteTab = "short_notes" | "detailed_notes" | "important_points" | "revision_summary";

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selected, setSelected] = useState<Note | null>(null);
  const [activeTab, setActiveTab] = useState<NoteTab>("detailed_notes");
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [noteStyle, setNoteStyle] = useState<NoteStyle>("comprehensive");
  const [context, setContext] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadNotes() {
    const res = await fetch("/api/notes");
    if (res.ok) {
      const json = (await res.json()) as { notes: Note[] };
      setNotes(json.notes);
      if (!selected && json.notes.length > 0) {
        setSelected(json.notes[0]);
      }
    }
  }

  useEffect(() => {
    void loadNotes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError(null);

    const res = await fetch("/api/notes/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject,
        topic,
        note_style: noteStyle,
        context: context || undefined,
      }),
    });

    const json = (await res.json()) as { note?: Note; error?: string };
    if (!res.ok || !json.note) {
      setError(json.error ?? "Failed to generate notes.");
      setGenerating(false);
      return;
    }

    setNotes((prev) => [json.note!, ...prev]);
    setSelected(json.note);
    setSubject("");
    setTopic("");
    setContext("");
    setGenerating(false);
  }

  async function toggleFavorite(note: Note) {
    const res = await fetch(`/api/notes/${note.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_favorite: !note.is_favorite }),
    });
    if (res.ok) {
      const json = (await res.json()) as { note: Note };
      setNotes((prev) => prev.map((n) => (n.id === note.id ? json.note : n)));
      if (selected?.id === note.id) setSelected(json.note);
    }
  }

  async function deleteNote(id: string) {
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (selected?.id === id) setSelected(null);
  }

  function copySelected() {
    if (!selected) return;
    const text = [
      `# ${selected.title}`,
      `## Short Notes\n${selected.short_notes ?? ""}`,
      `## Detailed Notes\n${selected.detailed_notes ?? ""}`,
      `## Important Points\n${selected.important_points.map((p) => `- ${p}`).join("\n")}`,
      `## Revision Summary\n${selected.revision_summary ?? ""}`,
    ].join("\n\n");
    void navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.subject.toLowerCase().includes(search.toLowerCase()) ||
      n.topic.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">AI Notes Generator</h1>
        <p className="text-sm text-ink-muted">
          Generate short notes, detailed explanations, key points, and revision summaries.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Generator & Saved List */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <h2 className="text-base font-semibold text-ink">Create Study Notes</h2>
            </div>

            <form onSubmit={handleGenerate} className="mt-4 space-y-3">
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject (e.g., Microeconomics)"
                className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
              <input
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic (e.g., Price Elasticity of Demand)"
                className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
              <select
                value={noteStyle}
                onChange={(e) => setNoteStyle(e.target.value as NoteStyle)}
                className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="comprehensive">All Formats (Recommended)</option>
                <option value="short">Short Notes Focus</option>
                <option value="detailed">Detailed Notes Focus</option>
                <option value="important_points">Important Points Focus</option>
                <option value="revision_summary">Revision Summary Focus</option>
              </select>
              <textarea
                rows={3}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Optional level or exam focus (e.g., AP / University / JEE)"
                className="w-full rounded-xl border border-white/10 bg-primary px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />

              {error ? (
                <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </p>
              ) : null}

              <Button type="submit" loading={generating} className="w-full">
                <Sparkles className="h-4 w-4" />
                Generate Notes
              </Button>
            </form>
          </Card>

          <Card>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-subtle" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved notes..."
                className="w-full rounded-xl border border-white/10 bg-primary py-2 pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
              {filteredNotes.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  No saved notes yet.
                </p>
              ) : (
                filteredNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelected(note)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      selected?.id === note.id
                        ? "border-accent/50 bg-accent/10"
                        : "border-white/[0.06] bg-primary/60 hover:border-white/15"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-ink">
                        {note.title}
                      </p>
                      {note.is_favorite ? (
                        <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">{note.subject}</p>
                  </button>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Right: Reader */}
        <Card className="lg:col-span-8">
          {selected ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div>
                  <Badge tone="accent">{selected.subject}</Badge>
                  <h2 className="mt-2 text-xl font-bold text-ink">{selected.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void toggleFavorite(selected)}
                  >
                    <Star
                      className={`h-4 w-4 ${
                        selected.is_favorite ? "fill-amber-400 text-amber-400" : ""
                      }`}
                    />
                  </Button>
                  <Button variant="secondary" size="sm" onClick={copySelected}>
                    <Copy className="h-4 w-4" />
                    {copied ? "Copied" : "Copy"}
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => void deleteNote(selected.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["detailed_notes", "Detailed Notes"],
                    ["short_notes", "Short Notes"],
                    ["important_points", "Important Points"],
                    ["revision_summary", "Revision Summary"],
                  ] as const
                ).map(([tabKey, label]) => (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setActiveTab(tabKey)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                      activeTab === tabKey
                        ? "bg-accent text-ink"
                        : "bg-primary text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-primary/50 p-5">
                {activeTab === "important_points" ? (
                  <ul className="space-y-2.5">
                    {selected.important_points.map((pt, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-sm text-ink/90"
                      >
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <MarkdownContent
                    content={selected[activeTab] || "No content available for this section."}
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <BookOpen className="h-10 w-10 text-ink-subtle" />
              <p className="mt-3 text-sm text-ink-muted">
                Generate your first AI study note or select one from your library.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
