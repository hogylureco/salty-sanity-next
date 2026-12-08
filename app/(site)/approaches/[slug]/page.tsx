import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts, LinkList, Panel, RodGrid, linkClass } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import {
  approachBySlugQuery,
  approachMetaQuery,
  approachSlugsQuery,
} from '@/lib/sanity/v2/queries/approach'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, compact } from '@/lib/sanity/v2/util'

const TYPE = 'approach'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(approachSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(approachMetaQuery, TYPE, slug, 'Approach')
}

export default async function ApproachPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: approachBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()

  const hostHref = clean(doc.host?.href ?? null)
  const parentHref = clean(doc.parent?.href ?? null)

  return (
    <ContentPage
      doc={doc}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Approaches', href: '/approaches' }, { name: doc.name ?? doc.code }]}
      hero={{ src: doc.featuredDiagramUrl, alt: `${doc.name ?? 'Approach'} diagram`, caption: doc.featuredDiagramCaption }}
      facts={
        <Facts
          rows={[
            ['Code', <code key="c" className="font-mono">{doc.code}</code>],
            [
              'Parent',
              doc.parent &&
                (parentHref ? (
                  <Link href={parentHref} className={linkClass}>
                    {doc.parent.name ?? doc.parent.code}
                  </Link>
                ) : (
                  (doc.parent.name ?? doc.parent.code)
                )),
            ],
            [
              'Hosted at',
              doc.host &&
                (hostHref ? (
                  <Link href={hostHref} className={linkClass}>
                    {doc.host.name}
                  </Link>
                ) : (
                  doc.host.name
                )),
            ],
            ['Part 4 post', doc.p4Post],
          ]}
        />
      }
    >
      {compact(doc.children).length > 0 && (
        <Panel title="Variations">
          <LinkList items={doc.children} />
        </Panel>
      )}
      {compact(doc.rods).length > 0 && (
        <Panel title="Rods">
          <RodGrid items={doc.rods} />
        </Panel>
      )}
    </ContentPage>
  )
}
