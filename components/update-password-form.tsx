"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export type UpdatePasswordDict = {
  title: string;
  subtitle: string;
  newPassword: string;
  confirmPassword?: string;
  submit: string;
  loading: string;
  passwordMismatch?: string;
  passwordTooShort?: string;
  success?: string;
};

export function UpdatePasswordForm({
  locale,
  dict,
  className,
  ...props
}: {
  locale: string;
  dict: UpdatePasswordDict;
} & React.ComponentPropsWithoutRef<"div">) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();

    // Check if session exists currently or via URL auth token
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setHasSession(true);
      }
      setCheckingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setHasSession(true);
      }
      setCheckingSession(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError(dict.passwordTooShort || "Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError(dict.passwordMismatch || "Passwords do not match");
      return;
    }

    const supabase = createClient();
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccessMessage(dict.success || "Password updated successfully!");
      setTimeout(() => {
        router.push(`/${locale}/protected`);
      }, 1500);
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm text-muted-foreground animate-pulse">
              جاري التحقق من رابط تعيين كلمة المرور…
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!hasSession) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl text-red-600">
              رابط غير صالح أو انتهت صلاحيته
            </CardTitle>
            <CardDescription>
              انتهت صلاحية رابط إعادة تعيين كلمة المرور أو تم استخدامه بالفعل.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Link
              href={`/${locale}/auth/forgot-password`}
              className="inline-flex w-full items-center justify-center rounded-sharp bg-brand-primary py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-secondary"
            >
              طلب رابط جديد لإعادة التعيين
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{dict.title}</CardTitle>
          <CardDescription>{dict.subtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdatePassword}>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="password">{dict.newPassword}</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="confirmPassword">
                  {dict.confirmPassword || dict.newPassword}
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              {successMessage && (
                <p className="text-sm font-medium text-emerald-600">
                  {successMessage}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? dict.loading : dict.submit}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
