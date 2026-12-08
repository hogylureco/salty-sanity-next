import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { ecPostBySlugQuery, ecPostMetaQuery, ecPostSlugsQuery } from '@/lib/sanity/v2/queries/ecPost'
import { detailTags } from '@/lib/sanity/v2/tags'

const TYPE = 'ecPost'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(ecPostSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(ecPostMetaQuery, TYPE, slug, 'Etiquette')
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: ecPostBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  return (
    <ContentPage
      doc={doc}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Etiquette', href: '/etiquette' }, { name: doc.name ?? doc.code }]}
      eyebrow={doc.pageType}
      facts={
        <Facts
          rows={[
            ['Code', <code key="c" className="font-mono">{doc.code}</code>],
            ['Post type', doc.postType?.name],
          ]}
        />
      }
    />
  )
}
