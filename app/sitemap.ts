import type { MetadataRoute } from 'next'

import { sanityFetch } from '@/lib/sanity/v2/client'
import { sitemapQuery } from '@/lib/sanity/v2/queries/site'
import { clean, compact } from '@/lib/sanity/v2/util'
import { SITE_URL } from '@/lib/taxonomy'

/**
 * Every v2 page. Reads through the same client as the pages, so the sitemap
 * lists exactly what the site serves: while the site reads drafts
 * (SANITY_PERSPECTIVE=drafts) that includes draft-only pages; switching the
 * env to `published` switches both together.
 */
export const revalidate = 3600

const INDEX_ROUTES = [
  '/',
  '/spots',
  '/regions',
  '/zones',
  '/seasons',
  '/micro-seasons',
  '/species',
  '/baitfish',
  '/structures',
  '/approaches',
  '/techniques',
  '/gear',
  '/gear/rods',
  '/parent-lures',
  '/lures',
  '/system',
  '/blog',
  '/etiquette',
  '/videos',
  '/reports',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await sanityFetch({ query: sitemapQuery, tags: ['sitemap'] })
  const now = new Date()
  const seen = new Set<string>()
  const pages = compact(
    rows.map((r) => {
      const href = clean(r.href)
      if (!href || seen.has(href)) return null
      seen.add(href)
      return { url: `${SITE_URL}${href}`, lastModified: new Date(r._updatedAt) }
    }),
  )
  return [...INDEX_ROUTES.map((path) => ({ url: `${SITE_URL}${path}`, lastModified: now })), ...pages]
}
