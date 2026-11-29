import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "@/components/market/market-link";
import { MailCheck } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function Page({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const t = dict.auth.signUpSuccess;

  return (
    <div className="w-full max-w-sm">
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-sharp bg-brand-primary/10 text-brand-primary">
              <MailCheck size={24} />
            </span>
            <CardTitle className="text-2xl">{t.title}</CardTitle>
            <CardDescription>{t.subtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{t.body}</p>
            <Link
              href={`/${locale}/auth/login`}
              className="mt-5 inline-block rounded-sharp bg-brand-secondary px-5 py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary"
            >
              {t.loginCta}
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
