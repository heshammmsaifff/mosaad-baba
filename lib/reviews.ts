import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Review = {
  id: string;
  author_name: string;
  rating: number;
  body: string | null;
  created_at: string;
};

export type RatingSummary = { avg: number; count: number };

export type FeaturedReview = Review & {
  product_slug: string | null;
  product_name_ar: string | null;
  product_name_en: string | null;
};

export type ReviewModerationRow = Review & {
  product_id: string;
  is_approved: boolean;
  is_featured: boolean;
  product_name_ar: string | null;
  product_name_en: string | null;
};

import {
  getProductRatingsCached,
  getApprovedReviewsCached,
  getFeaturedReviewsCached,
} from "@/lib/cached";

/** Average rating + count for a set of products (approved reviews only). */
export async function getProductRatings(
  ids: string[],
): Promise<Record<string, RatingSummary>> {
  return getProductRatingsCached(ids);
}

/** Approved reviews for one product, newest first. */
export async function getApprovedReviews(productId: string): Promise<Review[]> {
  return getApprovedReviewsCached(productId);
}

/** Whether the signed-in user already reviewed this product. */
export async function hasUserReviewed(productId: string): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  const { count } = await supabase
    .from("mb_reviews")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId)
    .eq("user_id", user.id);
  return (count ?? 0) > 0;
}

/** Featured approved reviews for the home testimonials section. */
export async function getFeaturedReviews(limit = 6): Promise<FeaturedReview[]> {
  return getFeaturedReviewsCached(limit);
}

/** All reviews for the dashboard moderation page (staff RLS). */
export async function getAllReviews(): Promise<ReviewModerationRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_reviews")
    .select(
      "id, product_id, author_name, rating, body, created_at, is_approved, is_featured, mb_products(name_ar, name_en)",
    )
    .order("is_approved", { ascending: true })
    .order("created_at", { ascending: false });

  if (!data) return [];
  return (data as any[]).map((r) => ({
    id: r.id,
    product_id: r.product_id,
    author_name: r.author_name,
    rating: r.rating,
    body: r.body,
    created_at: r.created_at,
    is_approved: r.is_approved,
    is_featured: r.is_featured,
    product_name_ar: r.mb_products?.name_ar ?? null,
    product_name_en: r.mb_products?.name_en ?? null,
  }));
}
