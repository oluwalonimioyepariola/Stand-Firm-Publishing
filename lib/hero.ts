/**
 * The home hero shows a small display of covers, curated from the admin.
 *
 * Selection is stored as `Book.heroPosition` (1, 2 or 3) rather than a boolean,
 * so the order is explicit: slot 1 is the large centre cover, 2 and 3 flank it.
 * Slots are compacted when one is freed, so the centre is never empty.
 */
export const MAX_HERO_BOOKS = 3;
