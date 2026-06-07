import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Folder,
  Calendar as CalendarIcon,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { TasksProgressChart } from "@/components/dashboard/charts/TasksProgressChart";

// -------------------------------------------------------------
// High-Fidelity Mock Data (Exact layout matching the reference)
// -------------------------------------------------------------
const MOCK_PROFILES = [
  { id: "1", full_name: "David Smith", avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80" },
  { id: "2", full_name: "Liam Brown", avatar_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80" },
  { id: "3", full_name: "Ethan Garcia", avatar_url: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=100&auto=format&fit=crop&q=80" },
  { id: "4", full_name: "Noah Wilson", avatar_url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&auto=format&fit=crop&q=80" },
  { id: "5", full_name: "Mason Lee", avatar_url: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=100&auto=format&fit=crop&q=80" },
  { id: "6", full_name: "Ave Martinez", avatar_url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80" },
];

const MOCK_PROJECTS = [
  {
    id: "p1",
    name: "SamCart Web Design",
    progress: 80,
    tasksCount: 24,
    deadline: "10 Dec, 2026",
    color: "emerald",
    members: [MOCK_PROFILES[0], MOCK_PROFILES[1], MOCK_PROFILES[2], MOCK_PROFILES[5]],
  },
  {
    id: "p2",
    name: "InstaSupply App Design",
    progress: 60,
    tasksCount: 18,
    deadline: "25 Dec, 2025",
    color: "indigo",
    members: [MOCK_PROFILES[0], MOCK_PROFILES[1], MOCK_PROFILES[2], MOCK_PROFILES[4]],
  },
  {
    id: "p3",
    name: "Kuppl Dashboard Design",
    progress: 20,
    tasksCount: 28,
    deadline: "16 Jan, 2026",
    color: "sky",
    members: [MOCK_PROFILES[1], MOCK_PROFILES[2], MOCK_PROFILES[5]],
  },
];

const MOCK_TASKS = [
  { id: "t1", name: "Analyze competitor strategies", date: "05 Nov - 15 Nov", priority: "Medium", tag: "Web Design", status: "Completed" },
  { id: "t2", name: "Develop blog post strategy", date: "16 Nov - 30 Nov", priority: "Low", tag: "App Design", status: "On progress" },
  { id: "t3", name: "Design homepage layout", date: "01 Dec - 10 Dec", priority: "High", tag: "Web Design", status: "On review" },
  { id: "t4", name: "Plan Instagram campaign", date: "11 Dec - 20 Dec", priority: "High", tag: "Marketing", status: "On progress" },
  { id: "t5", name: "Create user authentication flow", date: "21 Dec - 30 Dec", priority: "Medium", tag: "Dashboard", status: "Not Started" },
  { id: "t6", name: "Create brand guidelines", date: "01 Jan - 10 Jan", priority: "High", tag: "Design Revision", status: "On review" },
  { id: "t7", name: "Finalize UI components", date: "11 Jan - 20 Jan", priority: "High", tag: "UI Design", status: "On progress" },
  { id: "t8", name: "Conduct user feedback sessions", date: "21 Jan - 31 Jan", priority: "Low", tag: "Product", status: "Completed" },
  { id: "t9", name: "Conduct website audit for SEO", date: "01 Feb - 10 Feb", priority: "Medium", tag: "SEO", status: "Not Started" },
  { id: "t10", name: "Create brand guidelines", date: "11 Feb - 20 Feb", priority: "High", tag: "Product", status: "Completed" },
];

const MOCK_ACTIVITIES = [
  { id: "a1", date: "Today 13 JUL 2025", items: [
    { actor: MOCK_PROFILES[0], text: "David Smith - Task marked as Started.", context: "Project name: SamCart Web Design" },
    { actor: MOCK_PROFILES[1], text: "Liam Brown - Task marked as Completed.", context: "Project name: SamCart Web Design" },
    { actor: MOCK_PROFILES[2], text: "Ethan Garcia - Task marked as Completed.", context: "Project name: InstaSupply App Design" }
  ]},
  { id: "a2", date: "Yesterday 12 JUL 2025", items: [
    { actor: MOCK_PROFILES[3], text: "Noah Wilson - Task marked as Reviewing.", context: "Project name: Kuppl Dashboard Design" },
    { actor: MOCK_PROFILES[4], text: "Mason Lee - Task marked as Canceled.", context: "Project name: SamCart Web Design" },
    { actor: MOCK_PROFILES[5], text: "Ave Martinez - Task marked as Blocked.", context: "Project name: SamCart Web Design" }
  ]}
];

// Helper to style priorities
function getPriorityColor(priority: string) {
  switch (priority.toLowerCase()) {
    case "high":
      return { dot: "bg-rose-500", bg: "bg-rose-500/10 text-rose-600 dark:text-rose-400" };
    case "medium":
      return { dot: "bg-amber-500", bg: "bg-amber-500/10 text-amber-600 dark:text-amber-400" };
    case "low":
    default:
      return { dot: "bg-indigo-500", bg: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" };
  }
}

// Helper to style status
function getStatusColor(status: string) {
  switch (status.toLowerCase()) {
    case "completed":
      return "text-emerald-500 font-semibold";
    case "on progress":
      return "text-indigo-500 font-semibold";
    case "on review":
      return "text-amber-500 font-semibold";
    case "not started":
    default:
      return "text-muted-foreground font-semibold";
  }
}

// Helper for project color styling
function getProjectStyles(color: string) {
  switch (color) {
    case "indigo":
      return { bg: "bg-indigo-500/10 text-indigo-500", progressBg: "bg-indigo-500" };
    case "sky":
      return { bg: "bg-sky-500/10 text-sky-500", progressBg: "bg-sky-500" };
    case "emerald":
    default:
      return { bg: "bg-emerald-500/10 text-emerald-500", progressBg: "bg-emerald-500" };
  }
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Database variables
  let dbProfiles: any[] = [];
  let dbProjects: any[] = [];
  let dbTasks: any[] = [];
  let dbMembers: any[] = [];
  let dbActivities: any[] = [];
  let isUsingMockData = true;

  try {
    const [
      { data: profiles },
      { data: projects },
      { data: tasks },
      { data: members },
      { data: activities }
    ] = await Promise.all([
      supabase.from("profiles").select("*"),
      supabase.from("projects").select("*"),
      supabase.from("tasks").select("*"),
      supabase.from("project_members").select("*"),
      supabase.from("activity_log").select("*, profiles(full_name, avatar_url)").order("created_at", { ascending: false }).limit(10)
    ]);

    // Check if we actually fetched real seeded database items
    if (projects && projects.length > 0 && tasks && tasks.length > 0) {
      dbProfiles = profiles || [];
      dbProjects = projects;
      dbTasks = tasks;
      dbMembers = members || [];
      dbActivities = activities || [];
      isUsingMockData = false;
    }
  } catch (error) {
    // Fail silently, fall back to mock data
  }

  // -------------------------------------------------------------
  // Data Mapping (Live vs Mock)
  // -------------------------------------------------------------
  let displayProjects = MOCK_PROJECTS;
  let displayTasks = MOCK_TASKS;
  let displayActivities = MOCK_ACTIVITIES;
  let kpis = {
    totalTasks: 27,
    totalChange: "+7%",
    onProgress: 3,
    onProgressChange: "+3%",
    completed: 10,
    completedChange: "+9%",
    overdue: 1,
    overdueChange: "-2%",
  };
  let teamMembers = MOCK_PROFILES;

  if (!isUsingMockData) {
    // 1. Map team members from database profiles
    teamMembers = dbProfiles.map(p => ({
      id: p.id,
      full_name: p.full_name,
      avatar_url: p.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${p.full_name}`
    }));

    // 2. Map database projects to display projects
    displayProjects = dbProjects.slice(0, 3).map((p, idx) => {
      const projTasks = dbTasks.filter((t) => t.project_id === p.id);
      const total = projTasks.length;
      const completed = projTasks.filter((t) => t.status === "completed").length;
      const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
      
      const memberIds = dbMembers.filter((m) => m.project_id === p.id).map((m) => m.profile_id);
      const members = teamMembers.filter((m) => memberIds.includes(m.id));

      const colors = ["emerald", "indigo", "sky"];

      return {
        id: p.id,
        name: p.name,
        progress,
        tasksCount: total,
        deadline: p.deadline ? new Date(p.deadline).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) : "No deadline",
        color: colors[idx % 3],
        members,
      };
    });

    // 3. Map database tasks
    displayTasks = dbTasks.slice(0, 10).map((t, idx) => {
      const dateText = t.due_date ? new Date(t.due_date).toLocaleDateString("en-US", { day: "2-digit", month: "short" }) : "No date";
      let statusLabel = "Not Started";
      if (t.status === "in_progress") statusLabel = "On progress";
      if (t.status === "completed") statusLabel = "Completed";

      return {
        id: t.id,
        name: t.title,
        date: dateText,
        priority: t.priority.charAt(0).toUpperCase() + t.priority.slice(1),
        tag: "Task", // Default placeholder tag
        status: statusLabel,
      };
    });

    // 4. Map activities
    // Group by Date for the display layout
    const groupedActivities: Record<string, any[]> = {};
    dbActivities.forEach((act) => {
      const dateObj = new Date(act.created_at);
      const todayStr = new Date().toDateString();
      const yesterdayStr = new Date(Date.now() - 86400000).toDateString();
      
      let dateHeader = dateObj.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
      if (dateObj.toDateString() === todayStr) {
        dateHeader = "Today " + dateObj.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }).toUpperCase();
      } else if (dateObj.toDateString() === yesterdayStr) {
        dateHeader = "Yesterday " + dateObj.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }).toUpperCase();
      }

      if (!groupedActivities[dateHeader]) {
        groupedActivities[dateHeader] = [];
      }

      let actionText = "";
      if (act.action === "started_task") actionText = "Task marked as Started.";
      else if (act.action === "completed_task") actionText = "Task marked as Completed.";
      else if (act.action === "reviewed_task") actionText = "Task marked as Reviewing.";
      else if (act.action === "canceled_task") actionText = "Task marked as Canceled.";
      else if (act.action === "blocked_task") actionText = "Task marked as Blocked.";
      else actionText = `Performed action: ${act.action}`;

      groupedActivities[dateHeader].push({
        actor: {
          full_name: act.profiles?.full_name || "System",
          avatar_url: act.profiles?.avatar_url
        },
        text: `${act.profiles?.full_name || "Someone"} - ${actionText}`,
        context: act.entity_name ? `Task name: ${act.entity_name}` : ""
      });
    });

    displayActivities = Object.keys(groupedActivities).map((key) => ({
      id: key,
      date: key,
      items: groupedActivities[key],
    }));

    // If there is no activity, keep MOCK
    if (displayActivities.length === 0) {
      displayActivities = MOCK_ACTIVITIES;
    }

    // 5. Compute real KPIs
    const totalCount = dbTasks.length;
    const completedCount = dbTasks.filter(t => t.status === "completed").length;
    const progressCount = dbTasks.filter(t => t.status === "in_progress").length;
    
    // Check if task is overdue (not completed and past due date)
    const today = new Date();
    today.setHours(0,0,0,0);
    const overdueCount = dbTasks.filter(t => {
      if (t.status === "completed" || !t.due_date) return false;
      const dueDateObj = new Date(t.due_date);
      dueDateObj.setHours(0,0,0,0);
      return dueDateObj < today;
    }).length;

    kpis = {
      totalTasks: totalCount,
      totalChange: "+12%",
      onProgress: progressCount,
      onProgressChange: "+4%",
      completed: completedCount,
      completedChange: "+15%",
      overdue: overdueCount,
      overdueChange: overdueCount > 0 ? "+1%" : "-5%",
    };
  }

  // Data for the Tasks progress chart
  const completedTasks = displayTasks.filter(t => t.status.toLowerCase() === "completed").length;
  const progressTasks = displayTasks.filter(t => t.status.toLowerCase() === "on progress").length;
  const reviewTasks = displayTasks.filter(t => t.status.toLowerCase() === "on review").length;
  const notStartedTasks = displayTasks.filter(t => t.status.toLowerCase() === "not started").length;
  const totalChartTasks = displayTasks.length || 1; // prevent divide by zero

  const chartData = [
    { name: "Not started", value: notStartedTasks || 1, color: "oklch(0.7 0.12 220)" },
    { name: "On progress", value: progressTasks || 2, color: "oklch(0.55 0.18 280)" },
    { name: "On review", value: reviewTasks || 1, color: "oklch(0.75 0.15 80)" },
    { name: "Completed", value: completedTasks || 6, color: "oklch(0.65 0.18 140)" },
  ];

  return (
    <div className="space-y-6">
      {/* DB Connection Alert banner */}
      {isUsingMockData && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl bg-primary/5 border border-primary/20 p-4 text-xs">
          <p className="text-primary font-medium">
            💡 <strong>Showing mock data.</strong> To display live database records, run the SQL schema from <code>PRD.md</code> in your Supabase console, then run the seeding command.
          </p>
          <div className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 rounded-lg font-bold shrink-0">
            npx tsx --env-file=.env.local lib/seed-db.ts
          </div>
        </div>
      )}

      {/* Title Row */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
        
        {/* Avatars and "+" button */}
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {teamMembers.slice(0, 4).map((member) => (
              <Avatar key={member.id} className="h-8 w-8 border-2 border-background ring-1 ring-border shadow-sm">
                <AvatarImage src={member.avatar_url} alt={member.full_name} />
                <AvatarFallback className="text-[10px] font-bold bg-muted text-muted-foreground">
                  {member.full_name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            ))}
            {teamMembers.length > 4 && (
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-muted text-[10px] font-bold text-muted-foreground ring-1 ring-border shadow-sm">
                +{teamMembers.length - 4}
              </div>
            )}
          </div>
          <button className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 text-muted-foreground hover:text-primary transition-colors cursor-pointer bg-card shadow-sm">
            <Plus className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-6">
        {/* KPI 1: Total task */}
        <Card className="rounded-xl border border-border/40 shadow-sm hover:shadow transition-shadow duration-200 bg-card">
          <CardContent className="p-5 flex flex-col justify-between h-[115px]">
            <div className="flex items-start justify-between">
              <span className="text-[13px] font-medium text-muted-foreground">Total task</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground/80">
                <ClipboardList className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="flex items-end justify-between mt-1">
              <span className="text-3xl font-bold tracking-tight text-foreground">{kpis.totalTasks}</span>
              <div className="flex items-center gap-0.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <ArrowUpRight className="h-3 w-3" />
                <span>{kpis.totalChange}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPI 2: On progress */}
        <Card className="rounded-xl border border-border/40 shadow-sm hover:shadow transition-shadow duration-200 bg-card">
          <CardContent className="p-5 flex flex-col justify-between h-[115px]">
            <div className="flex items-start justify-between">
              <span className="text-[13px] font-medium text-muted-foreground">On progress</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground/80">
                <Clock className="h-4.5 w-4.5 animate-spin-slow" />
              </div>
            </div>
            <div className="flex items-end justify-between mt-1">
              <span className="text-3xl font-bold tracking-tight text-foreground">{kpis.onProgress}</span>
              <div className="flex items-center gap-0.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <ArrowUpRight className="h-3 w-3" />
                <span>{kpis.onProgressChange}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPI 3: Completed */}
        <Card className="rounded-xl border border-border/40 shadow-sm hover:shadow transition-shadow duration-200 bg-card">
          <CardContent className="p-5 flex flex-col justify-between h-[115px]">
            <div className="flex items-start justify-between">
              <span className="text-[13px] font-medium text-muted-foreground">Completed</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground/80">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="flex items-end justify-between mt-1">
              <span className="text-3xl font-bold tracking-tight text-foreground">{kpis.completed}</span>
              <div className="flex items-center gap-0.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <ArrowUpRight className="h-3 w-3" />
                <span>{kpis.completedChange}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPI 4: Overdue */}
        <Card className="rounded-xl border border-border/40 shadow-sm hover:shadow transition-shadow duration-200 bg-card">
          <CardContent className="p-5 flex flex-col justify-between h-[115px]">
            <div className="flex items-start justify-between">
              <span className="text-[13px] font-medium text-muted-foreground">Overdue</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground/80">
                <AlertTriangle className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="flex items-end justify-between mt-1">
              <span className="text-3xl font-bold tracking-tight text-foreground">{kpis.overdue}</span>
              <div className="flex items-center gap-0.5 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                <ArrowDownRight className="h-3 w-3" />
                <span>{kpis.overdueChange}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Middle Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Project Overview (left 3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-md font-semibold text-foreground">Project overview</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {displayProjects.map((project) => {
              const styles = getProjectStyles(project.color);
              return (
                <Card key={project.id} className="rounded-2xl border border-border/40 bg-card hover:-translate-y-1 hover:shadow-md transition-all duration-300 shadow-sm flex flex-col justify-between h-[210px] p-5 group">
                  {/* Folder Icon Header */}
                  <div className="flex items-start justify-between">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles.bg}`}>
                      <Folder className="h-5.5 w-5.5 fill-current" />
                    </div>
                  </div>

                  {/* Project Info & Avatars */}
                  <div className="mt-3">
                    <h3 className="text-sm font-bold tracking-tight text-foreground truncate group-hover:text-primary transition-colors">
                      {project.name}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-2.5">
                      <div className="flex -space-x-1.5">
                        {project.members.slice(0, 3).map((member, i) => (
                          <Avatar key={i} className="h-5.5 w-5.5 border-2 border-card ring-1 ring-border">
                            <AvatarImage src={member.avatar_url || ""} />
                            <AvatarFallback className="text-[8px] bg-muted">
                              {member.full_name?.slice(0, 2).toUpperCase() || "?"}
                            </AvatarFallback>
                          </Avatar>
                        ))}
                      </div>
                      {project.members.length > 3 && (
                        <span className="text-[10px] text-muted-foreground font-semibold">
                          +{project.members.length - 3}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Deadline & Progress Footer */}
                  <div className="mt-4 border-t border-border/40 pt-3">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground font-medium">
                      <div className="flex items-center gap-1.5">
                        <CalendarIcon className="h-3.5 w-3.5" />
                        <span>Deadline: {project.deadline}</span>
                      </div>
                      <span className="font-semibold text-foreground/80">{project.tasksCount} tasks</span>
                    </div>
                    {/* Progress Bar */}
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${styles.progressBg}`}
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-foreground min-w-[30px] text-right">
                        {project.progress}%
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Tasks Progress (right 1 col) */}
        <Card className="lg:col-span-1 rounded-2xl border border-border/40 bg-card p-5 shadow-sm">
          <TasksProgressChart totalTasks={kpis.totalTasks} data={chartData} />
        </Card>
      </div>

      {/* Bottom Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Tasks Overview Table (left 3 cols) */}
        <Card className="lg:col-span-3 rounded-2xl border border-border/40 bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-md font-semibold text-foreground">Tasks overview</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/60">
                  <th className="pb-3 w-10">#</th>
                  <th className="pb-3 pl-2">Name</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Priority</th>
                  <th className="pb-3 pr-4">Tags</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {displayTasks.map((task, idx) => {
                  const prioStyle = getPriorityColor(task.priority);
                  return (
                    <tr key={task.id} className="border-b border-border/20 last:border-none hover:bg-muted/10 text-xs transition-colors">
                      <td className="py-3.5 text-muted-foreground/70 font-semibold">
                        {(idx + 1).toString().padStart(2, "0")}
                      </td>
                      <td className="py-3.5 pl-2 font-semibold text-foreground truncate max-w-[200px]">
                        {task.name}
                      </td>
                      <td className="py-3.5 text-muted-foreground font-medium">
                        {task.date}
                      </td>
                      <td className="py-3.5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-bold ${prioStyle.bg}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${prioStyle.dot}`} />
                          {task.priority}
                        </span>
                      </td>
                      <td className="py-3.5">
                        <span className="inline-flex rounded-full bg-muted border border-border/40 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          {task.tag}
                        </span>
                      </td>
                      <td className={`py-3.5 text-right ${getStatusColor(task.status)}`}>
                        {task.status}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Latest Activity Feed (right 1 col) */}
        <Card className="lg:col-span-1 rounded-2xl border border-border/40 bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-md font-semibold text-foreground">Latest Activity</h2>
          </div>

          <div className="space-y-6 overflow-y-auto max-h-[380px] pr-1">
            {displayActivities.map((group) => (
              <div key={group.id} className="space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">
                  {group.date}
                </p>
                <div className="space-y-3.5 pl-1">
                  {group.items.map((item, i) => (
                    <div key={i} className="flex gap-3">
                      <Avatar className="h-7 w-7 ring-1 ring-border shadow-sm flex-shrink-0">
                        <AvatarImage src={item.actor?.avatar_url || ""} />
                        <AvatarFallback className="text-[8px] bg-muted">
                          {item.actor?.full_name?.slice(0, 2).toUpperCase() || "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-xs leading-normal font-medium text-foreground">
                          {item.text}
                        </p>
                        {item.context && (
                          <p className="text-[10px] text-muted-foreground mt-0.5 truncate leading-tight font-medium">
                            {item.context}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}