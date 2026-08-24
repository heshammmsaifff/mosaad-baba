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

    const fetchRole = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setRole(null);
          setLoaded(true);
          return;
        }

        const { data: profile } = await supabase
          .from("mb_profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        setRole((profile?.role as UserRole) ?? "user");
      } catch {
        setRole(null);
      } finally {
        setLoaded(true);
      }
    };

    fetchRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      fetchRole();
    });

    return () => {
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
