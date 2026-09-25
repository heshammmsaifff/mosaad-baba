/**
 * Slug normalisation shared by the product form (client) and saveProduct (server).
 *
 * Staff paste product titles straight from suppliers' sites, which drags along
 * characters that are INVISIBLE in a text input but still fail slug validation —
 * zero-width spaces, bidi marks, soft hyphens, non-breaking spaces. The old code
 * only validated, so a product whose slug ended in a zero-width space could never
 * be saved again: the field looked perfectly fine yet every save was rejected with
 * "must not contain spaces". Staff worked around it by mangling the slug or by
 * re-creating the product, which is where the duplicate listings came from.
 *
 * Normalising instead of rejecting makes the field forgiving: paste anything,
 * get a usable slug.
 */

/** Zero-width, bidi, soft-hyphen and other characters that render as nothing. */
const INVISIBLE_CHARS =
  /[­͏؜ᅟᅠ឴឵᠎​-‏‪-‮⁠-⁤⁪-⁯﻿ﾠ]/g;

/** Quotes and apostrophes are dropped rather than turned into separators. */
const QUOTES = /['’‘`´"“”]/g;

/** Keeps URLs sane; long pasted sentences get cut here. */
export const MAX_SLUG_LENGTH = 80;

/** Strips characters that are invisible in an input box but break validation. */
export function stripInvisible(value: string): string {
  return value.replace(INVISIBLE_CHARS, "");
}

/**
 * Turns arbitrary input into `lowercase-words-joined-by-hyphens`.
 * Returns "" when nothing usable is left (e.g. Arabic-only input).
 */
export function slugify(raw: string): string {
  return stripInvisible(raw ?? "")
    .normalize("NFKD")
    .replace(QUOTES, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");
}

/** The shape the product page's route matcher accepts. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isCleanSlug(value: string): boolean {
  return value.length > 0 && value.length <= MAX_SLUG_LENGTH && SLUG_PATTERN.test(value);
}
