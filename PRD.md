# PRD — Smart Project & Task Collaboration System

> **Status:** Draft v1.0  
> **Stack:** Next.js 15 · TypeScript · Supabase · shadcn/ui · Tailwind CSS  
> **Target:** Solo dev / small team build · Deployed on Vercel

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack Decision](#2-tech-stack-decision)
3. [Theme & Design System](#3-theme--design-system)
4. [Information Architecture](#4-information-architecture)
5. [Database Schema](#5-database-schema)
6. [Authentication & RBAC](#6-authentication--rbac)
7. [Feature Modules](#7-feature-modules)
8. [API Routes](#8-api-routes)
9. [Validation Rules](#9-validation-rules)
10. [Page-by-Page Breakdown](#10-page-by-page-breakdown)
11. [Environment Variables](#11-environment-variables)
12. [Project Folder Structure](#12-project-folder-structure)
13. [Build Phases](#13-build-phases)

---

## 1. Project Overview

A full-stack team collaboration platform where authenticated users can manage projects, tasks, team members, and track progress — with role-based permissions controlling what each user can do.

**Core value:** One dashboard to create projects, assign tasks with priority/deadline, monitor workload across team members, and never miss a deadline.

**Assessment requirements covered:**
- Auth (signup/login/demo login) with RBAC (Admin / Project Manager / Team Member)
- Full CRUD for Projects and Tasks
- Task conflict validation (duplicates, past dates, completed re-assignment)
- Team collaboration + workload summary
- Dashboard KPIs + activity log
- Search, filters, sorting, pagination
- Dark/Light mode
- Deployed publicly with GitHub + README

---

## 2. Tech Stack Decision

### Frontend
| Concern | Choice | Reason |
|---|---|---|
| Framework | **Next.js 15 (App Router)** | You already know it; RSC + Server Actions reduces boilerplate |
| Language | **TypeScript** | Type-safe DB queries and form validation |
| UI Library | **shadcn/ui** | Fully customisable, fits the design system below perfectly |
| Styling | **Tailwind CSS v4** | Pairs natively with shadcn |
| Charts | **Recharts** | Lightweight, works great with shadcn card wrappers |
| Forms | **React Hook Form + Zod** | Standard, works well with Server Actions |
| State | **Zustand** (light global state) + React Query (server state) | Simple, no overengineering |
| Icons | **Lucide React** | Already bundled with shadcn |

### Backend
| Concern | Choice | Reason |
|---|---|---|
| Auth | **Supabase Auth** | Email+password, sessions, RLS — zero custom auth code |
| Database | **Supabase (PostgreSQL)** | Relational data fits projects/tasks/members perfectly; RLS enforces RBAC at DB level |
| ORM/Query | **Supabase JS client + typed DB helpers** | Auto-generated types from `supabase gen types` |
| File Storage | **Supabase Storage** | File attachment feature (Section 10) |
| Real-time | **Supabase Realtime** | Activity log live updates (optional stretch) |
| Server logic | **Next.js Server Actions** | No need for separate Express server — keeps codebase in one repo |

> **Why not MongoDB?** This project has strongly relational data (projects → tasks → members → roles). PostgreSQL via Supabase is the right fit. MongoDB would be harder to enforce referential integrity and RLS here.

> **Why not Express?** Server Actions + Supabase is sufficient and faster to ship. Add an Express API layer only if you need a separate mobile backend later.

### Deployment
- **Vercel** — Next.js native, free tier sufficient
- **Supabase** — free tier sufficient for assessment

---
## 4. Information Architecture

```
/                          → Landing / redirect to /dashboard
/login                     → Login page
/signup                    → Signup page

(authenticated routes — layout with sidebar)
/dashboard                 → KPI overview + activity log
/projects                  → Projects list
/projects/new              → Create project
/projects/[id]             → Project detail + task list
/projects/[id]/edit        → Edit project
/tasks                     → All tasks (global view)
/tasks/[id]                → Task detail
/team                      → Team members list + workload
/settings                  → Profile + preferences (dark mode)
```

---

## 5. Database Schema

Run these in the Supabase SQL editor.

```sql
-- ENUMS
create type user_role as enum ('admin', 'project_manager', 'team_member');
create type project_status as enum ('active', 'completed', 'on_hold');
create type task_priority as enum ('high', 'medium', 'low');
create type task_status as enum ('todo', 'in_progress', 'completed');

-- PROFILES (extends Supabase auth.users)
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  email       text not null unique,
  avatar_url  text,
  role        user_role not null default 'team_member',
  created_at  timestamptz default now()
);

-- PROJECTS
create table projects (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  deadline    date,
  status      project_status not null default 'active',
  created_by  uuid references profiles(id) on delete set null,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- PROJECT MEMBERS (many-to-many: profiles <-> projects)
create table project_members (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects(id) on delete cascade,
  profile_id  uuid references profiles(id) on delete cascade,
  added_at    timestamptz default now(),
  unique(project_id, profile_id)
);

-- TASKS
create table tasks (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid references projects(id) on delete cascade,
  title        text not null,
  description  text,
  assigned_to  uuid references profiles(id) on delete set null,
  due_date     date,
  priority     task_priority not null default 'medium',
  status       task_status not null default 'todo',
  created_by   uuid references profiles(id) on delete set null,
  created_at   timestamptz default now(),
  updated_at   timestamptz default now(),
  -- Enforce unique title per project at DB level
  unique(project_id, title)
);

-- TASK COMMENTS
create table task_comments (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid references tasks(id) on delete cascade,
  author_id   uuid references profiles(id) on delete cascade,
  content     text not null,
  created_at  timestamptz default now()
);

-- TASK ATTACHMENTS
create table task_attachments (
  id           uuid primary key default gen_random_uuid(),
  task_id      uuid references tasks(id) on delete cascade,
  uploaded_by  uuid references profiles(id) on delete set null,
  file_name    text not null,
  file_url     text not null,
  file_size    int,
  created_at   timestamptz default now()
);

-- ACTIVITY LOG
create table activity_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references profiles(id) on delete set null,
  action      text not null,       -- e.g. "created_project", "assigned_task", "status_changed"
  entity_type text not null,       -- "project" | "task" | "member"
  entity_id   uuid,
  entity_name text,                -- human-readable name for display
  meta        jsonb,               -- extra data e.g. { from: "todo", to: "completed" }
  created_at  timestamptz default now()
);

-- INDEXES for performance
create index on tasks(project_id);
create index on tasks(assigned_to);
create index on tasks(status);
create index on activity_log(created_at desc);
create index on project_members(project_id);
create index on project_members(profile_id);

-- Updated_at trigger (reusable)
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_projects_updated_at
  before update on projects
  for each row execute procedure set_updated_at();

create trigger trg_tasks_updated_at
  before update on tasks
  for each row execute procedure set_updated_at();
```

### Row Level Security (RLS) — Key Policies

```sql
-- Enable RLS on all tables
alter table profiles enable row level security;
alter table projects enable row level security;
alter table project_members enable row level security;
alter table tasks enable row level security;
alter table task_comments enable row level security;
alter table task_attachments enable row level security;
alter table activity_log enable row level security;

-- Profiles: users can read all, update only their own
create policy "profiles_select_all" on profiles for select using (true);
create policy "profiles_update_own" on profiles for update using (auth.uid() = id);

-- Projects: members can see projects they belong to; admins/PMs see all
create policy "projects_select" on projects for select using (
  exists (select 1 from project_members pm where pm.project_id = id and pm.profile_id = auth.uid())
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin', 'project_manager'))
);
create policy "projects_insert" on projects for insert with check (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin', 'project_manager'))
);
create policy "projects_update" on projects for update using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin', 'project_manager'))
);
create policy "projects_delete" on projects for delete using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

-- Tasks: project members can view; team members can only update their own assigned tasks
create policy "tasks_select" on tasks for select using (
  exists (select 1 from project_members pm where pm.project_id = tasks.project_id and pm.profile_id = auth.uid())
);
create policy "tasks_insert" on tasks for insert with check (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin', 'project_manager'))
);
create policy "tasks_update" on tasks for update using (
  auth.uid() = assigned_to
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin', 'project_manager'))
);
```

---

## 6. Authentication & RBAC

### Auth Setup (Supabase)
- Use `@supabase/ssr` for Next.js App Router cookie-based sessions
- Create a `middleware.ts` that protects all routes under `/(app)` layout
- On signup → create a row in `profiles` table via a Supabase DB trigger:

```sql
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), 'team_member');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
```

### Demo Credentials
Pre-seed three accounts in Supabase with known passwords:

| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.com | demo1234 |
| Project Manager | pm@demo.com | demo1234 |
| Team Member | member@demo.com | demo1234 |

### Middleware
```ts
// middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  // Refresh session cookie and redirect unauthenticated users to /login
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|login|signup).*)'],
}
```

### Role Helper
```ts
// lib/auth/roles.ts
export type UserRole = 'admin' | 'project_manager' | 'team_member'

export const can = {
  createProject: (role: UserRole) => ['admin', 'project_manager'].includes(role),
  deleteProject: (role: UserRole) => role === 'admin',
  assignTask:    (role: UserRole) => ['admin', 'project_manager'].includes(role),
  updateTask:    (role: UserRole) => true,  // all roles, filtered by assigned_to in RLS
  addMember:     (role: UserRole) => ['admin', 'project_manager'].includes(role),
}
```

---

## 7. Feature Modules

### 7.1 Project Management

**Create Project Form fields:**
- `name` — required, text, min 2 chars
- `description` — optional, textarea
- `deadline` — optional, date picker (shadcn Calendar), must be future date
- `status` — Select: Active / On Hold (Completed set automatically or manually)

**Server Action:**
```ts
// app/actions/projects.ts
'use server'
export async function createProject(formData: FormData) { ... }
export async function updateProject(id: string, formData: FormData) { ... }
export async function deleteProject(id: string) { ... }
```

After create/update: write to `activity_log`.

---

### 7.2 Task Management

**Create Task Form fields:**
- `title` — required, text
- `description` — optional, textarea
- `project_id` — Select (filtered to projects user has access to)
- `assigned_to` — Select (filtered to that project's members)
- `due_date` — date picker, must be today or future
- `priority` — Select: High / Medium / Low
- `status` — Select: Todo / In Progress / Completed

**Quick Status Update:** Inline dropdown on task card/row — no modal needed.

---

### 7.3 Task Validation (Server-side, Zod schema)

```ts
// lib/validations/task.ts
import { z } from 'zod'

export const taskSchema = z.object({
  title: z.string().min(1, 'Task title is required'),
  project_id: z.string().uuid(),
  assigned_to: z.string().uuid().optional(),
  due_date: z.string().refine(
    (date) => !date || new Date(date) >= new Date(new Date().toDateString()),
    { message: 'Please select a valid deadline (today or future).' }
  ),
  priority: z.enum(['high', 'medium', 'low']),
  status: z.enum(['todo', 'in_progress', 'completed']),
  description: z.string().optional(),
})
```

**Duplicate title check (in Server Action):**
```ts
const existing = await supabase
  .from('tasks')
  .select('id')
  .eq('project_id', project_id)
  .ilike('title', title)
  .single()

if (existing.data) {
  return { error: 'This task already exists in the project.' }
}
```

**Completed task re-assignment check:**
```ts
if (currentTask.status === 'completed' && assigned_to !== currentTask.assigned_to) {
  return { error: 'Completed tasks cannot be reassigned.' }
}
```

---

### 7.4 Team Collaboration

**Add Member to Project:**
- Only Admin / PM can add members
- Modal with a searchable combobox of all profiles not already in the project
- Inserts into `project_members`

**Workload Summary query:**
```sql
select
  p.id, p.full_name, p.avatar_url,
  count(t.id) filter (where t.project_id = $1)                          as total_tasks,
  count(t.id) filter (where t.status = 'completed' and t.project_id = $1) as completed_tasks,
  count(t.id) filter (where t.status != 'completed' and t.project_id = $1) as pending_tasks
from profiles p
join project_members pm on pm.profile_id = p.id
left join tasks t on t.assigned_to = p.id
where pm.project_id = $1
group by p.id, p.full_name, p.avatar_url;
```

---

### 7.5 Activity Log

Every Server Action that mutates data should call this helper after success:

```ts
// lib/activity.ts
export async function logActivity({
  supabase, actor_id, action, entity_type, entity_id, entity_name, meta
}: LogParams) {
  await supabase.from('activity_log').insert({
    actor_id, action, entity_type, entity_id, entity_name, meta
  })
}
```

**Display format:** `{time} — {actor} {action} "{entity_name}"`

Example action strings:
- `created_project`, `updated_project`, `deleted_project`
- `created_task`, `assigned_task`, `status_changed`
- `added_member`, `removed_member`

Show latest 10 on dashboard.

---

### 7.6 Search & Filters

Implement via URL search params (no client state needed, works with RSC):

```
/tasks?search=api&project=uuid&status=in_progress&priority=high&sort=due_date
/projects?search=redesign&status=active&sort=created_at
```

Parse in the Server Component using `searchParams` prop. Build Supabase query dynamically:

```ts
let query = supabase.from('tasks').select('*, profiles(*), projects(*)')
if (search) query = query.ilike('title', `%${search}%`)
if (status) query = query.eq('status', status)
if (priority) query = query.eq('priority', priority)
if (assigned_to) query = query.eq('assigned_to', assigned_to)
query = query.order(sort ?? 'created_at', { ascending: false })
```

**Pagination:** Use Supabase `.range(from, to)` — 20 items per page. Build a simple `<Pagination>` component using shadcn `Button` + URL params.

---

## 8. API Routes

Since we're using Server Actions for mutations, we only need a few API routes for special cases:

```
GET  /api/search/members?q=    → Typeahead for member assignment (returns JSON)
GET  /api/activity              → Polling endpoint for live activity (optional)
POST /api/upload                → Handle Supabase Storage file upload (returns URL)
```

Everything else is Server Actions or RSC data fetching.

---

## 9. Validation Rules

| Rule | Where enforced | Error message |
|---|---|---|
| Duplicate task title in same project | Server Action + DB unique constraint | "This task already exists in the project." |
| Reassigning a completed task | Server Action | "Completed tasks cannot be reassigned." |
| Past date as deadline | Zod schema + date picker `disabled` prop | "Please select a valid deadline." |
| Required fields empty | Zod + React Hook Form | Field-level inline errors |
| Non-project-member assigned | Server Action check | "This user is not a member of this project." |

---

## 10. Page-by-Page Breakdown

### `/login`
- Email + Password fields (shadcn Form)
- "Demo Login" section: 3 buttons (Admin / PM / Member) that auto-fill and submit
- Link to `/signup`

### `/dashboard`
**KPI Cards row (shadcn Card):**
- Total Projects | Total Tasks | Completed Tasks | Pending Tasks | Overdue Tasks

**Charts row (Recharts inside shadcn Card):**
- `PieChart` — Task Status Distribution (Todo / In Progress / Completed)
- `BarChart` — Tasks by Priority (High / Medium / Low)
- `BarChart` or `LineChart` — Project progress (% completed per project, top 5)

**Bottom row:**
- Recent Activity (latest 10 log entries)
- Upcoming Deadlines (tasks due in next 7 days)
- High Priority Tasks (status != completed, priority = high)
- Member Workload Summary (mini table)

### `/projects`
- `<DataTable>` (shadcn Table) with columns: Name, Status badge, Deadline, Task count, Created by, Actions
- Filter bar: Status select, search input, sort select
- "New Project" button → opens `<Dialog>` with create form (or navigates to `/projects/new`)

### `/projects/[id]`
- Project header: name, description, status badge, deadline, edit/delete buttons (role-gated)
- **Tabs** (shadcn Tabs): "Tasks" | "Members" | "Activity"
- Tasks tab: filterable task list with quick-status-update inline dropdown
- Members tab: member cards with workload bars + "Add Member" button
- Activity tab: project-scoped activity log

### `/tasks` (global view)
- Full task table across all accessible projects
- Filters: project, status, priority, assigned member, deadline status
- Sorting: created_at, due_date, priority, updated_at

### `/team`
- Grid of member cards: avatar, name, role badge, task counts
- Click a member → slide-out Sheet showing their task list

### `/settings`
- Dark/Light mode toggle (next-themes)
- Profile update form (name, avatar upload to Supabase Storage)
- Display current role (read-only)

---

## 11. Environment Variables

```env
# .env.local

NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # server-side only, never expose to client

# Optional: for seeding demo users in scripts
DEMO_ADMIN_EMAIL=admin@demo.com
DEMO_ADMIN_PASSWORD=demo1234
```

---

## 12. Project Folder Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── (app)/                         ← protected layout
│   │   ├── layout.tsx                 ← sidebar + topbar shell
│   │   ├── dashboard/page.tsx
│   │   ├── projects/
│   │   │   ├── page.tsx               ← projects list
│   │   │   ├── new/page.tsx
│   │   │   └── [id]/
│   │   │       ├── page.tsx           ← project detail
│   │   │       └── edit/page.tsx
│   │   ├── tasks/page.tsx
│   │   ├── team/page.tsx
│   │   └── settings/page.tsx
│   ├── api/
│   │   ├── search/members/route.ts
│   │   └── upload/route.ts
│   ├── globals.css
│   └── layout.tsx
│
├── components/
│   ├── ui/                            ← shadcn auto-generated
│   ├── layout/
│   │   ├── AppSidebar.tsx
│   │   └── TopBar.tsx
│   ├── projects/
│   │   ├── ProjectCard.tsx
│   │   ├── ProjectForm.tsx
│   │   └── ProjectStatusBadge.tsx
│   ├── tasks/
│   │   ├── TaskTable.tsx
│   │   ├── TaskForm.tsx
│   │   ├── TaskStatusBadge.tsx
│   │   ├── PriorityBadge.tsx
│   │   └── QuickStatusUpdate.tsx
│   ├── team/
│   │   ├── MemberCard.tsx
│   │   └── WorkloadBar.tsx
│   ├── dashboard/
│   │   ├── KpiCard.tsx
│   │   ├── ActivityFeed.tsx
│   │   └── charts/
│   │       ├── TaskStatusPie.tsx
│   │       ├── PriorityBar.tsx
│   │       └── ProjectProgressBar.tsx
│   └── shared/
│       ├── DataTable.tsx
│       ├── FilterBar.tsx
│       ├── Pagination.tsx
│       └── EmptyState.tsx
│
├── actions/
│   ├── projects.ts
│   ├── tasks.ts
│   ├── members.ts
│   └── activity.ts
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                  ← createBrowserClient
│   │   ├── server.ts                  ← createServerClient (for RSC / Server Actions)
│   │   └── types.ts                   ← generated via `supabase gen types typescript`
│   ├── auth/
│   │   └── roles.ts
│   ├── validations/
│   │   ├── project.ts
│   │   └── task.ts
│   └── activity.ts
│
├── hooks/
│   ├── useCurrentUser.ts
│   └── useDebouncedSearch.ts
│
└── middleware.ts
```

---

## 13. Build Phases

### Phase 1 — Foundation (Day 1–2)
- [ ] Next.js project init with TypeScript + Tailwind + shadcn
- [ ] Apply theme CSS variables from Section 3
- [ ] Supabase project setup — run all schema SQL
- [ ] Auth: login, signup, demo login, middleware, profile trigger
- [ ] App shell: sidebar, topbar, dark mode toggle

### Phase 2 — Core CRUD (Day 3–4)
- [ ] Projects: list, create, edit, delete, status badge
- [ ] Tasks: list by project, create, edit, delete, quick status update
- [ ] All validation rules (Zod + Server Action checks)
- [ ] Activity log helper + writes on every mutation

### Phase 3 — Team & Collaboration (Day 5)
- [ ] Add/remove members to projects
- [ ] Assign tasks to members
- [ ] Workload summary query + display
- [ ] Member sheet on `/team`

### Phase 4 — Dashboard & Analytics (Day 6)
- [ ] KPI cards with live counts
- [ ] Recharts: Pie, Bar charts
- [ ] Activity feed (latest 10)
- [ ] Upcoming deadlines + high priority task widgets

### Phase 5 — Search, Filter, Polish (Day 7)
- [ ] URL-based search + filters on `/projects` and `/tasks`
- [ ] Pagination on task/project tables
- [ ] Sorting options
- [ ] Overdue task highlighting (red deadline text)
- [ ] Comments + file attachments on tasks

### Phase 6 — Deployment (Day 8)
- [ ] Seed demo accounts in Supabase
- [ ] Deploy to Vercel, set env vars
- [ ] Write README (setup, features, env vars, demo credentials, deploy steps)
- [ ] Final smoke test with all 3 roles

---

## Quick Reference: Key shadcn Patterns

```tsx
// Status badge — reusable
const statusVariants = {
  active: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400',
  on_hold: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
}

// KPI card
<Card>
  <CardContent className="pt-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-muted-foreground">Total Tasks</p>
        <p className="text-3xl font-semibold mt-1">142</p>
      </div>
      <CheckSquare className="h-8 w-8 text-muted-foreground/40" />
    </div>
  </CardContent>
</Card>

// Role gate wrapper
{can.createProject(user.role) && <Button>New Project</Button>}
```

---

*End of PRD — v1.0*
