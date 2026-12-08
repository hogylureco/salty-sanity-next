import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { TaxonPage } from '@/components/v2/TaxonPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { zoneBySlugQuery, zoneMetaQuery, zoneSlugsQuery } from '@/lib/sanity/v2/queries/zone'
import { detailTags } from '@/lib/sanity/v2/tags'

const TYPE = 'zone'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(zoneSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(zoneMetaQuery, TYPE, slug, 'Zone')
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: zoneBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  return (
    <TaxonPage
      doc={doc}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Zones', href: '/zones' }, { name: doc.name ?? doc.code }]}
    />
  )
}
