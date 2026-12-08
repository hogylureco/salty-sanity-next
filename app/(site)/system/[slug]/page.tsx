import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts, LinkList } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import {
  systemArticleBySlugQuery,
  systemArticleMetaQuery,
  systemArticleSlugsQuery,
} from '@/lib/sanity/v2/queries/systemArticle'
import { detailTags } from '@/lib/sanity/v2/tags'
import { compact } from '@/lib/sanity/v2/util'

const TYPE = 'systemArticle'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(systemArticleSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(systemArticleMetaQuery, TYPE, slug, 'The System')
}

export default async function SystemArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: systemArticleBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  return (
    <ContentPage
      doc={doc}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'The System', href: '/system' }, { name: doc.name ?? doc.code }]}
      eyebrow={[doc.part, doc.pageType].filter(Boolean).join(' · ')}
      hero={{ src: doc.progressBarUrl, alt: '' }}
      facts={
        <Facts
          rows={[
            ['Code', <code key="c" className="font-mono">{doc.code}</code>],
            ['Part', doc.part],
            ['Post', doc.postNumber],
          ]}
        />
      }
      aside={
        compact(doc.siblings).length > 0 && (
          <div className="box">
            <p className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-header">
              Also in {doc.part ?? 'this part'}
            </p>
            <LinkList items={doc.siblings} />
          </div>
        )
      }
    />
  )
}
