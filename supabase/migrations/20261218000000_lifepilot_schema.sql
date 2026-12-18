-- LIFEPILOT Initial PostgreSQL Schema & Row Level Security
-- Compatible with Supabase Postgres 15+

create extension if not exists "pgcrypto";

-- 1. users (mirrors auth.users profile metadata)
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  focus_area text not null default '',
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  default_criteria_preset text not null default 'balanced'
    check (default_criteria_preset in ('balanced', 'budget-focused', 'speed-focused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. problems
create table if not exists public.problems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null check (char_length(title) between 4 and 200),
  description text not null,
  desired_outcome text not null,
  category text not null default 'General',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'understand'
    check (status in ('understand', 'analyze', 'explore', 'decide', 'execute', 'improve')),
  components jsonb not null default '[]'::jsonb,
  missing_information jsonb not null default '[]'::jsonb,
  selected_solution_id uuid null,
  decision_rationale text not null default '',
  decided_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_problems_user_status on public.problems (user_id, status);
create index if not exists idx_problems_user_updated on public.problems (user_id, updated_at desc);

-- 3. problem_constraints
create table if not exists public.problem_constraints (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  label text not null,
  category text not null check (category in ('budget', 'time', 'resource', 'personal', 'external')),
  severity text not null default 'hard' check (severity in ('soft', 'hard')),
  created_at timestamptz not null default now()
);
create index if not exists idx_constraints_problem on public.problem_constraints (problem_id);

-- 4. solutions
create table if not exists public.solutions (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  summary text not null default '',
  advantages jsonb not null default '[]'::jsonb,
  disadvantages jsonb not null default '[]'::jsonb,
  requirements jsonb not null default '[]'::jsonb,
  limitations jsonb not null default '[]'::jsonb,
  estimated_effort text not null default 'medium' check (estimated_effort in ('low', 'medium', 'high')),
  estimated_cost text not null default 'Not estimated',
  source text not null default 'user' check (source in ('user', 'template', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_solutions_problem on public.solutions (problem_id);

alter table public.problems
  add constraint fk_problems_selected_solution
  foreign key (selected_solution_id) references public.solutions (id) on delete set null;

-- 5. decision_criteria
create table if not exists public.decision_criteria (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  description text not null default '',
  weight numeric(5, 2) not null check (weight >= 0 and weight <= 100),
  created_at timestamptz not null default now()
);
create index if not exists idx_criteria_problem on public.decision_criteria (problem_id);

-- 6. decision_scores
create table if not exists public.decision_scores (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  solution_id uuid not null references public.solutions (id) on delete cascade,
  criterion_id uuid not null references public.decision_criteria (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  score numeric(4, 2) not null check (score >= 0 and score <= 10),
  notes text not null default '',
  updated_at timestamptz not null default now(),
  unique (solution_id, criterion_id)
);
create index if not exists idx_scores_problem on public.decision_scores (problem_id);

-- 7. action_plans
create table if not exists public.action_plans (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  solution_id uuid null references public.solutions (id) on delete set null,
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  objective text not null default '',
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  target_date date null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_plans_user_status on public.action_plans (user_id, status);

-- 8. milestones
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.action_plans (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  due_date date null,
  order_index integer not null default 1,
  created_at timestamptz not null default now()
);
create index if not exists idx_milestones_plan on public.milestones (plan_id);

-- 9. tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.action_plans (id) on delete cascade,
  milestone_id uuid null references public.milestones (id) on delete set null,
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  notes text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  due_date date null,
  completed boolean not null default false,
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_tasks_plan on public.tasks (plan_id);
create index if not exists idx_tasks_user_due on public.tasks (user_id, due_date);

-- 10. outcomes
create table if not exists public.outcomes (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  plan_id uuid null references public.action_plans (id) on delete set null,
  user_id uuid not null references public.users (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  result_summary text not null,
  lessons_learned text not null,
  next_improvement text not null default '',
  recorded_at timestamptz not null default now(),
  unique (problem_id, user_id)
);
create index if not exists idx_outcomes_user on public.outcomes (user_id, recorded_at desc);

-- ============================================================
-- Row Level Security (strict private user isolation)
-- ============================================================
alter table public.users enable row level security;
alter table public.problems enable row level security;
alter table public.problem_constraints enable row level security;
alter table public.solutions enable row level security;
alter table public.decision_criteria enable row level security;
alter table public.decision_scores enable row level security;
alter table public.action_plans enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.outcomes enable row level security;

create policy "users_select_own" on public.users for select using (auth.uid() = id);
create policy "users_insert_own" on public.users for insert with check (auth.uid() = id);
create policy "users_update_own" on public.users for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "problems_own" on public.problems for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "constraints_own" on public.problem_constraints for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "solutions_own" on public.solutions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "criteria_own" on public.decision_criteria for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "scores_own" on public.decision_scores for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "plans_own" on public.action_plans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "milestones_own" on public.milestones for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tasks_own" on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "outcomes_own" on public.outcomes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
