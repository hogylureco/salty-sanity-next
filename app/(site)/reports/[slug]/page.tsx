import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { reportBySlugQuery, reportMetaQuery, reportSlugsQuery } from '@/lib/sanity/v2/queries/report'
import { detailTags } from '@/lib/sanity/v2/tags'

const TYPE = 'report'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(reportSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(reportMetaQuery, TYPE, slug, 'Report')
}

function day(d: string | null | undefined) {
  if (!d) return null
  const t = new Date(`${d}T12:00:00Z`)
  return Number.isNaN(t.getTime())
    ? d
    : t.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

export default async function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: reportBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  return (
    <ContentPage
      doc={{ ...doc, name: doc.displayName ?? doc.name }}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Reports', href: '/reports' }, { name: doc.displayName ?? doc.name ?? doc.code }]}
      eyebrow={day(doc.reportDate)}
      hero={{ src: doc.imageURL, alt: doc.displayName ?? doc.name ?? 'Report' }}
      facts={
        <Facts
          rows={[
            ['Code', <code key="c" className="font-mono">{doc.code}</code>],
            ['Report date', day(doc.reportDate)],
            ['Forecast through', day(doc.forecastEndDate)],
          ]}
        />
      }
    />
  )
}
