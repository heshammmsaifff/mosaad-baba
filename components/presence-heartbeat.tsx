"use client";

import { useEffect } from "react";
import { sendHeartbeat } from "@/lib/presence-actions";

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
 * Global presence heartbeat: pings the server every 30s (and on focus) so the
 * admin dashboard can show how many visitors are active right now. Renders
 * nothing. Lightweight enough for the Supabase free tier.
 */
export function PresenceHeartbeat() {
  useEffect(() => {
    const id = sessionId();
    let alive = true;
    const beat = () => {
      if (alive && document.visibilityState === "visible") void sendHeartbeat(id);
    };
    beat();
    const timer = setInterval(beat, 30_000);
    document.addEventListener("visibilitychange", beat);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, []);

  return null;
}
