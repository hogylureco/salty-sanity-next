/**
 * Revalidation tag vocabulary for the v2 site. The webhook (app/api/revalidate)
 * maps a changed document onto these tags.
 *
 *   v2              every v2 fetch (added by sanityFetch): a full purge switch.
 *   <type>          any list or index query over documents of that `_type`.
 *   <type>:<slug>   the detail page of one document.
 *   refs            every detail page. Detail pages dereference many other types
 *                   (tags, spots, videos, lures), so any publish can change them.
 *                   Revalidated with stale-while-revalidate, so pages rebuild
 *                   lazily on their next visit, not all at once.
 */
export const V2_TAG = 'v2'
export const REFS_TAG = 'refs'

/** Tags for a list/index query over one or more types. */
export function listTags(...types: string[]): string[] {
  return types
}

/** Tags for a detail page: its own tag, its type, and the shared `refs` tag. */
export function detailTags(type: string, slug: string): string[] {
  return [`${type}:${slug}`, type, REFS_TAG]
}

/** Tags the webhook revalidates when a document of `type` with `slug` changes. */
export function webhookTags(type: string, slug: string | null | undefined): string[] {
  const tags = [type, REFS_TAG]
  if (slug) tags.unshift(`${type}:${slug}`)
  return tags
}
