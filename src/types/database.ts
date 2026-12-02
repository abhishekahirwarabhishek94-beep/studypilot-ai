export type LearnerType = "school" | "college" | "competitive_exam" | "self_learner";
export type PlanTier = "free" | "premium";
export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled"
  | "incomplete";

export type StudyPlanType = "daily" | "weekly" | "exam_prep";
export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "pending" | "in_progress" | "completed";
export type NoteStyle =
  | "short"
  | "detailed"
  | "important_points"
  | "revision_summary"
  | "comprehensive";
export type QuizDifficulty = "easy" | "medium" | "hard";
export type AIFeature =
  | "study_planner"
  | "notes_generator"
  | "pdf_qa"
  | "quiz_generator";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  learner_type: LearnerType;
  daily_study_goal_minutes: number;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface StudyPlan {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  plan_type: StudyPlanType;
  exam_date: string | null;
  start_date: string;
  end_date: string | null;
  daily_hours: number | null;
  ai_generated: boolean;
  status: "active" | "completed" | "archived";
  created_at: string;
  updated_at: string;
}

export interface StudyTask {
  id: string;
  user_id: string;
  plan_id: string | null;
  title: string;
  description: string | null;
  subject: string | null;
  scheduled_date: string;
  scheduled_start_time: string | null;
  duration_minutes: number;
  actual_minutes_spent: number;
  priority: TaskPriority;
  status: TaskStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  topic: string;
  note_style: NoteStyle;
  short_notes: string | null;
  detailed_notes: string | null;
  important_points: string[];
  revision_summary: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface ExtractedPage {
  page: number;
  text: string;
}

export interface DocumentRecord {
  id: string;
  user_id: string;
  file_name: string;
  storage_path: string;
  file_size_bytes: number;
  mime_type: string;
  page_count: number;
  extracted_pages: ExtractedPage[];
  extraction_status: "processing" | "ready" | "failed";
  created_at: string;
}

export interface Quiz {
  id: string;
  user_id: string;
  title: string;
  subject: string | null;
  topic: string;
  difficulty: QuizDifficulty;
  source_note_id: string | null;
  source_document_id: string | null;
  question_count: number;
  created_at: string;
}

export interface Question {
  id: string;
  quiz_id: string;
  user_id: string;
  question_order: number;
  question_text: string;
  options: string[];
  correct_option_index: number;
  explanation: string;
  created_at: string;
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  user_id: string;
  answers: Record<string, number>;
  score: number;
  total_questions: number;
  percentage: number;
  time_spent_seconds: number;
  completed_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan_tier: PlanTier;
  status: SubscriptionStatus;
  payment_provider: "stripe" | "razorpay" | "manual" | null;
  provider_customer_id: string | null;
  provider_subscription_id: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
}

export interface UsageLog {
  id: string;
  user_id: string;
  feature: AIFeature;
  model_used: string;
  input_tokens: number;
  output_tokens: number;
  status: "success" | "rate_limited" | "error";
  metadata: Record<string, unknown>;
  created_at: string;
}
