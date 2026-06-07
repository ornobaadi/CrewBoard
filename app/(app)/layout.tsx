import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

import { AppSidebar } from "@/components/layout/AppSidebar";
import { TopBar } from "@/components/layout/TopBar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  let profile = null;
  try {
    const { data } = await supabase
      .from("profiles")
      .select("full_name, email, avatar_url")
      .eq("id", user.id)
      .single();
    profile = data;
  } catch (err) {
    // Fail silently if table doesn't exist
  }

  return (
    <div className="flex min-h-svh bg-muted/10">
      <div className="hidden md:block">
        <AppSidebar profile={profile} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar userEmail={user.email} />
        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
