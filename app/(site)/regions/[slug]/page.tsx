import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ChipGroups, Facts } from '@/components/v2/parts'
import { TaxonPage } from '@/components/v2/TaxonPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { regionBySlugQuery, regionMetaQuery, regionSlugsQuery } from '@/lib/sanity/v2/queries/region'
import { detailTags } from '@/lib/sanity/v2/tags'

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

/** A region: its place in the hierarchy, then every spot / article / video tagged with it. */
export default async function RegionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: regionBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  return (
    <TaxonPage
      doc={doc}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Regions', href: '/regions' }, { name: doc.name ?? doc.code }]}
      facts={
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <Facts
            rows={[
              ['Code', <code key="c" className="font-mono">{doc.code}</code>],
              ['Level', doc.level],
              ['Type', doc.regionType],
              ['Status', doc.status],
            ]}
          />
          <ChipGroups
            groups={[
              { label: 'Zone', items: doc.zones },
              { label: 'Macro region', items: doc.macroRegions },
              { label: 'State', items: doc.states },
              { label: 'Micro-seasons', items: doc.microSeasons },
            ]}
          />
        </div>
      }
    />
  )
}
