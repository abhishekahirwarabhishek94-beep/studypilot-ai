import { z } from "zod";

export const generatedPlanOutputSchema = z.object({
  title: z.string(),
  tasks: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        day_offset: z.number().int().min(0).max(60),
        duration_minutes: z.number().int().min(15).max(360),
        priority: z.enum(["low", "medium", "high"]),
      })
    )
    .min(1)
    .max(40),
});

export const generatedPlanJsonSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    tasks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          day_offset: { type: "integer" },
          duration_minutes: { type: "integer" },
          priority: { type: "string", enum: ["low", "medium", "high"] },
        },
        required: ["title", "description", "day_offset", "duration_minutes", "priority"],
      },
    },
  },
  required: ["title", "tasks"],
};

export const generatedNotesOutputSchema = z.object({
  title: z.string(),
  short_notes: z.string(),
  detailed_notes: z.string(),
  important_points: z.array(z.string()).min(1).max(20),
  revision_summary: z.string(),
});

export const generatedNotesJsonSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    short_notes: { type: "string" },
    detailed_notes: { type: "string" },
    important_points: {
      type: "array",
      items: { type: "string" },
    },
    revision_summary: { type: "string" },
  },
  required: [
    "title",
    "short_notes",
    "detailed_notes",
    "important_points",
    "revision_summary",
  ],
};

export const pdfAnswerOutputSchema = z.object({
  answer: z.string(),
  grounded: z.boolean(),
  citations: z.array(
    z.object({
      page: z.number().int().min(1),
      quote: z.string(),
    })
  ),
});

export const pdfAnswerJsonSchema = {
  type: "object",
  properties: {
    answer: { type: "string" },
    grounded: { type: "boolean" },
    citations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          page: { type: "integer" },
          quote: { type: "string" },
        },
        required: ["page", "quote"],
      },
    },
  },
  required: ["answer", "grounded", "citations"],
};

export const generatedQuizOutputSchema = z.object({
  title: z.string(),
  questions: z
    .array(
      z.object({
        question_text: z.string(),
        options: z.array(z.string()).length(4),
        correct_option_index: z.number().int().min(0).max(3),
        explanation: z.string(),
      })
    )
    .min(1)
    .max(25),
});

export const generatedQuizJsonSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question_text: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          correct_option_index: { type: "integer" },
          explanation: { type: "string" },
        },
        required: [
          "question_text",
          "options",
          "correct_option_index",
          "explanation",
        ],
      },
    },
  },
  required: ["title", "questions"],
};
