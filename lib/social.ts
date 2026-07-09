import "server-only";
import { createAnonClient } from "@/lib/supabase/anon";
import { createClient } from "@/lib/supabase/server";
import type { SocialLink } from "@/lib/social-types";

const COLS = "id, platform, value, is_visible, sort_order";

/** Visible channels for the storefront (footer, floating button). */
export async function getVisibleSocialLinks(): Promise<SocialLink[]> {
  try {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_social_links")
      .select(COLS)
      .eq("is_visible", true)
      .order("sort_order", { ascending: true });
    return (data as SocialLink[]) ?? [];
  } catch {
    return [];
  }
}

/** Every configured channel, hidden ones included (admin dashboard; staff RLS). */
export async function getAllSocialLinks(): Promise<SocialLink[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_social_links")
    .select(COLS)
    .order("sort_order", { ascending: true });
  return (data as SocialLink[]) ?? [];
}
