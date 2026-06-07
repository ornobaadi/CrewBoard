"use server";

import { createClient } from "@/lib/supabase/server";

export type LogActivityParams = {
  actor_id?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  entity_name?: string | null;
  meta?: any;
};

export async function logActivity(params: LogActivityParams) {
  const supabase = await createClient();

  // If actor_id is not provided, try to resolve to current authenticated user
  let actorId = params.actor_id;
  if (!actorId) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    actorId = user?.id || null;
  }

  const { error } = await supabase.from("activity_log").insert({
    actor_id: actorId,
    action: params.action,
    entity_type: params.entity_type,
    entity_id: params.entity_id,
    entity_name: params.entity_name,
    meta: params.meta || null,
  });

  if (error) {
    console.error("Failed to log activity:", error.message);
    return { success: false, error: error.message };
  }

  return { success: true };
}
