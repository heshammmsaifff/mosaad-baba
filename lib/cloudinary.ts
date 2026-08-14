import "server-only";
import { v2 as cloudinary } from "cloudinary";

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
