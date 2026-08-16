"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const KEY = "mb_session_id";

function sessionId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "anon";
  }
}

/**
 * Global presence heartbeat: pings Supabase directly from the browser every 60s
 * (and on focus) so the admin dashboard can show how many visitors are active.
 * Directly calling the public RPC from the client completely bypasses Vercel
 * Serverless Functions, saving execution quota and compute time.
 */
export function PresenceHeartbeat() {
  useEffect(() => {
    const id = sessionId();
    const supabase = createClient();
    let alive = true;

    const beat = async () => {
      if (alive && document.visibilityState === "visible") {
        try {
          await supabase.rpc("mb_heartbeat", { p_session_id: id.slice(0, 64) });
        } catch {
          // best-effort presence
        }
      }
    };

    beat();
    const timer = setInterval(beat, 60_000);
    document.addEventListener("visibilitychange", beat);

    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, []);

  return null;
}
