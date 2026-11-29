import { toLocale } from "@/i18n/config";

export default async function RecoveryPage({
  params,
  searchParams,
}: {
  params: Promise<{ market: string; locale: string }>;
  searchParams: Promise<{ token_hash?: string }>;
}) {
  const locale = toLocale((await params).locale);
  const { token_hash } = await searchParams;
  const isArabic = locale === "ar";

  return (
    <div className="w-full max-w-sm rounded-sharp border border-brand-secondary/15 bg-white p-6 text-center">
      <h1 className="text-xl font-bold">
        {isArabic ? "تأكيد استعادة الحساب" : "Confirm account recovery"}
      </h1>
      <p className="mt-3 text-sm text-brand-text/70">
        {token_hash
          ? isArabic
            ? "اضغط الزر لتأكيد الرابط واختيار كلمة مرور جديدة."
            : "Confirm this link to choose a new password."
          : isArabic
            ? "رابط الاستعادة غير مكتمل. اطلب رابطًا جديدًا من صفحة تسجيل الدخول."
            : "This recovery link is incomplete. Request a new link from sign in."}
      </p>
      {token_hash && (
        <form action={`/${locale}/auth/confirm`} method="GET" className="mt-6">
          <input type="hidden" name="token_hash" value={token_hash} />
          <input type="hidden" name="type" value="recovery" />
          <input
            type="hidden"
            name="next"
            value={`/${locale}/auth/update-password`}
          />
          <button
            type="submit"
            className="w-full rounded-sharp bg-brand-primary px-5 py-2.5 font-medium text-brand-bg transition-colors hover:bg-brand-secondary"
          >
            {isArabic ? "تأكيد الرابط" : "Confirm link"}
          </button>
        </form>
      )}
    </div>
  );
}
