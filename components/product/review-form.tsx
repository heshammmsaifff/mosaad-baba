"use client";

import { useActionState, useState, useEffect } from "react";
import Link from "@/components/market/market-link";
import { Star } from "lucide-react";
import { submitReview, type ReviewFormState } from "@/lib/review-actions";
import { createClient } from "@/lib/supabase/client";

export type ReviewFormDict = {
  writeTitle: string;
  ratingLabel: string;
  nameLabel: string;
  bodyLabel: string;
  bodyPlaceholder: string;
  submit: string;
  submitting: string;
  pending: string;
  loginPrompt: string;
  loginCta: string;
  alreadyReviewed: string;
  invalid: string;
  error: string;
};

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-sm outline-none focus:border-brand-primary";

export function ReviewForm({
  productId,
  locale,
  isLoggedIn: initialIsLoggedIn,
  alreadyReviewed: initialAlreadyReviewed,
  defaultName: initialDefaultName,
  dict,
}: {
  productId: string;
  locale: string;
  isLoggedIn?: boolean;
  alreadyReviewed?: boolean;
  defaultName?: string;
  dict: ReviewFormDict;
}) {
  const [state, formAction, pending] = useActionState<ReviewFormState, FormData>(
    submitReview,
    {},
  );
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState(initialIsLoggedIn ?? false);
  const [alreadyReviewed, setAlreadyReviewed] = useState(initialAlreadyReviewed ?? false);
  const [defaultName, setDefaultName] = useState(initialDefaultName ?? "");
  const [authLoaded, setAuthLoaded] = useState(initialIsLoggedIn !== undefined);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (user) {
        setIsLoggedIn(true);
        const name =
          (user.user_metadata?.full_name as string) ||
          (user.user_metadata?.name as string) ||
          user.email ||
          "";
        setDefaultName(name);

        const { count } = await supabase
          .from("mb_reviews")
          .select("id", { count: "exact", head: true })
          .eq("product_id", productId)
          .eq("user_id", user.id);
        if ((count ?? 0) > 0) {
          setAlreadyReviewed(true);
        }
      } else {
        setIsLoggedIn(false);
      }
      setAuthLoaded(true);
    });
  }, [productId]);

  if (!authLoaded) {
    return null;
  }

  if (!isLoggedIn) {
    return (
      <div className="rounded-sharp border border-brand-secondary/15 bg-white p-6 text-center">
        <p className="text-sm text-brand-text/70">{dict.loginPrompt}</p>
        <Link
          href={`/${locale}/auth/login`}
          className="mt-4 inline-block rounded-sharp bg-brand-secondary px-6 py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary"
        >
          {dict.loginCta}
        </Link>
      </div>
    );
  }

  if (alreadyReviewed || state.error === "duplicate") {
    return (
      <div className="rounded-sharp border border-brand-secondary/15 bg-white p-6 text-center text-sm text-brand-text/70">
        {dict.alreadyReviewed}
      </div>
    );
  }

  if (state.ok) {
    return (
      <div className="rounded-sharp border border-brand-secondary/30 bg-brand-secondary/5 p-6 text-center text-sm font-medium text-brand-secondary">
        {dict.pending}
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="rounded-sharp border border-brand-secondary/15 bg-white p-6"
    >
      <h3 className="font-arabic text-lg font-bold">{dict.writeTitle}</h3>
      <input type="hidden" name="product_id" value={productId} />
      <input type="hidden" name="rating" value={rating} />

      <div className="mt-4">
        <span className="mb-2 block text-sm font-medium">{dict.ratingLabel}</span>
        <div dir="ltr" className="flex w-fit gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              aria-label={`${n}/5`}
              className="p-0.5"
            >
              <Star
                size={26}
                strokeWidth={1.5}
                className={
                  n <= (hover || rating)
                    ? "fill-brand-alert text-brand-alert"
                    : "text-brand-secondary/40"
                }
              />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <label className="mb-2 block text-sm font-medium" htmlFor="review-name">
          {dict.nameLabel}
        </label>
        <input
          id="review-name"
          name="author_name"
          defaultValue={defaultName}
          maxLength={80}
          className={field}
        />
      </div>

      <div className="mt-4">
        <label className="mb-2 block text-sm font-medium" htmlFor="review-body">
          {dict.bodyLabel}
        </label>
        <textarea
          id="review-body"
          name="body"
          rows={4}
          maxLength={2000}
          placeholder={dict.bodyPlaceholder}
          className={field}
        />
      </div>

      {(state.error === "invalid" || rating === 0) && state.error && (
        <p className="mt-3 text-sm text-red-600">{dict.invalid}</p>
      )}
      {state.error === "generic" && (
        <p className="mt-3 text-sm text-red-600">{dict.error}</p>
      )}

      <button
        type="submit"
        disabled={pending || rating === 0}
        className="mt-5 rounded-sharp bg-brand-secondary px-6 py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary disabled:opacity-50"
      >
        {pending ? dict.submitting : dict.submit}
      </button>
    </form>
  );
}
