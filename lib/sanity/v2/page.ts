import type { Metadata } from 'next'

import { sanityFetch } from './client'
import { detailTags, listTags } from './tags'
import { clean, compact, metaDescription } from './util'

/**
 * Route helpers shared by the v2 templates: static params from a slugs query,
 * and metadata from a `{ name, excerpt }` meta query.
 */

/** `[{ slug }]` for generateStaticParams. */
export async function slugParams(query: string, type: string): Promise<Array<{ slug: string }>> {
  const slugs = (await sanityFetch({ query, tags: listTags(type) })) as Array<string | null>
  return compact(slugs.map((s) => clean(s))).map((slug) => ({ slug }))
}

/** Same, for a catch-all route whose slugs contain `/`. */
export async function catchAllParams(query: string, type: string): Promise<Array<{ slug: string[] }>> {
  const slugs = (await sanityFetch({ query, tags: listTags(type) })) as Array<string | null>
  return compact(slugs.map((s) => clean(s))).map((slug) => ({ slug: slug.split('/') }))
}

export async function docMetadata(
  query: string,
  type: string,
  slug: string,
  fallbackTitle: string,
): Promise<Metadata> {
  const meta = (await sanityFetch({
    query,
    params: { slug },
    tags: detailTags(type, slug),
  })) as { name?: string | null; excerpt?: string | null } | null
  if (!meta) return {}
  return { title: meta.name ?? fallbackTitle, description: metaDescription(meta.excerpt) }
}
