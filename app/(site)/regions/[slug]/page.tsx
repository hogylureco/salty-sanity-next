import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HubPage, type HubTabCard } from '@/components/v2/HubPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { regionBySlugQuery, regionMetaQuery, regionSlugsQuery } from '@/lib/sanity/v2/queries/region'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, cleanNumber, compact } from '@/lib/sanity/v2/util'
import { youtubeThumb } from '@/lib/video'

const TYPE = 'region'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(regionSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(regionMetaQuery, TYPE, slug, 'Region')
}

/** Great-circle distance in miles. */
function miles(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = (d: number) => (d * Math.PI) / 180
  const h =
    Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}

/** Nearby regions: the closest by spot centre, within this many miles, at most this many. */
const NEARBY_MILES = 100
const NEARBY_MAX = 8

/**
 * A region: the hub layout (components/v2/HubPage), with the state and macro
 * region in the tag strip and a "Nearby Regions" tab on the chart.
 */
export default async function RegionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: regionBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  const title = doc.name ?? doc.code

  // Nearby regions: each region's position is the centre of its spots (regions
  // carry no coordinates of their own); the nearest within NEARBY_MILES. The
  // card image is one of the region's micro-season photos, else its latest
  // video's thumbnail.
  const pts = compact(doc.spots).flatMap((s) => {
    const lat = cleanNumber(s.latitude)
    const lng = cleanNumber(s.longitude)
    return lat === null || lng === null ? [] : [{ lat, lng }]
  })
  const centre =
    pts.length > 0
      ? { lat: pts.reduce((n, p) => n + p.lat, 0) / pts.length, lng: pts.reduce((n, p) => n + p.lng, 0) / pts.length }
      : null
  const nearby: HubTabCard[] = centre
    ? compact(doc.otherRegions)
        .flatMap((r) => {
          const lat = cleanNumber(r.lat)
          const lng = cleanNumber(r.lng)
          const href = clean(r.href)
          if (lat === null || lng === null || !href || !r.spotCount) return []
          return [{ r, href, d: miles(centre.lat, centre.lng, lat, lng) }]
        })
        .filter((x) => x.d <= NEARBY_MILES)
        .sort((a, b) => a.d - b.d)
        .slice(0, NEARBY_MAX)
        .map(({ r, href, d }) => ({
          _id: r._id,
          name: r.name ?? r.code,
          href,
          image: clean(r.image ?? null) ?? youtubeThumb(clean(r.videoID ?? null)),
          meta: `${r.spotCount} ${r.spotCount === 1 ? 'spot' : 'spots'} · ${Math.round(d)} mi away`,
        }))
    : []

  return (
    <HubPage
      doc={doc}
      title={title}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Regions', href: '/regions' }, { name: title }]}
      stripTags={{ regions: doc.states, macroRegions: doc.macroRegions }}
      facetFocus="region"
      tab={{ label: 'Nearby Regions', cards: nearby }}
    />
  )
}
