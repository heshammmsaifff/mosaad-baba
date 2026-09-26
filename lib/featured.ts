/**
 * Caps for the two staff-curated home-page shelves.
 *
 * Nothing used to stop staff ticking "featured" on any number of products —
 * the home page simply took the first 8 and the rest were silently ignored, so
 * a product could be marked featured and never appear. These constants are the
 * single source of truth: the home-page queries read them, and saveProduct
 * refuses to exceed them.
 *
 * Plain module (no server-only) so the dashboard form can import it too.
 */
export const MAX_FEATURED_PRODUCTS = 8;

/** "Best seller" is a manual badge, not a sales calculation. */
export const MAX_BEST_SELLERS = 10;
