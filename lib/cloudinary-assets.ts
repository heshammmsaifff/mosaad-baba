/**
 * Pure helpers for matching stored Cloudinary URLs to Cloudinary assets.
 * No SDK or server-only imports, so they can be unit-tested outside Next.
 */

/** Everything the site uploads lives under this folder; nothing outside it is ever touched. */
export const OWNED_PREFIX = "mosaad-baba/";

export type ResourceType = "image" | "video" | "raw";

export type AssetKey = `${ResourceType}:${string}`;

const DELIVERY = /^https?:\/\/res\.cloudinary\.com\/([^/]+)\/(image|video|raw)\/upload\/(.+)$/;
/** A transformation segment is a comma-separated run of `x_value` parameters. */
const TRANSFORM_SEGMENT = /^[a-z]{1,3}_[^/]*$/;
const VERSION_SEGMENT = /^v\d+$/;

/**
 * `https://res.cloudinary.com/<cloud>/image/upload/[transforms/][v123/]<public_id>.<ext>`
 * → `{ cloud, type: "image", publicId }`. Returns null for anything else.
 *
 * Images/videos have their extension stripped (Cloudinary public ids omit it);
 * raw files keep it because for raw assets the extension IS part of the id.
 */
export function parseCloudinaryUrl(
  url: string,
): { cloud: string; type: ResourceType; publicId: string } | null {
  const clean = url.split(/[?#]/)[0];
  const m = DELIVERY.exec(clean);
  if (!m) return null;
  const [, cloud, type, rest] = m;

  const segments = rest.split("/");
  // Drop leading transformation segments, then an optional version.
  while (segments.length > 1 && TRANSFORM_SEGMENT.test(segments[0])) segments.shift();
  if (segments.length > 1 && VERSION_SEGMENT.test(segments[0])) segments.shift();

  let publicId = segments.join("/");
  if (type !== "raw") publicId = publicId.replace(/\.[a-zA-Z0-9]{2,5}$/, "");
  try {
    publicId = decodeURIComponent(publicId);
  } catch {
    /* keep as-is */
  }
  if (!publicId) return null;
  return { cloud, type: type as ResourceType, publicId };
}

export function assetKey(type: ResourceType, publicId: string): AssetKey {
  return `${type}:${publicId}`;
}

export type Asset = {
  type: ResourceType;
  publicId: string;
  bytes: number;
  createdAt: string;
  url: string;
};

export type UsageReport = {
  totalAssets: number;
  totalBytes: number;
  referencedUrls: number;
  /** Referenced URLs that matched an asset we own — the sanity signal. */
  referencedFound: number;
  unused: Asset[];
  unusedBytes: number;
  /** Unused, but newer than the grace period, so left alone this run. */
  tooRecent: number;
  byFolder: Record<string, { assets: number; bytes: number; unused: number; unusedBytes: number }>;
};

/**
 * Decides which owned assets are safe to delete.
 *
 * An asset is "unused" only when it lives under OWNED_PREFIX, no stored URL
 * points at it, and it is older than `graceMs` (an upload that is part of a
 * save still in flight must never be deleted out from under it).
 */
export function findUnused(
  assets: Asset[],
  referencedUrls: string[],
  cloud: string,
  now: number,
  graceMs: number,
): UsageReport {
  const referenced = new Set<AssetKey>();
  for (const url of referencedUrls) {
    const parsed = parseCloudinaryUrl(url);
    if (parsed && parsed.cloud === cloud) referenced.add(assetKey(parsed.type, parsed.publicId));
  }

  const owned = assets.filter((a) => a.publicId.startsWith(OWNED_PREFIX));
  const report: UsageReport = {
    totalAssets: owned.length,
    totalBytes: 0,
    referencedUrls: referencedUrls.length,
    referencedFound: 0,
    unused: [],
    unusedBytes: 0,
    tooRecent: 0,
    byFolder: {},
  };

  for (const a of owned) {
    const folder = a.publicId.slice(0, a.publicId.lastIndexOf("/")) || a.publicId;
    const f = (report.byFolder[folder] ??= { assets: 0, bytes: 0, unused: 0, unusedBytes: 0 });
    f.assets++;
    f.bytes += a.bytes;
    report.totalBytes += a.bytes;

    if (referenced.has(assetKey(a.type, a.publicId))) {
      report.referencedFound++;
      continue;
    }
    if (now - Date.parse(a.createdAt) < graceMs) {
      report.tooRecent++;
      continue;
    }
    report.unused.push(a);
    report.unusedBytes += a.bytes;
    f.unused++;
    f.unusedBytes += a.bytes;
  }
  return report;
}

/**
 * Refuses to delete when the reference scan looks broken. If no stored URL
 * matched any asset, every asset would look unused — the classic way a cleanup
 * job wipes a whole library — so that is treated as an error, not a result.
 */
export function cleanupBlockedReason(report: UsageReport): string | null {
  if (report.referencedUrls === 0) return "no-references";
  if (report.totalAssets > 0 && report.referencedFound === 0) return "no-matches";
  // A partial reference list (e.g. a response silently capped at 1000 rows)
  // still matches *some* assets, so the checks above would pass. What it does
  // produce is an implausibly large unused share — treat that as a fault.
  if (report.totalAssets > 0 && report.unused.length / report.totalAssets > MAX_UNUSED_SHARE) {
    return "too-many";
  }
  return null;
}

/**
 * Above this share of the library looking unused, refuse to delete. Normal is
 * roughly 20% before the first cleanup and near 0% after.
 */
export const MAX_UNUSED_SHARE = 0.5;

/**
 * Independent cross-check: every URL in `mustInclude` (read directly from the
 * tables that hold images) has to be present in the reference list the delete
 * decision is based on. Returns how many are missing — anything above zero
 * means the reference list is incomplete and nothing may be deleted.
 */
export function countMissingReferences(referenced: string[], mustInclude: string[]): number {
  const have = new Set(referenced);
  let missing = 0;
  for (const url of mustInclude) if (!have.has(url)) missing++;
  return missing;
}

/** Extracts every Cloudinary URL from an arbitrary stored value (string, JSON, array). */
export function extractCloudinaryUrls(value: unknown): string[] {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
  return text.match(/https?:\/\/res\.cloudinary\.com\/[^"'\s,)\]}\\]+/g) ?? [];
}
