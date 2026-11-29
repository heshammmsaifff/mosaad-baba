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

export type SignUpDict = {
  title: string;
  subtitle: string;
  fullName: string;
  phone: string;
  city: string;
  email: string;
  password: string;
  repeatPassword: string;
  submit: string;
  loading: string;
  haveAccount: string;
  loginLink: string;
  passwordMismatch: string;
  optional: string;
  termsAgree: string;
  termsLink: string;
};

export function SignUpForm({
  locale,
  dict,
  social,
  className,
  ...props
}: {
  locale: string;
  dict: SignUpDict;
  social: SocialDict;
  className?: string;
} & React.ComponentPropsWithoutRef<"div">) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    if (password !== repeatPassword) {
      setError(dict.passwordMismatch);
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/${locale}/protected`,
          data: {
            full_name: fullName.trim() || null,
            phone: phone.trim() || null,
            city: city.trim() || null,
          },
        },
      });
      if (error) throw error;
      router.push(`/${locale}/auth/sign-up-success`);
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
          <form onSubmit={handleSignUp}>
            <div className="flex flex-col gap-5">
              <div className="grid gap-2">
                <Label htmlFor="full-name">{dict.fullName}</Label>
                <Input
                  id="full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="phone">
                  {dict.phone}{" "}
                  <span className="text-xs text-brand-text/50">
                    ({dict.optional})
                  </span>
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="city">
                  {dict.city}{" "}
                  <span className="text-xs text-brand-text/50">
                    ({dict.optional})
                  </span>
                </Label>
                <Input
                  id="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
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
                <Label htmlFor="password">{dict.password}</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="repeat-password">{dict.repeatPassword}</Label>
                <Input
                  id="repeat-password"
                  type="password"
                  required
                  value={repeatPassword}
                  onChange={(e) => setRepeatPassword(e.target.value)}
                />
              </div>
              {/* Required agreement to the store terms & policies */}
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  required
                  className="mt-0.5 h-4 w-4 accent-brand-primary"
                />
                <span className="text-sm text-brand-text/80">
                  {dict.termsAgree}{" "}
                  <Link
                    href={`/${locale}/policies`}
                    target="_blank"
                    className="font-semibold text-brand-primary underline underline-offset-4"
                  >
                    {dict.termsLink}
                  </Link>
                </span>
              </label>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? dict.loading : dict.submit}
              </Button>
            </div>
            <div className="mt-4 text-center text-sm">
              {dict.haveAccount}{" "}
              <Link
                href={`/${locale}/auth/login`}
                className="underline underline-offset-4"
              >
                {dict.loginLink}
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
