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
import Link from "@/components/market/market-link";
import { useState } from "react";

export type ForgotDict = {
  title: string;
  subtitle: string;
  email: string;
  submit: string;
  loading: string;
  backToLogin: string;
  loginLink: string;
  sentTitle: string;
  sentSubtitle: string;
  sentBody: string;
};

export function ForgotPasswordForm({
  locale,
  dict,
  className,
  ...props
}: { locale: string; dict: ForgotDict } & React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const origin = window.location.origin.replace(/\/$/, "");
      const nextPath = `/${locale}/auth/update-password`;
      const redirectTo = `${origin}/${locale}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });
      if (error) throw error;
      setSuccess(true);
    } catch (error: unknown) {
      console.error("Forgot Password Error:", error);
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      {success ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{dict.sentTitle}</CardTitle>
            <CardDescription>{dict.sentSubtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{dict.sentBody}</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{dict.title}</CardTitle>
            <CardDescription>{dict.subtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleForgotPassword}>
              <div className="flex flex-col gap-6">
                <div className="grid gap-2">
                  <Label htmlFor="email">{dict.email}</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {error && <p className="text-sm text-red-500">{error}</p>}
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? dict.loading : dict.submit}
                </Button>
              </div>
              <div className="mt-4 text-center text-sm">
                {dict.backToLogin}{" "}
                <Link
                  href={`/${locale}/auth/login`}
                  className="underline underline-offset-4"
                >
                  {dict.loginLink}
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
