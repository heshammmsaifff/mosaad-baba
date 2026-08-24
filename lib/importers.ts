import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getActiveImportersCached } from "@/lib/cached";
import type { Importer, ImporterOrder } from "@/lib/importer-types";

/** Active importers for authenticated traders/sellers and staff. */
export async function getActiveImporters(): Promise<Importer[]> {
  try {
    return await getActiveImportersCached();
  } catch {
    return [];
  }
}

/** All importers (including inactive ones) for the dashboard staff view. */
export async function getAllImporters(): Promise<Importer[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("mb_importers")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    return (data as Importer[]) ?? [];
  } catch {
    return [];
  }
}

/** Get single importer by ID. */
export async function getImporterById(id: string): Promise<Importer | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("mb_importers")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return (data as Importer) ?? null;
  } catch {
    return null;
  }
}

/** All trader order requests for the dashboard staff view. */
export async function getAllImporterOrders(): Promise<ImporterOrder[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("mb_importer_orders")
      .select("*")
      .order("created_at", { ascending: false });
    return (data as ImporterOrder[]) ?? [];
  } catch {
    return [];
  }
}

/** Trader's own submitted orders. */
export async function getMyImporterOrders(traderId: string): Promise<ImporterOrder[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("mb_importer_orders")
      .select("*")
      .eq("trader_id", traderId)
      .order("created_at", { ascending: false });
    return (data as ImporterOrder[]) ?? [];
  } catch {
    return [];
  }
}
