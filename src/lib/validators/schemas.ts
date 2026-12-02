import { z } from "zod";

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1).max(100).optional(),
  learner_type: z
    .enum(["school", "college", "competitive_exam", "self_learner"])
    .optional(),
  daily_study_goal_minutes: z.number().int().min(15).max(720).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
});

export const createStudyPlanSchema = z.object({
  title: z.string().trim().min(2).max(150),
  subject: z.string().trim().min(2).max(100),
  plan_type: z.enum(["daily", "weekly", "exam_prep"]),
  exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  daily_hours: z.number().min(0.5).max(16).optional(),
});

export const generateStudyPlanSchema = z.object({
  subject: z.string().trim().min(2).max(100),
  plan_type: z.enum(["daily", "weekly", "exam_prep"]),
  exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  daily_hours: z.number().min(0.5).max(12),
  syllabus_topics: z.string().trim().min(3).max(2000),
  learner_level: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
});

export const createTaskSchema = z.object({
  plan_id: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).nullable().optional(),
  subject: z.string().trim().max(100).nullable().optional(),
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scheduled_start_time: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/)
    .nullable()
    .optional(),
  duration_minutes: z.number().int().min(5).max(480).default(45),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  duration_minutes: z.number().int().min(5).max(480).optional(),
  actual_minutes_spent: z.number().int().min(0).max(1440).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["pending", "in_progress", "completed"]).optional(),
});

export const generateNotesSchema = z.object({
  subject: z.string().trim().min(2).max(100),
  topic: z.string().trim().min(2).max(300),
  note_style: z.enum([
    "short",
    "detailed",
    "important_points",
    "revision_summary",
    "comprehensive",
  ]),
  context: z.string().trim().max(2000).optional(),
});

export const updateNoteSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  short_notes: z.string().max(10000).nullable().optional(),
  detailed_notes: z.string().max(30000).nullable().optional(),
  revision_summary: z.string().max(10000).nullable().optional(),
  is_favorite: z.boolean().optional(),
});

export const pdfAskSchema = z.object({
  question: z.string().trim().min(3).max(1000),
});

export const generateQuizSchema = z.object({
  subject: z.string().trim().min(2).max(100),
  topic: z.string().trim().min(2).max(300),
  difficulty: z.enum(["easy", "medium", "hard"]),
  question_count: z.number().int().min(3).max(25).default(5),
  source_note_id: z.string().uuid().nullable().optional(),
  source_document_id: z.string().uuid().nullable().optional(),
});

export const submitQuizAttemptSchema = z.object({
  answers: z.record(z.string().uuid(), z.number().int().min(0).max(3)),
  time_spent_seconds: z.number().int().min(0).max(14400).default(0),
});
