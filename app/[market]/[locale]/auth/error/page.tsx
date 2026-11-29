import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "@/components/market/market-link";
import { Suspense } from "react";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

async function ErrorContent({
  searchParams,
  t,
}: {
  searchParams: Promise<{ error: string }>;
  t: Dictionary["auth"]["errorPage"];
}) {
  const params = await searchParams;

  return (
    <p className="text-sm text-muted-foreground">
      {params?.error ? `${t.codeError}: ${params.error}` : t.unspecified}
    </p>
  );
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ market: string; locale: string }>;
  searchParams: Promise<{ error: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const t = dict.auth.errorPage;

  return (
    <div className="w-full max-w-sm">
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{t.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <Suspense>
              <ErrorContent searchParams={searchParams} t={t} />
            </Suspense>
            <Link
              href={`/${locale}/auth/login`}
              className="mt-5 inline-block rounded-sharp bg-brand-secondary px-5 py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary"
            >
              {t.backToLogin}
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
