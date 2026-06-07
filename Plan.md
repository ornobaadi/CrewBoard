# Implementation Plan — Crewboard (Extensive)

This document outlines the detailed roadmap for building Crewboard. Each phase is designed to ensure a scalable, type-safe, and secure foundation before layering on complex features.

---

## 🛠 Phase 0: Foundation & Environment
**Goal:** Setup the development environment and foundational folder structure.

- [ ] **Folder Scaffolding:** Organize the `src` (or root) directory according to the PRD:
    - `actions/`, `hooks/`, `lib/supabase/`, `lib/validations/`, `components/layout/`.
- [ ] **Environment Variables:** Create `.env.local`:
    ```env
    NEXT_PUBLIC_SUPABASE_URL=your_url
    NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
    SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
    ```
- [ ] **Dependencies Alignment:** 
    - Core: `pnpm add @supabase/ssr @supabase/supabase-js zod react-hook-form @hookform/resolvers zustand lucide-react`
    - UI: `pnpm add date-fns recharts next-themes`
    - Dev: `pnpm add -D @types/node`

---

## 🔑 Phase 1: Database & Row Level Security (RLS)
**Goal:** Configure the relational engine and security layer.

- [ ] **SQL Execution:** Run the schema from `PRD.md` in the Supabase SQL Editor.
    - **Why?** This establishes the `user_role` enums and relational integrity (Projects -> Tasks).
- [ ] **RLS Verification:** Ensure tables have RLS enabled.
    - **Logic:** `profiles` (public read/self update), `projects` (member-only view), `tasks` (project-member view).
- [ ] **Auth Triggers:** Ensure the `handle_new_user()` trigger is active so every signup creates a `profiles` entry.

---

## 🔐 Phase 2: Authentication & SSR (Server-Side Rendering)
**Goal:** Implement cookie-based auth using `@supabase/ssr`.

- [ ] **Supabase Helpers:**
    - `lib/supabase/client.ts`: Browser client for client components.
    - `lib/supabase/server.ts`: Server client (creates cookies) for Server Actions/Components.
- [ ] **Middleware Implementation:** 
    - Create `middleware.ts`.
    - **Function:** It must refresh the session on every request and redirect unauthenticated users from `(app)` to `/login`.
- [ ] **Authentication UI:**
    - `/login` and `/signup` pages using shadcn `Card`, `Input`, and `Button`.
- [ ] **Demo Login Logic:** Hardcode 3 buttons that pass the demo credentials from the PRD to a login server action.

---

## 🏗 Phase 3: Shared App Shell & Navigation
**Goal:** Build the persistent UI that authenticated users see.

- [ ] **Layout Groups:** 
    - Use `(app)` for protected routes with the sidebar.
    - Use `(auth)` for clean login/signup pages.
- [ ] **AppSidebar Component:**
    - Use shadcn `Sidebar` or a custom nav with `lucide-react` icons.
    - Integrate `UserAccount` widget at the bottom.
- [ ] **TopBar Component:**
    - Breadcrumbs, Search bar, and `ThemeToggle`.
- [ ] **Role-Based Visibility helper:**
    - Create `lib/auth/roles.ts` to check if a user can `createProject` etc., and hide UI elements accordingly.

---

## 🛠 Phase 4: Data Types & Validation
**Goal:** Enforce strict type safety and business logic.

- [ ] **TypeScript Generation:** Run `supabase gen types typescript` to sync your DB schema with your code.
- [ ] **Zod Schemas:**
    - `lib/validations/project.ts`: Name, status, deadline validation.
    - `lib/validations/task.ts`: Title, deadline check (must be future), assignment check.
- [ ] **Activity Logger Utility:**
    - Create `actions/activity.ts` for a reusable `logActivity` function used by all mutations.

---

## 📂 Phase 5: Project Management (CRUD)
**Goal:** Implementation of the workspace's primary entity.

- [ ] **Server Actions:** `createProject`, `updateProject`, `deleteProject`.
- [ ] **Project List (`/projects`):**
    - A data table showing Name, Status, and Member count.
    - Use URL params for filtering `?status=active`.
- [ ] **Project Detail Layout (`/projects/[id]`):**
    - Use shadcn `Tabs` to separate "Tasks", "Members", and "Activity".

---

## ✅ Phase 6: Task Management Workflow
**Goal:** The engine of the application.

- [ ] **Task Server Actions:**
    - **Logic:** Check for duplicate titles within the same project.
    - **Constraint:** Prevent re-assignment if `status === 'completed'`.
- [ ] **Global Task View (`/tasks`):** Filter across all projects you have access to.
- [ ] **Inline Editing:** Add "Quick Status" dropdowns on task cards to toggle between `Todo` and `Completed` instantly.

---

## 👥 Phase 7: Team Collaboration
**Goal:** Connecting users to projects.

- [ ] **Member Management:**
    - Form to add a profile to a project via `project_members`.
- [ ] **Team Directory (`/team`):**
    - Grid of `MemberCard` components.
    - Show "Workload" (Open Tasks count vs. Completed).

---

## 📊 Phase 8: Dashboard & Intelligence
**Goal:** Aggregating data into actionable insights.

- [ ] **KPI Retrieval:** Server component that fetches counts for overdue tasks, project progress, and active members.
- [ ] **Charts (Recharts):**
    - `PieChart`: Distribution of task status.
    - `BarChart`: Tasks by priority.
- [ ] **Activity Feed:** Component fetching the last 10 entries from `activity_log`.

---

## 🚀 Phase 9: Polish, Performance & QA
- [ ] **Shared Components:** Finalize `DataTable`, `Pagination`, and `SearchInput`.
- [ ] **Error Handling:** Implement `error.tsx` and `loading.tsx` for all routes.
- [ ] **Optimistic UI:** (Optional) Use `useOptimistic` for task status toggles to feel instantaneous.
- [ ] **Role Testing:** Log in as "Member" to ensure "Delete Project" is hidden and blocked server-side.

---

## 🏁 Phase 10: Infrastructure & Readiness
- [ ] **Seeding:** Write a script or manual steps to ensure the 3 demo roles exist.
- [ ] **Deployment:** Setup Vercel integration.
- [ ] **Documentation:** Update `README.md` with environment setup instructions for other developers.
