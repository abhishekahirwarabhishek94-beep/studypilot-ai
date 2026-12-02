"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="prose prose-invert prose-sm max-w-none prose-headings:text-ink prose-p:text-ink/90 prose-strong:text-ink prose-li:text-ink/90 prose-code:rounded prose-code:bg-primary/80 prose-code:px-1.5 prose-code:py-0.5 prose-code:text-violet-300 prose-pre:border prose-pre:border-white/10 prose-pre:bg-primary/90">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
