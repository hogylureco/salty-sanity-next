import { createClient, type QueryParams } from 'next-sanity'

import { apiVersion, dataset, perspective, projectId } from './config'
import { V2_TAG } from './tags'

if (typeof window !== 'undefined') {
  throw new Error('lib/sanity/v2/client is server-only: it carries the read token.')
}

const token = process.env.SANITY_API_READ_TOKEN

if (perspective === 'drafts' && !token) {
  // Without a token the drafts perspective silently returns published docs only,
  // and every v2 body is draft-only, so pages would render without content.
  console.warn(
    '[sanity/v2] SANITY_PERSPECTIVE=drafts but SANITY_API_READ_TOKEN is not set: draft content will be missing.',
  )
}

/**
 * The one v2 client. Drafts are read fresh from the API with the token; the
 * published perspective uses the CDN and no token (the dataset is public-read).
 */
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  perspective,
  useCdn: perspective === 'published',
  token: perspective === 'drafts' ? token : undefined,
  stega: false,
})

/**
 * Every v2 query goes through here. `tags` drive on-demand revalidation from the
 * webhook (see lib/sanity/v2/tags.ts). Every fetch also keeps a time-based
 * fallback: while the site reads drafts, draft edits fire no publish webhook,
 * so the hourly revalidation is what picks them up.
 */
export async function sanityFetch<const QueryString extends string>({
  query,
  params = {},
  tags = [],
  revalidate = 3600,
}: {
  query: QueryString
  params?: QueryParams
  tags?: string[]
  revalidate?: number | false
}) {
  return client.fetch(query, params, {
    next: {
      revalidate,
      tags: [V2_TAG, ...tags],
    },
  })
}
