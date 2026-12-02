import { describe, expect, it } from "vitest";
import {
  generateNotesSchema,
  generateQuizSchema,
  generateStudyPlanSchema,
  profileUpdateSchema,
  submitQuizAttemptSchema,
} from "@/lib/validators/schemas";

describe("Input validation schemas", () => {
  it("accepts valid study plan generation payload", () => {
    const parsed = generateStudyPlanSchema.safeParse({
      subject: "Physics",
      plan_type: "exam_prep",
      exam_date: "2026-12-20",
      daily_hours: 3.5,
      syllabus_topics: "Kinematics, Newton's Laws, Thermodynamics",
      learner_level: "intermediate",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects excessive daily_hours or malformed exam_date", () => {
    const parsed = generateStudyPlanSchema.safeParse({
      subject: "Physics",
      plan_type: "daily",
      exam_date: "20-12-2026",
      daily_hours: 30,
      syllabus_topics: "Kinematics",
    });
    expect(parsed.success).toBe(false);
  });

  it("validates quiz difficulty and option bounds", () => {
    const okQuiz = generateQuizSchema.safeParse({
      subject: "Biology",
      topic: "Cell Division",
      difficulty: "hard",
      question_count: 10,
    });
    expect(okQuiz.success).toBe(true);

    const badAttempt = submitQuizAttemptSchema.safeParse({
      answers: { "550e8400-e29b-41d4-a716-446655440000": 9 },
      time_spent_seconds: 60,
    });
    expect(badAttempt.success).toBe(false);
  });

  it("rejects out-of-range daily study goals", () => {
    expect(
      profileUpdateSchema.safeParse({ daily_study_goal_minutes: 5 }).success
    ).toBe(false);
    expect(
      generateNotesSchema.safeParse({
        subject: "History",
        topic: "Industrial Revolution",
        note_style: "revision_summary",
      }).success
    ).toBe(true);
  });
});
