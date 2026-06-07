"use client";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Menu, Search } from "lucide-react";

type TopBarProps = {
  userEmail?: string | null;
  onMenuClick?: () => void;
};

export function TopBar({ userEmail, onMenuClick }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b bg-background/60 px-6 backdrop-blur-md">
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden rounded-xl h-9 w-9"
            onClick={onMenuClick}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}

        <div className="relative hidden max-w-xs sm:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/75" />
          <Input
            placeholder="Search dashboard..."
            className="pl-9 h-9 w-[220px] lg:w-[300px] rounded-xl bg-muted/40 border-muted-foreground/15 text-xs focus-visible:ring-primary/20"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <ThemeToggle />
        {userEmail && (
          <div className="flex items-center gap-2 rounded-xl border bg-card/50 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{userEmail}</span>
          </div>
        )}
      </div>
    </header>
  );
}
