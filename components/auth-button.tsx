import Link from "next/link";
import { Button } from "./ui/button";
import { getSessionUser } from "@/lib/auth";
import { LogoutButton } from "./logout-button";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";

export async function AuthButton({ locale: rawLocale }: { locale: string }) {
  const user = await getSessionUser();
  const locale = toLocale(rawLocale);
  const dict = await getDictionary(locale);

  return user ? (
    <div className="flex items-center gap-4">
      <Link
        href={`/${locale}/protected`}
        className="max-w-[140px] truncate hover:text-brand-primary"
      >
        {user.fullName || user.email}
      </Link>
      <LogoutButton locale={locale} label={dict.auth.logout} />
    </div>
  ) : (
    <div className="flex gap-2">
      <Button asChild size="sm" variant={"outline"}>
        <Link href={`/${locale}/auth/login`}>{dict.auth.signIn}</Link>
      </Button>
      <Button asChild size="sm" variant={"default"}>
        <Link href={`/${locale}/auth/sign-up`}>{dict.auth.signUpBtn}</Link>
      </Button>
    </div>
  );
}
