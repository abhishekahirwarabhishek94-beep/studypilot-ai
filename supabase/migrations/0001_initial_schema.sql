-- StudyPilot AI v1.0.0 — Initial Database Schema & RLS Policies
-- All 10 required tables + private Storage bucket + auth provisioning trigger

create extension if not exists "pgcrypto";

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ==========================================
-- 1. profiles
-- ==========================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  learner_type text check (learner_type in ('school', 'college', 'competitive_exam', 'self_learner')) default 'college',
  daily_study_goal_minutes integer not null default 120 check (daily_study_goal_minutes between 15 and 720),
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ==========================================
-- 2. study_plans
-- ==========================================
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text not null,
  plan_type text not null check (plan_type in ('daily', 'weekly', 'exam_prep')),
  exam_date date,
  start_date date not null default current_date,
  end_date date,
  daily_hours numeric(4,2) check (daily_hours > 0 and daily_hours <= 16),
  ai_generated boolean not null default false,
  status text not null check (status in ('active', 'completed', 'archived')) default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_study_plans_user_status on public.study_plans(user_id, status);

create trigger trg_study_plans_updated_at
before update on public.study_plans
for each row execute function public.set_updated_at();

-- ==========================================
-- 3. study_tasks
-- ==========================================
create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid references public.study_plans(id) on delete cascade,
  title text not null,
  description text,
  subject text,
  scheduled_date date not null,
  scheduled_start_time time,
  duration_minutes integer not null default 45 check (duration_minutes between 5 and 480),
  actual_minutes_spent integer not null default 0 check (actual_minutes_spent >= 0),
  priority text not null check (priority in ('low', 'medium', 'high')) default 'medium',
  status text not null check (status in ('pending', 'in_progress', 'completed')) default 'pending',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_study_tasks_user_date on public.study_tasks(user_id, scheduled_date);
create index if not exists idx_study_tasks_plan on public.study_tasks(plan_id);

create trigger trg_study_tasks_updated_at
before update on public.study_tasks
for each row execute function public.set_updated_at();

-- ==========================================
-- 4. notes
-- ==========================================
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text not null,
  topic text not null,
  note_style text not null check (note_style in ('short', 'detailed', 'important_points', 'revision_summary', 'comprehensive')),
  short_notes text,
  detailed_notes text,
  important_points jsonb not null default '[]'::jsonb,
  revision_summary text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notes_user_created on public.notes(user_id, created_at desc);

create trigger trg_notes_updated_at
before update on public.notes
for each row execute function public.set_updated_at();

-- ==========================================
-- 5. documents
-- ==========================================
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  file_size_bytes integer not null check (file_size_bytes > 0),
  mime_type text not null default 'application/pdf',
  page_count integer not null check (page_count > 0),
  extracted_pages jsonb not null default '[]'::jsonb,
  extraction_status text not null check (extraction_status in ('processing', 'ready', 'failed')) default 'processing',
  created_at timestamptz not null default now()
);

create index if not exists idx_documents_user_created on public.documents(user_id, created_at desc);

-- ==========================================
-- 6. quizzes
-- ==========================================
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text,
  topic text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  source_note_id uuid references public.notes(id) on delete set null,
  source_document_id uuid references public.documents(id) on delete set null,
  question_count integer not null check (question_count between 1 and 50),
  created_at timestamptz not null default now()
);

create index if not exists idx_quizzes_user_created on public.quizzes(user_id, created_at desc);

-- ==========================================
-- 7. questions
-- ==========================================
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  question_order integer not null,
  question_text text not null,
  options jsonb not null,
  correct_option_index integer not null check (correct_option_index between 0 and 3),
  explanation text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_questions_quiz_order on public.questions(quiz_id, question_order);

-- ==========================================
-- 8. quiz_attempts
-- ==========================================
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions > 0),
  percentage numeric(5,2) not null check (percentage >= 0 and percentage <= 100),
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  completed_at timestamptz not null default now()
);

create index if not exists idx_quiz_attempts_user_completed on public.quiz_attempts(user_id, completed_at desc);

-- ==========================================
-- 9. subscriptions
-- ==========================================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan_tier text not null check (plan_tier in ('free', 'premium')) default 'free',
  status text not null check (status in ('active', 'trialing', 'past_due', 'canceled', 'incomplete')) default 'active',
  payment_provider text check (payment_provider in ('stripe', 'razorpay', 'manual')),
  provider_customer_id text,
  provider_subscription_id text unique,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_subscriptions_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

-- ==========================================
-- 10. usage_logs
-- ==========================================
create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (feature in ('study_planner', 'notes_generator', 'pdf_qa', 'quiz_generator')),
  model_used text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  status text not null check (status in ('success', 'rate_limited', 'error')) default 'success',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_usage_logs_user_feature_time on public.usage_logs(user_id, feature, created_at desc);

-- ==========================================
-- Row Level Security (All 10 Tables)
-- ==========================================
alter table public.profiles enable row level security;
alter table public.study_plans enable row level security;
alter table public.study_tasks enable row level security;
alter table public.notes enable row level security;
alter table public.documents enable row level security;
alter table public.quizzes enable row level security;
alter table public.questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_logs enable row level security;

-- profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- study_plans policies
create policy "Users manage own study plans"
  on public.study_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- study_tasks policies
create policy "Users manage own study tasks"
  on public.study_tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- notes policies
create policy "Users manage own notes"
  on public.notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- documents policies
create policy "Users manage own documents"
  on public.documents for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- quizzes policies
create policy "Users manage own quizzes"
  on public.quizzes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- questions policies (scoped to user and owned quiz)
create policy "Users manage own questions"
  on public.questions for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.user_id = auth.uid()
    )
  );

-- quiz_attempts policies
create policy "Users manage own quiz attempts"
  on public.quiz_attempts for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.user_id = auth.uid()
    )
  );

-- subscriptions policies (read-only to clients; writes strictly via service role)
create policy "Users can view own subscription"
  on public.subscriptions for select
  using (auth.uid() = user_id);

-- usage_logs policies (read-only to clients; writes strictly via service role)
create policy "Users can view own usage logs"
  on public.usage_logs for select
  using (auth.uid() = user_id);

-- ==========================================
-- Auth Trigger: Provision profile & free tier on signup
-- ==========================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.subscriptions (user_id, plan_tier, status)
  values (new.id, 'free', 'active')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ==========================================
-- Private Storage Bucket for PDFs
-- ==========================================
insert into storage.buckets (id, name, public)
values ('user-pdfs', 'user-pdfs', false)
on conflict (id) do nothing;

create policy "Users can upload own PDFs"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'user-pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can read own PDFs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'user-pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own PDFs"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'user-pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
