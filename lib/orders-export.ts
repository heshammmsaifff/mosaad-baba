import "server-only";
import ExcelJS from "exceljs";
import type { Order, OrderItem } from "@/components/dashboard/orders-list";

/** Store timezone — order dates are filtered and printed as Egypt local time. */
export const STORE_TIMEZONE = "Africa/Cairo";

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "completed",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderExportFilters = {
  /** Inclusive start day, `yyyy-mm-dd` in store time. */
  from?: string | null;
  /** Inclusive end day, `yyyy-mm-dd` in store time. */
  to?: string | null;
  /** `null` / omitted means every status. */
  status?: OrderStatus | null;
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return ORDER_STATUSES.includes(value as OrderStatus);
}

/** Offset (ms) between `timeZone` and UTC at the given instant, DST included. */
function tzOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);

  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
  );
  return asUtc - date.getTime();
}

/**
 * UTC instant for midnight of `yyyy-mm-dd` (+ `dayOffset` days) in `timeZone`.
 * Returns null when the input is not a plain calendar date.
 */
export function zonedDayStartIso(
  dateStr: string,
  timeZone: string,
  dayOffset = 0,
): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;

  const naive = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + dayOffset);
  // Two passes so a DST change on the target day still resolves correctly.
  let ts = naive - tzOffsetMs(new Date(naive), timeZone);
  ts = naive - tzOffsetMs(new Date(ts), timeZone);
  return new Date(ts).toISOString();
}

/**
 * Excel has no timezone concept, so shift the instant by the store offset and
 * hand Excel a Date whose UTC fields read as Cairo wall-clock time. Keeping it
 * a real date (not text) lets staff sort and filter the column in Excel.
 */
export function storeWallClockDate(iso: string): Date | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getTime() + tzOffsetMs(d, STORE_TIMEZONE));
}

/** Latin digits in both locales — Arabic-Indic numerals are awkward in a spreadsheet. */
export function formatStoreDate(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    timeZone: STORE_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function translateOrderStatus(status: string, locale: string): string {
  const ar: Record<string, string> = {
    pending: "قيد الانتظار",
    processing: "تحت المعالجة",
    shipped: "تم الشحن",
    completed: "مكتمل",
    cancelled: "ملغي",
  };
  const en: Record<string, string> = {
    pending: "Pending",
    processing: "Processing",
    shipped: "Shipped",
    completed: "Completed",
    cancelled: "Cancelled",
  };
  return (locale === "ar" ? ar : en)[status] ?? status;
}

function translatePaymentMethod(method: string | null, locale: string): string {
  if (!method) return "";
  const ar: Record<string, string> = { cod: "الدفع عند الاستلام", card: "بطاقة", online: "أونلاين" };
  const en: Record<string, string> = { cod: "Cash on delivery", card: "Card", online: "Online" };
  return (locale === "ar" ? ar : en)[method] ?? method;
}

function translatePaymentStatus(status: string | null, locale: string): string {
  if (!status) return "";
  const ar: Record<string, string> = { unpaid: "غير مدفوع", paid: "مدفوع", failed: "فشل", refunded: "مسترجع" };
  const en: Record<string, string> = { unpaid: "Unpaid", paid: "Paid", failed: "Failed", refunded: "Refunded" };
  return (locale === "ar" ? ar : en)[status] ?? status;
}

/** Row shape as stored, including the payment columns the list view ignores. */
export type ExportOrder = Order & {
  coupon_code?: string | null;
  discount_amount?: number | null;
  b2g1_discount?: number | null;
  shipping_fee?: number | null;
  payment_method?: string | null;
  payment_status?: string | null;
};

function itemsOf(order: ExportOrder): OrderItem[] {
  return Array.isArray(order.items) ? order.items : [];
}

/** One line per product: `name ×qty — size / colour — price`. */
function describeItems(order: ExportOrder, locale: string): string {
  const isAr = locale === "ar";
  return itemsOf(order)
    .map((item) => {
      const name = (isAr ? item.name_ar : item.name_en) || item.name_ar || item.name_en || "";
      const color = isAr ? item.color_name_ar : item.color_name_en;
      const details = [item.size, color].filter(Boolean).join(" / ");
      const suffix = details ? ` — ${details}` : "";
      return `${name}${suffix} × ${item.quantity} = ${Number(item.price) * Number(item.quantity)}`;
    })
    .join("\n");
}

function totalUnits(order: ExportOrder): number {
  return itemsOf(order).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

type ColumnDef = {
  header: string;
  width: number;
  value: (order: ExportOrder) => string | number | Date | null;
  /** Centre-aligned + numeric format. */
  numeric?: boolean;
  /** Excel date format applied to the cell. */
  dateFmt?: string;
};

function columns(locale: string): ColumnDef[] {
  const isAr = locale === "ar";
  return [
    {
      header: isAr ? "رقم الطلب" : "Order #",
      width: 12,
      value: (o) => o.order_number,
      numeric: true,
    },
    {
      header: isAr ? "تاريخ الطلب" : "Order date",
      width: 20,
      value: (o) => storeWallClockDate(o.created_at) ?? "",
      dateFmt: "dd/mm/yyyy hh:mm",
    },
    { header: isAr ? "اسم العميل" : "Customer", width: 24, value: (o) => o.full_name ?? "" },
    { header: isAr ? "رقم الهاتف" : "Phone", width: 16, value: (o) => o.phone ?? "" },
    { header: isAr ? "البريد الإلكتروني" : "Email", width: 26, value: (o) => o.email ?? "" },
    { header: isAr ? "المحافظة" : "City", width: 16, value: (o) => o.city ?? "" },
    {
      header: isAr ? "العنوان بالتفصيل" : "Address",
      width: 36,
      value: (o) => o.shipping_address ?? "",
    },
    {
      header: isAr ? "المنتجات" : "Products",
      width: 46,
      value: (o) => describeItems(o, locale),
    },
    {
      header: isAr ? "عدد القطع" : "Units",
      width: 10,
      value: (o) => totalUnits(o),
      numeric: true,
    },
    { header: isAr ? "كود الخصم" : "Coupon", width: 14, value: (o) => o.coupon_code ?? "" },
    {
      header: isAr ? "قيمة الخصم" : "Discount",
      width: 12,
      value: (o) => Number(o.discount_amount ?? 0),
      numeric: true,
    },
    {
      header: isAr ? "خصم عرض 2+1" : "B2G1 Discount",
      width: 12,
      value: (o) => Number(o.b2g1_discount ?? 0),
      numeric: true,
    },
    {
      header: isAr ? "مصاريف الشحن" : "Shipping",
      width: 12,
      value: (o) => Number(o.shipping_fee ?? 0),
      numeric: true,
    },
    {
      header: isAr ? "الإجمالي" : "Total",
      width: 14,
      value: (o) => Number(o.total_price ?? 0),
      numeric: true,
    },
    {
      header: isAr ? "طريقة الدفع" : "Payment method",
      width: 18,
      value: (o) => translatePaymentMethod(o.payment_method ?? null, locale),
    },
    {
      header: isAr ? "حالة الدفع" : "Payment status",
      width: 14,
      value: (o) => translatePaymentStatus(o.payment_status ?? null, locale),
    },
    {
      header: isAr ? "حالة الطلب" : "Order status",
      width: 16,
      value: (o) => translateOrderStatus(o.status, locale),
    },
  ];
}

/** Human-readable description of the applied filters, printed above the table. */
export function describeFilters(
  filters: OrderExportFilters,
  locale: string,
  count: number,
): string {
  const isAr = locale === "ar";
  const parts: string[] = [];

  if (filters.from && filters.to) {
    parts.push(isAr ? `من ${filters.from} إلى ${filters.to}` : `From ${filters.from} to ${filters.to}`);
  } else if (filters.from) {
    parts.push(isAr ? `من ${filters.from}` : `From ${filters.from}`);
  } else if (filters.to) {
    parts.push(isAr ? `حتى ${filters.to}` : `Until ${filters.to}`);
  } else {
    parts.push(isAr ? "كل التواريخ" : "All dates");
  }

  parts.push(
    filters.status
      ? `${isAr ? "الحالة" : "Status"}: ${translateOrderStatus(filters.status, locale)}`
      : isAr
        ? "كل الحالات"
        : "All statuses",
  );

  parts.push(`${isAr ? "عدد الطلبات" : "Orders"}: ${count}`);
  return parts.join(" • ");
}

/** Builds the .xlsx workbook for the filtered orders. */
export async function buildOrdersWorkbook(
  orders: ExportOrder[],
  filters: OrderExportFilters,
  locale: string,
): Promise<Buffer> {
  const isAr = locale === "ar";
  const cols = columns(locale);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Mosaad Baba";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(isAr ? "الطلبات" : "Orders", {
    views: [{ rightToLeft: isAr, state: "frozen", ySplit: 3 }],
  });

  // Row 1: title. Row 2: applied filters. Row 3: column headers.
  sheet.mergeCells(1, 1, 1, cols.length);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = isAr ? "تقرير الطلبات — مسعد بابا" : "Orders report — Mosaad Baba";
  titleCell.font = { bold: true, size: 14, color: { argb: "FF1F2933" } };
  titleCell.alignment = { vertical: "middle", horizontal: isAr ? "right" : "left" };
  sheet.getRow(1).height = 24;

  sheet.mergeCells(2, 1, 2, cols.length);
  const filterCell = sheet.getCell(2, 1);
  filterCell.value = describeFilters(filters, locale, orders.length);
  filterCell.font = { size: 10, color: { argb: "FF667085" } };
  filterCell.alignment = { vertical: "middle", horizontal: isAr ? "right" : "left" };

  const headerRow = sheet.getRow(3);
  cols.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC85A32" } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    sheet.getColumn(i + 1).width = col.width;
  });
  headerRow.height = 22;

  orders.forEach((order) => {
    const row = sheet.addRow(cols.map((col) => col.value(order)));
    row.alignment = {
      vertical: "top",
      horizontal: isAr ? "right" : "left",
      wrapText: true,
    };
    cols.forEach((col, i) => {
      const cell = row.getCell(i + 1);
      if (col.numeric) {
        cell.alignment = { vertical: "top", horizontal: "center" };
        cell.numFmt = col.header === (isAr ? "رقم الطلب" : "Order #") ? "0" : "#,##0.00";
      } else if (col.dateFmt) {
        cell.alignment = { vertical: "top", horizontal: "center" };
        cell.numFmt = col.dateFmt;
      }
    });
  });

  // Totals row so the sheet is usable without extra spreadsheet work.
  if (orders.length > 0) {
    const totalIndex = cols.findIndex((c) => c.header === (isAr ? "الإجمالي" : "Total"));
    const unitsIndex = cols.findIndex((c) => c.header === (isAr ? "عدد القطع" : "Units"));
    const totalsRow = sheet.addRow([]);
    totalsRow.getCell(1).value = isAr ? "الإجمالي" : "Total";
    totalsRow.getCell(1).font = { bold: true };
    if (unitsIndex >= 0) {
      const cell = totalsRow.getCell(unitsIndex + 1);
      cell.value = orders.reduce((sum, o) => sum + totalUnits(o), 0);
      cell.font = { bold: true };
      cell.alignment = { horizontal: "center" };
    }
    if (totalIndex >= 0) {
      const cell = totalsRow.getCell(totalIndex + 1);
      cell.value = orders.reduce((sum, o) => sum + Number(o.total_price ?? 0), 0);
      cell.numFmt = "#,##0.00";
      cell.font = { bold: true };
      cell.alignment = { horizontal: "center" };
    }
    totalsRow.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
    });
  }

  sheet.autoFilter = {
    from: { row: 3, column: 1 },
    to: { row: 3, column: cols.length },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

/** `orders-2026-01-01_2026-01-31-pending.xlsx` style filename. */
export function exportFileName(filters: OrderExportFilters): string {
  const range =
    filters.from || filters.to
      ? `-${filters.from ?? "start"}_${filters.to ?? "today"}`
      : "-all";
  const status = filters.status ? `-${filters.status}` : "";
  return `orders${range}${status}.xlsx`;
}
