"use server";

import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { requestMarket } from "@/lib/market-server";
import { toLocale } from "@/i18n/config";

/**
 * Called by the mobile app after the device registers for push. Links the
 * token to the signed-in user (if any) so order updates can reach them; a
 * guest's token is kept too and gets linked once they sign in on the device.
 */
export async function savePushToken(
  token: string,
  platform: string,
  locale: string,
): Promise<void> {
  if (!token || token.length > 4096) return;
  if (platform !== "android" && platform !== "ios") return;
  const db = createServiceClient();
  if (!db) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  await db.from("mb_push_tokens").upsert(
    {
      token,
      platform,
      user_id: user?.id ?? null,
      market: await requestMarket(),
      locale: toLocale(locale),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "token" },
  );
}
