import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { TaxonPage } from '@/components/v2/TaxonPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { targetSpeciesBySlugQuery, targetSpeciesMetaQuery, targetSpeciesSlugsQuery } from '@/lib/sanity/v2/queries/targetSpecies'
import { detailTags } from '@/lib/sanity/v2/tags'

const TYPE = 'targetSpecies'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(targetSpeciesSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(targetSpeciesMetaQuery, TYPE, slug, 'Species')
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: targetSpeciesBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  return (
    <TaxonPage
      doc={doc}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Species', href: '/species' }, { name: doc.name ?? doc.code }]}
    />
  )
}
