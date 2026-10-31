"use server";

import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { deleteOwnedAssets, listOwnedAssets } from "@/lib/cloudinary";
import {
  cleanupBlockedReason,
  countMissingReferences,
  extractCloudinaryUrls,
  findUnused,
  type UsageReport,
} from "@/lib/cloudinary-assets";

/**
 * Uploads happen inside the save action before the row is written, so a
 * brand-new file can briefly look unreferenced. Anything younger than this is
 * never touched.
 */
const GRACE_MS = 24 * 60 * 60 * 1000;

export type CleanupSummary = {
  ok: boolean;
  error?: string;
  totalAssets: number;
  totalBytes: number;
  referencedFound: number;
  unusedCount: number;
  unusedBytes: number;
  tooRecent: number;
  byFolder: UsageReport["byFolder"];
  /** A few of the files that would be removed, so the admin can eyeball them. */
  preview: { url: string; bytes: number; folder: string }[];
};

export type DeleteResult = {
  ok: boolean;
  error?: string;
  deleted: number;
  failed: number;
  freedBytes: number;
};

const EMPTY: Omit<CleanupSummary, "ok"> = {
  totalAssets: 0,
  totalBytes: 0,
  referencedFound: 0,
  unusedCount: 0,
  unusedBytes: 0,
  tooRecent: 0,
  byFolder: {},
  preview: [],
};

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user || !isAdmin(user.role)) throw new Error("UNAUTHORIZED");
  return user;
}

/**
 * Builds the report from scratch. Always called server-side — the delete
 * action re-runs it rather than trusting a list sent back by the browser.
 */
/**
 * Reads the image columns directly, page by page, as a second opinion on the
 * reference list. Deliberately a different code path from the RPC: if either
 * one is ever incomplete, the two disagree and nothing is deleted.
 */
async function readImageColumnsDirectly(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<string[] | null> {
  const urls: string[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("mb_products")
      .select("images, video_url")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) return null;
    for (const row of data ?? []) {
      urls.push(...extractCloudinaryUrls(row.images), ...extractCloudinaryUrls(row.video_url));
    }
    if (!data || data.length < PAGE) break;
  }
  for (const table of ["mb_categories", "mb_hero_slides", "mb_headers"] as const) {
    const { data, error } = await supabase.from(table).select("image_url");
    if (error) return null;
    for (const row of data ?? []) urls.push(...extractCloudinaryUrls(row.image_url));
  }
  const { data: importers, error: importersError } = await supabase.from("mb_importers").select("images");
  if (importersError) return null;
  for (const row of importers ?? []) urls.push(...extractCloudinaryUrls(row.images));
  return urls;
}

async function buildReport(): Promise<{ report: UsageReport } | { error: string }> {
  const supabase = await createClient();
  // SECURITY DEFINER + admin-only: sees every row, including ones RLS would
  // hide (inactive products), so their images are never mistaken for unused.
  // Returns ONE row holding an array — a row-per-URL result would be capped at
  // 1000 by PostgREST and everything past it would look unused.
  const { data: refs, error } = await supabase.rpc("mb_cloudinary_referenced_urls");
  if (error) return { error: `references: ${error.message}` };
  if (!Array.isArray(refs)) return { error: "references: unexpected response shape" };

  const cloud =
    process.env.CLOUDINARY_CLOUD_NAME ?? process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  if (!cloud) return { error: "CLOUDINARY_CLOUD_NAME is not set" };

  // Second opinion. The first version of the RPC returned a row per URL and
  // would have been silently capped at 1000 — 588 images in use would have been
  // deleted. This check would have caught it.
  const direct = await readImageColumnsDirectly(supabase);
  if (!direct) return { error: "references: direct read failed" };
  const missing = countMissingReferences(refs as string[], direct);
  if (missing > 0) return { error: `incomplete-references:${missing}` };

  const assets = await listOwnedAssets();
  const report = findUnused(assets, refs as string[], cloud, Date.now(), GRACE_MS);
  return { report };
}

function message(reason: string, isAr: boolean): string {
  switch (reason) {
    case "no-references":
      return isAr
        ? "لم يتم العثور على أي صور مستخدمة في قاعدة البيانات — تم إيقاف الحذف احتياطياً."
        : "No image references were found in the database — deletion was stopped as a precaution.";
    case "no-matches":
      return isAr
        ? "لم تتطابق أي صورة مستخدمة مع ملفات Cloudinary — تم إيقاف الحذف احتياطياً."
        : "No referenced image matched a Cloudinary file — deletion was stopped as a precaution.";
    case "incomplete-references":
      return isAr
        ? "قائمة الصور المستخدمة غير مكتملة — تم إيقاف الحذف احتياطياً."
        : "The list of images in use is incomplete — deletion was stopped as a precaution.";
    case "too-many":
      return isAr
        ? "الفحص بيقول إن أغلب الصور غير مستخدمة، وده مش طبيعي — تم إيقاف الحذف احتياطياً."
        : "The scan says most images are unused, which is not plausible — deletion was stopped as a precaution.";
    case "changed":
      return isAr
        ? "تغيّرت النتائج منذ الفحص. افحص مرة أخرى قبل الحذف."
        : "The results changed since the scan. Please scan again before deleting.";
    default:
      return reason;
  }
}

export async function scanUnusedImages(locale: string): Promise<CleanupSummary> {
  const isAr = locale === "ar";
  try {
    await requireAdmin();
    const built = await buildReport();
    if ("error" in built) {
      return { ok: false, error: message(built.error.split(":")[0], isAr), ...EMPTY };
    }
    const { report } = built;

    const blocked = cleanupBlockedReason(report);
    return {
      ok: !blocked,
      error: blocked ? message(blocked, isAr) : undefined,
      totalAssets: report.totalAssets,
      totalBytes: report.totalBytes,
      referencedFound: report.referencedFound,
      unusedCount: report.unused.length,
      unusedBytes: report.unusedBytes,
      tooRecent: report.tooRecent,
      byFolder: report.byFolder,
      preview: [...report.unused]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 12)
        .map((a) => ({
          url: a.url,
          bytes: a.bytes,
          folder: a.publicId.slice(0, a.publicId.lastIndexOf("/")),
        })),
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    return {
      ok: false,
      error: msg === "UNAUTHORIZED" ? (isAr ? "للأدمن فقط." : "Admins only.") : msg,
      ...EMPTY,
    };
  }
}

/**
 * @param expectedCount what the admin saw in the scan and confirmed. If a fresh
 *   scan now finds MORE unused files than that, something changed (e.g. rows
 *   were removed meanwhile) and nothing is deleted until the admin re-checks.
 */
export async function deleteUnusedImages(
  locale: string,
  expectedCount: number,
): Promise<DeleteResult> {
  const isAr = locale === "ar";
  const fail = (error: string): DeleteResult => ({
    ok: false,
    error,
    deleted: 0,
    failed: 0,
    freedBytes: 0,
  });
  try {
    await requireAdmin();
    const built = await buildReport();
    if ("error" in built) return fail(message(built.error.split(":")[0], isAr));
    const { report } = built;

    const blocked = cleanupBlockedReason(report);
    if (blocked) return fail(message(blocked, isAr));
    if (report.unused.length > expectedCount) return fail(message("changed", isAr));
    if (report.unused.length === 0) return { ok: true, deleted: 0, failed: 0, freedBytes: 0 };

    const result = await deleteOwnedAssets(report.unused);
    return { ok: result.failed === 0, ...result };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    return fail(msg === "UNAUTHORIZED" ? (isAr ? "للأدمن فقط." : "Admins only.") : msg);
  }
}
