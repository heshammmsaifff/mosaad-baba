"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "./ui/button";
import { createClient } from "@/lib/supabase/client";
import { LogoutButton } from "./logout-button";
import type { Dictionary } from "@/i18n/dictionaries";

type AuthUser = {
  id: string;
  name: string;
};

export function AuthButton({
  locale,
  dict,
}: {
  locale: string;
  dict?: Dictionary["auth"];
}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loaded, setLoaded] = useState(false);

  const signInLabel = dict?.signIn ?? (locale === "ar" ? "تسجيل الدخول" : "Sign in");
  const signUpLabel = dict?.signUpBtn ?? (locale === "ar" ? "حساب جديد" : "Sign up");
  const logoutLabel = dict?.logout ?? (locale === "ar" ? "تسجيل الخروج" : "Log out");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        const metadataName =
          (user.user_metadata?.full_name as string) ||
          (user.user_metadata?.name as string) ||
          user.email ||
          "";
        setUser({ id: user.id, name: metadataName });
      } else {
        setUser(null);
      }
      setLoaded(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const metadataName =
          (session.user.user_metadata?.full_name as string) ||
          (session.user.user_metadata?.name as string) ||
          session.user.email ||
          "";
        setUser({ id: session.user.id, name: metadataName });
      } else {
        setUser(null);
      }
      setLoaded(true);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  if (!loaded) {
    return (
      <div className="flex gap-2">
        <Button asChild size="sm" variant={"outline"}>
          <Link href={`/${locale}/auth/login`}>{signInLabel}</Link>
        </Button>
        <Button asChild size="sm" variant={"default"}>
          <Link href={`/${locale}/auth/sign-up`}>{signUpLabel}</Link>
        </Button>
      </div>
    );
  }

  return user ? (
    <div className="flex items-center gap-4">
      <Link
        href={`/${locale}/protected`}
        className="max-w-[140px] truncate hover:text-brand-primary font-medium text-sm"
      >
        {user.name}
      </Link>
      <LogoutButton locale={locale} label={logoutLabel} />
    </div>
  ) : (
    <div className="flex gap-2">
      <Button asChild size="sm" variant={"outline"}>
        <Link href={`/${locale}/auth/login`}>{signInLabel}</Link>
      </Button>
      <Button asChild size="sm" variant={"default"}>
        <Link href={`/${locale}/auth/sign-up`}>{signUpLabel}</Link>
      </Button>
    </div>
  );
}
