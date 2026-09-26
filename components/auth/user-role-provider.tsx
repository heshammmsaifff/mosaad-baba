"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/lib/auth";

type UserRoleContextType = {
  role: UserRole | null;
  loaded: boolean;
  canViewImporters: boolean;
  isStaff: boolean;
  isSeller: boolean;
};

const UserRoleContext = createContext<UserRoleContextType>({
  role: null,
  loaded: false,
  canViewImporters: false,
  isStaff: false,
  isSeller: false,
});

export function UserRoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<UserRole | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    let requestId = 0;
    let pendingTimer: ReturnType<typeof setTimeout> | undefined;

    const fetchRole = async (userId: string, currentRequest: number) => {
      try {
        const { data: profile } = await supabase
          .from("mb_profiles")
          .select("role")
          .eq("id", userId)
          .maybeSingle();

        if (active && currentRequest === requestId) {
          setRole((profile?.role as UserRole) ?? "user");
        }
      } catch {
        if (active && currentRequest === requestId) setRole(null);
      } finally {
        if (active && currentRequest === requestId) setLoaded(true);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Supabase calls this while holding its auth lock. Defer database work
      // until the callback returns so later auth calls cannot deadlock.
      if (pendingTimer) clearTimeout(pendingTimer);
      const currentRequest = ++requestId;
      if (!session?.user) {
        setRole(null);
        setLoaded(true);
        return;
      }
      pendingTimer = setTimeout(() => {
        void fetchRole(session.user.id, currentRequest);
      }, 0);
    });

    return () => {
      active = false;
      if (pendingTimer) clearTimeout(pendingTimer);
      subscription.unsubscribe();
    };
  }, []);

  const canViewImporters = role === "admin" || role === "employee" || role === "seller";
  const isStaff = role === "admin" || role === "employee";
  const isSeller = role === "seller";

  return (
    <UserRoleContext.Provider
      value={{
        role,
        loaded,
        canViewImporters,
        isStaff,
        isSeller,
      }}
    >
      {children}
    </UserRoleContext.Provider>
  );
}

export function useUserRole() {
  return useContext(UserRoleContext);
}
