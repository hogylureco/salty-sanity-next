import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts, LureGrid, Panel, linkClass } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { parentLureBySlugQuery, parentLureMetaQuery, parentLureSlugsQuery } from '@/lib/sanity/v2/queries/parentLure'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, compact } from '@/lib/sanity/v2/util'

const TYPE = 'parentLure'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(parentLureSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(parentLureMetaQuery, TYPE, slug, 'Parent lure')
}

export default async function ParentLurePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: parentLureBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  const shop = clean(doc.lParentURL) ?? clean(doc.websiteLink)
  return (
    <ContentPage
      doc={{ ...doc, lures: null }}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Parent lures', href: '/parent-lures' }, { name: doc.name ?? doc.code }]}
      hero={{ src: doc.imageURL, alt: doc.name ?? 'Lure' }}
      facts={
        <Facts
          rows={[
            ['Code', <code key="c" className="font-mono">{doc.code}</code>],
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
      {compact(doc.variants).length > 0 && (
        <Panel title={`Variants (${compact(doc.variants).length})`}>
          <LureGrid items={doc.variants} />
        </Panel>
      )}
    </ContentPage>
  )
}
