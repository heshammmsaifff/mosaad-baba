import { NextResponse } from "next/server";
import { toMarket } from "@/lib/market";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isStaff } from "@/lib/auth";
import { toLocale } from "@/i18n/config";
import {
  STORE_TIMEZONE,
  buildOrdersWorkbook,
  exportFileName,
  isOrderStatus,
  zonedDayStartIso,
  type ExportOrder,
  type OrderExportFilters,
  type OrderStatus,
} from "@/lib/orders-export";

export const dynamic = "force-dynamic";

/**
 * Exports the orders table as .xlsx, honouring the same date-range and status
 * filters the dashboard list uses. Admin-only, matching /dashboard/orders.
 *
 * Query params: `from`, `to` (yyyy-mm-dd, inclusive, store timezone),
 * `status` (one order status, omitted = all), `locale` (ar | en).
 */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user || !isStaff(user.role)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 403 });
  }

  const url = new URL(req.url);
  const locale = toLocale(url.searchParams.get("locale") ?? "ar");
  const market = toMarket(url.searchParams.get("market"));
  const isAr = locale === "ar";

  const rawFrom = url.searchParams.get("from")?.trim() || null;
  const rawTo = url.searchParams.get("to")?.trim() || null;
  const rawStatus = url.searchParams.get("status")?.trim() || null;

  const fromIso = rawFrom ? zonedDayStartIso(rawFrom, STORE_TIMEZONE) : null;
  // `to` is inclusive → take everything before the start of the following day.
  const toIso = rawTo ? zonedDayStartIso(rawTo, STORE_TIMEZONE, 1) : null;

  if ((rawFrom && !fromIso) || (rawTo && !toIso)) {
    return NextResponse.json(
      { error: isAr ? "صيغة التاريخ غير صحيحة." : "Invalid date format." },
      { status: 400 },
    );
  }

  let status: OrderStatus | null = null;
  if (rawStatus && rawStatus !== "all") {
    if (!isOrderStatus(rawStatus)) {
      return NextResponse.json(
        { error: isAr ? "حالة طلب غير معروفة." : "Unknown order status." },
        { status: 400 },
      );
    }
    status = rawStatus;
  }

  const supabase = await createClient();
  let query = supabase
    .from("mb_orders")
    .select("*")
    .eq("market", market)
    .order("created_at", { ascending: false });

  if (fromIso) query = query.gte("created_at", fromIso);
  if (toIso) query = query.lt("created_at", toIso);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const filters: OrderExportFilters = { from: rawFrom, to: rawTo, status };
  const workbook = await buildOrdersWorkbook(
    (data as ExportOrder[]) ?? [],
    filters,
    locale,
  );

  return new NextResponse(new Uint8Array(workbook), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${exportFileName(filters)}"`,
      "Content-Length": String(workbook.byteLength),
      "Cache-Control": "no-store",
    },
  });
}
