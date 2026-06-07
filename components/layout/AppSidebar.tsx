"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  Calendar,
  Bell,
  Mail,
  Link2,
  Users,
  Settings,
  Headphones,
  LogOut,
} from "lucide-react";

import { signOut } from "@/actions/auth";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

type AppSidebarProps = {
  profile?: {
    full_name: string;
    email: string;
    avatar_url: string | null;
  } | null;
};

export function AppSidebar({ profile }: AppSidebarProps) {
  const pathname = usePathname();

  // Fallbacks for profile
  const userFullName = profile?.full_name || "Jonathan";
  const userEmail = profile?.email || "johathen@gmail.com";
  const userAvatar = profile?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80";

  type NavItem = {
    href: string;
    label: string;
    icon: any;
    badge?: number;
    isComingSoon?: boolean;
  };

  const overviewNav: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/projects", label: "Projects", icon: FolderKanban },
    { href: "/tasks", label: "Tasks", icon: ListTodo },
    { href: "/calendar", label: "Calendar", icon: Calendar, isComingSoon: true },
  ];

  const toolsNav: NavItem[] = [
    { href: "/notifications", label: "Notification", icon: Bell, badge: 9, isComingSoon: true },
    { href: "/inbox", label: "Inbox", icon: Mail, isComingSoon: true },
    { href: "/team", label: "Team", icon: Users },
    { href: "/integration", label: "Integration", icon: Link2, isComingSoon: true },
  ];

  const bottomNav: NavItem[] = [
    { href: "/support", label: "Support", icon: Headphones, isComingSoon: true },
    { href: "/settings", label: "Setting", icon: Settings },
  ];

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    const isLinkDisabled = item.isComingSoon;
    const active = !isLinkDisabled && (pathname === item.href || pathname.startsWith(`${item.href}/`));

    return (
      <Link
        key={item.label}
        href={isLinkDisabled ? "#" : item.href}
        className={cn(
          "flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 group",
          active
            ? "bg-primary/10 text-primary font-semibold"
            : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
          isLinkDisabled && "cursor-not-allowed opacity-75"
        )}
        onClick={(e) => {
          if (isLinkDisabled) {
            e.preventDefault();
          }
        }}
      >
        <div className="flex items-center gap-3">
          <Icon className={cn("h-4.5 w-4.5", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
          <span>{item.label}</span>
        </div>
        {item.badge ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-destructive-foreground">
            {item.badge}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <aside className="flex h-full w-72 flex-col border-r bg-card/65 backdrop-blur-md">
      {/* Logo Section */}
      <div className="flex items-center gap-3 px-6 py-5.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/20">
          {/* Custom SVG logo representing Nexdo icon */}
          <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z" />
          </svg>
        </div>
        <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text">
          Crewboard
        </span>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-6">
        <div>
          <p className="px-4 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 mb-2">
            Overview
          </p>
          <div className="space-y-1">{overviewNav.map(renderNavItem)}</div>
        </div>

        <div>
          <p className="px-4 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 mb-2">
            Tools
          </p>
          <div className="space-y-1">{toolsNav.map(renderNavItem)}</div>
        </div>
      </div>

      {/* Bottom Nav */}
      <div className="px-4 py-2 border-t space-y-1">
        {bottomNav.map(renderNavItem)}
      </div>

      {/* User Widget */}
      <div className="border-t p-4 bg-muted/20">
        <div className="flex items-center justify-between gap-2 rounded-xl p-2 bg-card border shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-9 w-9 border">
              <AvatarImage src={userAvatar} alt={userFullName} />
              <AvatarFallback className="text-xs bg-primary/5 text-primary">
                {userFullName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">
                {userFullName}
              </p>
              <p className="text-[10px] text-muted-foreground truncate leading-tight">
                {userEmail}
              </p>
            </div>
          </div>
          <form action={signOut} className="flex-shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              title="Sign out"
              type="submit"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </aside>
  );
}
