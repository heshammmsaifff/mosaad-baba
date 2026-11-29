import { createClient } from "@/lib/supabase/server";
import { ContactMessagesList, type ContactMessage } from "@/components/dashboard/contact-messages-list";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { requireAdminPage } from "@/lib/auth";
import { toMarket } from "@/lib/market";

export default async function ContactMessagesAdminPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  await requireAdminPage(locale);
  const dict = await getDictionary(locale, market);

  // Fetch messages from Supabase server-side
  const supabase = await createClient();
  const { data: messages } = await supabase
    .from("mb_contact_messages")
    .select("*")
    .order("created_at", { ascending: false });

  const typedMessages: ContactMessage[] = (messages as ContactMessage[]) ?? [];

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-arabic text-3xl font-bold text-brand-text">
            {dict.dashboard.contactMessages}
          </h1>
        </div>
        <div className="bg-brand-secondary text-brand-bg px-4 py-2 text-sm font-bold rounded-sharp">
          {typedMessages.length} {locale === "ar" ? "رسالة" : "Messages"}
        </div>
      </div>

      {typedMessages.length === 0 ? (
        <p className="text-brand-text/60">
          {locale === "ar" ? "لا توجد رسائل تواصل بعد." : "No contact messages found."}
        </p>
      ) : (
        <ContactMessagesList locale={locale} messages={typedMessages} dict={dict.dashboard} />
      )}
    </div>
  );
}
