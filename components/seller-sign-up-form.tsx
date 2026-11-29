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
import Image from "next/image";
import Link from "@/components/market/market-link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMarket } from "@/components/market/market-provider";
import { Store } from "lucide-react";

export type SellerSignUpDict = {
  title: string;
  subtitle: string;
  approvalNote: string;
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
  termsAgree: string;
  termsLink: string;
};

/**
 * Dedicated seller registration: every field is required and there is no
 * Google/Facebook option — sellers must register with their real data.
 * The account starts as "pending" until an admin approves it.
 */
export function SellerSignUpForm({
  locale,
  dict,
  className,
  ...props
}: {
  locale: string;
  dict: SellerSignUpDict;
  className?: string;
} & React.ComponentPropsWithoutRef<"div">) {
  const market = useMarket();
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
            full_name: fullName.trim(),
            phone: phone.trim(),
            city: city.trim(),
            // Creates the profile as role=seller, seller_status=pending.
            wants_seller: "true",
            // Sellers belong to the market they signed up on.
            market,
            // Merchant agreement tracking
            agreement_version: "1.0",
            agreement_agreed_at: new Date().toISOString(),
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
          <CardTitle className="flex items-center gap-2 text-2xl">
            <Store size={22} className="text-brand-primary" />
            {dict.title}
          </CardTitle>
          <CardDescription>{dict.subtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-5 rounded-sharp border border-brand-secondary/20 bg-brand-secondary/5 px-3 py-2.5 text-xs leading-relaxed text-brand-text/70">
            {dict.approvalNote}
          </p>
          <form onSubmit={handleSignUp}>
            <div className="flex flex-col gap-5">
              <div className="grid gap-2">
                <Label htmlFor="seller-full-name">{dict.fullName} *</Label>
                <Input
                  id="seller-full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="seller-phone">{dict.phone} *</Label>
                <Input
                  id="seller-phone"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="seller-city">{dict.city} *</Label>
                <Input
                  id="seller-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="seller-email">{dict.email} *</Label>
                <Input
                  id="seller-email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="seller-password">{dict.password} *</Label>
                <Input
                  id="seller-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="seller-repeat-password">{dict.repeatPassword} *</Label>
                <Input
                  id="seller-repeat-password"
                  type="password"
                  required
                  value={repeatPassword}
                  onChange={(e) => setRepeatPassword(e.target.value)}
                />
              </div>

              {/* Required agreement to the merchant agreement */}
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  required
                  className="mt-0.5 h-4 w-4 accent-brand-primary"
                />
                <span className="text-sm text-brand-text/80">
                  {dict.termsAgree}{" "}
                  <Link
                    href={`/${locale}/policies/merchant-agreement`}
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
        </CardContent>
      </Card>
    </div>
  );
}
