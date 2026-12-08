import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { TaxonPage } from '@/components/v2/TaxonPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { seasonBySlugQuery, seasonMetaQuery, seasonSlugsQuery } from '@/lib/sanity/v2/queries/season'
import { detailTags } from '@/lib/sanity/v2/tags'

const TYPE = 'season'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(seasonSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(seasonMetaQuery, TYPE, slug, 'Season')
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: seasonBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  return (
    <TaxonPage
      doc={doc}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Seasons', href: '/seasons' }, { name: doc.name ?? doc.code }]}
    />
  )
}
