import "server-only";
import { createClient } from "@/lib/supabase/server";

export type DonationKind = "wallet" | "instapay";

export type DonationMethod = {
  id: string;
  kind: DonationKind;
  label: string;
  value: string;
  is_visible: boolean;
  sort_order: number;
};

const COLS = "id, kind, label, value, is_visible, sort_order";

/** Visible donation channels for the public donate page. */
export async function getVisibleDonationMethods(): Promise<DonationMethod[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_donation_methods")
    .select(COLS)
    .eq("is_visible", true)
    .order("sort_order", { ascending: true });
  return (data as DonationMethod[]) ?? [];
}

/** All donation channels for the admin dashboard (staff RLS). */
export async function getAllDonationMethods(): Promise<DonationMethod[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_donation_methods")
    .select(COLS)
    .order("sort_order", { ascending: true });
  return (data as DonationMethod[]) ?? [];
}

/** How many times the donate page has been opened (admin metric). */
export async function getDonationPageViews(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_metrics")
    .select("count")
    .eq("metric_key", "donation_page_views")
    .maybeSingle();
  return data ? Number((data as { count: number }).count) : 0;
}
