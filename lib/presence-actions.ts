"use server";

import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isStaff } from "@/lib/auth";

/** Public: record a heartbeat for a client session id. */
export async function sendHeartbeat(sessionId: string): Promise<void> {
  try {
    if (!sessionId) return;
    const supabase = await createClient();
    await supabase.rpc("mb_heartbeat", { p_session_id: sessionId.slice(0, 64) });
  } catch {
    // presence is best-effort
  }
}

/** Staff-only: number of sessions active in the last ~2 minutes. */
export async function getActiveUserCount(): Promise<number> {
  try {
    const user = await getSessionUser();
    if (!user || !isStaff(user.role)) return 0;
    const supabase = await createClient();
    const { data } = await supabase.rpc("mb_active_user_count");
    return typeof data === "number" ? data : 0;
  } catch {
    return 0;
  }
}
