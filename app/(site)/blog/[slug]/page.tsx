import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { blogPostBySlugQuery, blogPostMetaQuery, blogPostSlugsQuery } from '@/lib/sanity/v2/queries/blogPost'
import { detailTags } from '@/lib/sanity/v2/tags'

const TYPE = 'blogPost'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(blogPostSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(blogPostMetaQuery, TYPE, slug, 'Blog post')
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: blogPostBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  return (
    <ContentPage
      doc={doc}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Blog', href: '/blog' }, { name: doc.name ?? doc.code }]}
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
