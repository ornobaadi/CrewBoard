"use server";

import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

export async function loginWithEmail(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    // If it's a demo account and invalid credentials, try auto-seeding it
    if (email.endsWith("@demo.com") && error.message.includes("Invalid login")) {
      const adminClient = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      );
      
      let role = "team_member";
      if (email.startsWith("admin")) role = "admin";
      if (email.startsWith("pm")) role = "project_manager";

      const name = role === "admin" ? "Admin User" : role === "project_manager" ? "Project Manager" : "Team Member";

      // Auto-create user via admin API (auto-confirms email)
      const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name }
      });

      if (!createError && newUser.user) {
        // Manually update role in profiles table since the trigger defaults to team_member
        await adminClient.from('profiles').update({ role }).eq('id', newUser.user.id);
        
        // Try logging in again
        const { error: retryError } = await supabase.auth.signInWithPassword({ email, password });
        if (!retryError) redirect("/dashboard");
      }
    }
    return { error: error.message };
  }

  // Redirect to dashboard after successful login
  redirect("/dashboard");
}

export async function signupWithEmail(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const fullName = formData.get("full_name") as string;

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) {
    if (error.message.includes("rate limit")) {
      return { error: "Too many signups from this IP. Please try again later or use the Demo Login." };
    }
    return { error: error.message };
  }

  // If email confirmation is required, session will be null
  if (!data.session) {
    return { 
      error: "Please check your email to confirm your account. If you just want to test, use the Demo Login instead." 
    };
  }

  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
