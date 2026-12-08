/**
 * Read configuration for the v2 content site. Server-only values: none of these
 * are `NEXT_PUBLIC_`, so Next never inlines them into client bundles.
 *
 *   SANITY_DATASET       dataset to read (default `v2`). The embedded Studio and
 *                        the legacy production client keep reading
 *                        `NEXT_PUBLIC_SANITY_DATASET`; this does not affect them.
 *   SANITY_PERSPECTIVE   `drafts` (default) or `published`. v2 bodies currently
 *                        exist only on drafts, so the site reads drafts for now.
 *                        Set `published` to switch back once content is published.
 *   SANITY_API_READ_TOKEN required for the `drafts` perspective (draft reads are
 *                        never anonymous). Never sent to the browser.
 */
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'y83nf1qy'
export const dataset = process.env.SANITY_DATASET || 'v2'
export const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2025-06-01'

export type ReadPerspective = 'drafts' | 'published'

function readPerspective(): ReadPerspective {
  const raw = (process.env.SANITY_PERSPECTIVE || 'drafts').trim()
  if (raw === 'drafts' || raw === 'published') return raw
  throw new Error(`SANITY_PERSPECTIVE must be "drafts" or "published", got "${raw}"`)
}

export const perspective: ReadPerspective = readPerspective()
