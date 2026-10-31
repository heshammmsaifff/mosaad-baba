import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { SellerStatus } from "@/lib/auth";

/** One order's slice belonging to the calling seller (from mb_seller_sales). */
export type SellerSaleRow = {
  order_number: number;
  created_at: string;
  status: string;
  items: {
    product_id?: string;
    name_ar?: string;
    name_en?: string;
    name?: string;
    price?: number;
    quantity?: number;
    free_qty?: number;
    seller_deduction?: number;
  }[];
  seller_total: number;
};

/** The signed-in seller's sales (their items only — no customer data). */
export async function getSellerSales(): Promise<SellerSaleRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("mb_seller_sales");
  // The seller carries the cost of free offer pieces.
  return ((data as SellerSaleRow[]) ?? []).map((row) => ({
    ...row,
    seller_total:
      Number(row.seller_total) -
      row.items.reduce((sum, it) => sum + Number(it.seller_deduction ?? 0), 0),
  }));
}

export type SellerProfileRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  city: string | null;
  seller_status: SellerStatus;
  created_at: string;
  product_count: number;
};

/** All seller accounts for the admin approval page (admin RLS). */
export async function getAllSellers(): Promise<SellerProfileRow[]> {
  const supabase = await createClient();
  const [{ data: profiles }, { data: products }] = await Promise.all([
    supabase
      .from("mb_profiles")
      .select("id, full_name, phone, city, seller_status, created_at")
      .eq("role", "seller")
      .order("created_at", { ascending: false }),
    supabase.from("mb_products").select("seller_id").not("seller_id", "is", null),
  ]);

  const counts = new Map<string, number>();
  for (const p of (products as { seller_id: string }[]) ?? []) {
    counts.set(p.seller_id, (counts.get(p.seller_id) ?? 0) + 1);
  }

  return ((profiles as Omit<SellerProfileRow, "product_count">[]) ?? []).map(
    (p) => ({ ...p, product_count: counts.get(p.id) ?? 0 }),
  );
}

export type AccountRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: "user" | "employee";
  created_at: string;
};

export async function getUsersAndEmployees(): Promise<AccountRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("mb_list_accounts");
  return (data as AccountRow[]) ?? [];
}

export type SellerFilterOption = { id: string; full_name: string | null };

/** Lightweight list of approved sellers for the admin products filter dropdown. */
export async function getApprovedSellersForFilter(): Promise<SellerFilterOption[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_profiles")
    .select("id, full_name")
    .eq("role", "seller")
    .eq("seller_status", "approved")
    .order("full_name", { ascending: true });
  return (data as SellerFilterOption[]) ?? [];
}

