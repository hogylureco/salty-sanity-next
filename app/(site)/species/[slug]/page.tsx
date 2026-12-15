import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HubPage, type HubTabCard } from '@/components/v2/HubPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import {
  targetSpeciesBySlugQuery,
  targetSpeciesMetaQuery,
  targetSpeciesSlugsQuery,
} from '@/lib/sanity/v2/queries/targetSpecies'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, compact } from '@/lib/sanity/v2/util'
import { youtubeThumb } from '@/lib/video'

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

/**
 * A species: the hub layout (components/v2/HubPage), filtered by region
 * instead of species, with a "Regions" tab on the chart listing where its
 * spots are.
 */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: targetSpeciesBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  const title = doc.name ?? doc.code

  // Regions holding this species' spots, most spots first. The card image is
  // a micro-season photo for this species in that region, else any of the
  // region's micro-season photos, else its latest video's thumbnail.
  const regions: HubTabCard[] = compact(doc.regions)
    .flatMap((r) => {
      const href = clean(r.href)
      return href ? [{ r, href }] : []
    })
    .sort((a, b) => b.r.spotCount - a.r.spotCount)
    .map(({ r, href }) => ({
      _id: r._id,
      name: r.name ?? r.code,
      href,
      image: clean(r.image ?? null) ?? clean(r.regionImage ?? null) ?? youtubeThumb(clean(r.videoID ?? null)),
      meta: `${r.spotCount} ${title} ${r.spotCount === 1 ? 'spot' : 'spots'}`,
    }))

  const scientific = clean(doc.scientificName ?? null)
  return (
    <HubPage
      doc={doc}
      title={title}
      subtitle={scientific ? <em>{scientific}</em> : undefined}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Species', href: '/species' }, { name: title }]}
      facetFocus="species"
      tab={{ label: 'Regions', cards: regions }}
    />
  )
}
