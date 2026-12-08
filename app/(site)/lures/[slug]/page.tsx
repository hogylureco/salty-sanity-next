import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts, Panel, RodGrid, linkClass } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { lureBySlugQuery, lureMetaQuery, lureSlugsQuery } from '@/lib/sanity/v2/queries/lureCatalog'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, compact } from '@/lib/sanity/v2/util'

const TYPE = 'lureCatalog'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(lureSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(lureMetaQuery, TYPE, slug, 'Lure')
}

export default async function LurePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: lureBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  const shop = clean(doc.websiteLink)
  const depth =
    doc.minDepth != null || doc.maxDepth != null ? `${doc.minDepth ?? '?'}–${doc.maxDepth ?? '?'} ft` : null
  return (
    <ContentPage
      doc={{ ...doc, lures: null }}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Lures', href: '/lures' }, { name: doc.name ?? doc.code }]}
      hero={{ src: doc.imageURL, alt: doc.name ?? 'Lure' }}
      eyebrow={doc.catalogStatus}
      facts={
        <Facts
          rows={[
            ['Code', <code key="c" className="font-mono">{doc.code}</code>],
            ['MPN', doc.mpn],
            ['UPC', doc.upc],
            ['Weight', doc.weight],
            ['Depth', depth],
            ['Catalog', [doc.catalogField, doc.catalogFieldAlso].filter(Boolean).join(' · ')],
            [
              'Shop',
              shop && (
                <a href={shop} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  View product
                </a>
              ),
            ],
          ]}
        />
      }
    >
      {compact(doc.rods).length > 0 && (
        <Panel title="Paired rods">
          <RodGrid items={doc.rods} />
        </Panel>
      )}
    </ContentPage>
  )
}
