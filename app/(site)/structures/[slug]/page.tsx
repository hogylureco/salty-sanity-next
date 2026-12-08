import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts, LinkList, Panel, linkClass } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { structureBySlugQuery, structureMetaQuery, structureSlugsQuery } from '@/lib/sanity/v2/queries/structure'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, compact } from '@/lib/sanity/v2/util'

const TYPE = 'structure'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(structureSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(structureMetaQuery, TYPE, slug, 'Structure')
}

export default async function StructurePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: structureBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  const parentHref = clean(doc.parent?.href ?? null)
  return (
    <ContentPage
      doc={doc}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Structures', href: '/structures' }, { name: doc.name ?? doc.code }]}
      hero={{ src: doc.featuredDiagramUrl, alt: `${doc.name ?? 'Structure'} diagram`, caption: doc.featuredDiagramCaption }}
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
            ['Part 4 post', doc.p4Post],
          ]}
        />
      }
    >
      {compact(doc.children).length > 0 && (
        <Panel title="Sub-structures">
          <LinkList items={doc.children} />
        </Panel>
      )}
    </ContentPage>
  )
}
