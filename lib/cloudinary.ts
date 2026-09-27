import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { OWNED_PREFIX, assetKey, type Asset } from "@/lib/cloudinary-assets";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Folder in Cloudinary where hero images live. Upload up to 4 images here
 * (from the future dashboard) and they show up automatically in the Hero.
 */
export const HERO_FOLDER = "mosaad-baba/hero";

export type HeroImage = {
  publicId: string;
  url: string;
  width: number;
  height: number;
  alt?: string;
};

/**
 * Build an optimized delivery URL for a Cloudinary public id.
 * f_auto = best format per browser, q_auto = automatic quality.
 */
export function cldUrl(
  publicId: string,
  transforms = "f_auto,q_auto,c_fill,g_auto",
): string {
  const cloud =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ??
    process.env.CLOUDINARY_CLOUD_NAME;
  return `https://res.cloudinary.com/${cloud}/image/upload/${transforms}/${publicId}`;
}

/** Upload a File (from a form) to Cloudinary and return the secure URL. */
export async function uploadImage(file: File, folder: string): Promise<string> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const dataUri = `data:${file.type};base64,${bytes.toString("base64")}`;
  const res = await cloudinary.uploader.upload(dataUri, { folder });
  return res.secure_url;
}

/** Upload a Video File (from a form) to Cloudinary and return the secure URL. */
export async function uploadVideo(file: File, folder: string): Promise<string> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const dataUri = `data:${file.type || "video/mp4"};base64,${bytes.toString("base64")}`;
  const res = await cloudinary.uploader.upload(dataUri, {
    resource_type: "video",
    folder,
  });
  return res.secure_url;
}


/** Fetch up to `limit` hero images from the HERO_FOLDER (newest first). */
export async function getHeroImages(limit = 4): Promise<HeroImage[]> {
  try {
    const res = await cloudinary.api.resources({
      type: "upload",
      prefix: `${HERO_FOLDER}/`,
      max_results: limit,
      direction: "desc",
      context: true,
    });

    return (res.resources ?? []).slice(0, limit).map(
      (r: {
        public_id: string;
        width: number;
        height: number;
        context?: { custom?: { alt?: string } };
      }) => ({
        publicId: r.public_id,
        url: cldUrl(r.public_id),
        width: r.width,
        height: r.height,
        alt: r.context?.custom?.alt,
      }),
    );
  } catch (error) {
    console.error("[cloudinary] getHeroImages failed:", error);
    return [];
  }
}

// ─── Library maintenance ─────────────────────────────────────────────────────

/**
 * Every asset under OWNED_PREFIX, across image / video / raw.
 *
 * Listing is scoped with `prefix`, so assets that belong to anything else in
 * the same Cloudinary account are never even fetched, let alone deleted.
 */
export async function listOwnedAssets(): Promise<Asset[]> {
  const out: Asset[] = [];
  for (const type of ["image", "video", "raw"] as const) {
    let cursor: string | undefined;
    do {
      const res = await cloudinary.api.resources({
        resource_type: type,
        type: "upload",
        prefix: OWNED_PREFIX,
        max_results: 500,
        next_cursor: cursor,
      });
      for (const r of res.resources as {
        public_id: string;
        bytes: number;
        created_at: string;
        secure_url: string;
      }[]) {
        out.push({
          type,
          publicId: r.public_id,
          bytes: r.bytes,
          createdAt: r.created_at,
          url: r.secure_url,
        });
      }
      cursor = res.next_cursor;
    } while (cursor);
  }
  return out;
}

/**
 * Deletes the given assets (100 per request, Cloudinary's batch limit) and
 * purges them from the CDN. Anything outside OWNED_PREFIX is refused here as a
 * last line of defence, whatever the caller passes in.
 */
export async function deleteOwnedAssets(
  assets: Asset[],
): Promise<{ deleted: number; failed: number; freedBytes: number }> {
  const safe = assets.filter((a) => a.publicId.startsWith(OWNED_PREFIX));
  const bytesById = new Map(safe.map((a) => [assetKey(a.type, a.publicId), a.bytes]));
  let deleted = 0;
  let failed = 0;
  let freedBytes = 0;

  for (const type of ["image", "video", "raw"] as const) {
    const ids = safe.filter((a) => a.type === type).map((a) => a.publicId);
    for (let i = 0; i < ids.length; i += 100) {
      const batch = ids.slice(i, i + 100);
      try {
        const res = await cloudinary.api.delete_resources(batch, {
          resource_type: type,
          type: "upload",
          invalidate: true,
        });
        for (const [id, status] of Object.entries(
          (res.deleted ?? {}) as Record<string, string>,
        )) {
          if (status === "deleted") {
            deleted++;
            freedBytes += bytesById.get(assetKey(type, id)) ?? 0;
          } else if (status !== "not_found") {
            failed++;
          }
        }
      } catch (error) {
        console.error("[cloudinary] delete batch failed:", error);
        failed += batch.length;
      }
    }
  }
  return { deleted, failed, freedBytes };
}
