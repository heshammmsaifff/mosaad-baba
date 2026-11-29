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
import { SocialAuthButtons, type SocialDict } from "@/components/social-auth-buttons";
import Image from "next/image";
import Link from "@/components/market/market-link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export type LoginDict = {
  title: string;
  subtitle: string;
  email: string;
  password: string;
  forgot: string;
  submit: string;
  loading: string;
  noAccount: string;
  signUpLink: string;
};

export function LoginForm({
  locale,
  dict,
  social,
  className,
  ...props
}: {
  locale: string;
  dict: LoginDict;
  social: SocialDict;
  className?: string;
} & React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      router.push(`/${locale}/protected`);
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <div className="flex justify-center">
        <Link href={`/${locale}`}>
          <Image
            src="/logo-with-text.png"
            alt="Logo"
            width={120}
            height={120}
            style={{ width: "auto", height: "auto" }}
            className="rounded-sharp object-cover shadow-sm border border-brand-secondary/15"
          />
        </Link>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{dict.title}</CardTitle>
          <CardDescription>{dict.subtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin}>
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
              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label htmlFor="password">{dict.password}</Label>
                  <Link
                    href={`/${locale}/auth/forgot-password`}
                    className="ms-auto inline-block text-sm underline-offset-4 hover:underline"
                  >
                    {dict.forgot}
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? dict.loading : dict.submit}
              </Button>
            </div>
            <div className="mt-4 text-center text-sm">
              {dict.noAccount}{" "}
              <Link
                href={`/${locale}/auth/sign-up`}
                className="underline underline-offset-4"
              >
                {dict.signUpLink}
              </Link>
            </div>
          </form>
          <div className="mt-6">
            <SocialAuthButtons
              locale={locale}
              dict={social}
              providers={["google"]}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
