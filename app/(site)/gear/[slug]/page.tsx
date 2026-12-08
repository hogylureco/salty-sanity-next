import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts, LinkList, LureGrid, Panel, RodGrid, linkClass } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import {
  gearMetaQuery,
  gearPostBySlugQuery,
  gearPostSlugsQuery,
} from '@/lib/sanity/v2/queries/gearPost'
import {
  lureGearCategoryBySlugQuery,
  lureGearCategorySlugsQuery,
} from '@/lib/sanity/v2/queries/lureGearCategory'
import { detailTags, listTags } from '@/lib/sanity/v2/tags'
import { clean, compact, metaDescription } from '@/lib/sanity/v2/util'

/**
 * /gear/[slug] serves two types: gear articles (`gearPost`) and lure categories
 * (`lureGearCategory`). Their slugs do not collide (checked 2026-12).
 */
export const revalidate = 3600
export const dynamicParams = true

export async function generateStaticParams() {
  const [posts, cats] = await Promise.all([
    sanityFetch({ query: gearPostSlugsQuery, tags: listTags('gearPost') }),
    sanityFetch({ query: lureGearCategorySlugsQuery, tags: listTags('lureGearCategory') }),
  ])
  return compact([...posts, ...cats].map((s) => clean(s))).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const meta = await sanityFetch({
    query: gearMetaQuery,
    params: { slug },
    tags: [...detailTags('gearPost', slug), `lureGearCategory:${slug}`],
  })
  if (!meta) return {}
  return {
    title: meta.metaTitle ?? meta.name ?? 'Gear',
    description: metaDescription(meta.metaDescription ?? meta.excerpt),
  }
}

export default async function GearPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await sanityFetch({
    query: gearPostBySlugQuery,
    params: { slug },
    tags: detailTags('gearPost', slug),
  })
  if (post) {
    const parentHref = clean(post.parent?.href ?? null)
    return (
      <ContentPage
        doc={post}
        crumbs={[
          { name: 'Home', href: '/' },
          { name: 'Gear', href: '/gear' },
          ...(post.parent ? [{ name: post.parent.name ?? post.parent.code, href: parentHref ?? undefined }] : []),
          { name: post.name ?? post.code },
        ]}
        eyebrow={post.pageType}
        hero={{ src: post.progressBarUrl, alt: '' }}
        facts={
          <Facts
            rows={[
              ['Code', <code key="c" className="font-mono">{post.code}</code>],
              ['Family', post.family],
              [
                'Part of',
                post.parent &&
                  (parentHref ? (
                    <Link href={parentHref} className={linkClass}>
                      {post.parent.name ?? post.parent.code}
                    </Link>
                  ) : (
                    (post.parent.name ?? post.parent.code)
                  )),
              ],
            ]}
          />
        }
      >
        {compact(post.children).length > 0 && (
          <Panel title="In this guide">
            <LinkList items={post.children} />
          </Panel>
        )}
        {compact(post.rods).length > 0 && (
          <Panel title="Paired rods">
            <RodGrid items={post.rods} />
          </Panel>
        )}
      </ContentPage>
    )
  }

  const cat = await sanityFetch({
    query: lureGearCategoryBySlugQuery,
    params: { slug },
    tags: detailTags('lureGearCategory', slug),
  })
  if (!cat) notFound()
  const products = compact(cat.products)
  return (
    <ContentPage
      doc={{ ...cat, lures: null }}
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Gear', href: '/gear' }, { name: cat.name ?? cat.code }]}
      eyebrow="Lure category"
      hero={{ src: cat.imageURL, alt: cat.name ?? 'Lure category' }}
      facts={<Facts rows={[['Code', <code key="c" className="font-mono">{cat.code}</code>]]} />}
    >
      {products.length > 0 && (
        <Panel title={`Products (${products.length})`}>
          <LureGrid items={products} />
        </Panel>
      )}
    </ContentPage>
  )
}
