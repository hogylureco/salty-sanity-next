import type { Metadata } from 'next'
import Link from 'next/link'

import { IndexPage } from '@/components/v2/IndexPage'
import { linkClass } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { gearIndexQuery } from '@/lib/sanity/v2/queries/gearPost'
import { listTags } from '@/lib/sanity/v2/tags'
import { clean, compact } from '@/lib/sanity/v2/util'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Gear',
  description: 'Gear guides, lure categories and rods.',
}

/** Top-level gear guides by family, with lure categories and rods alongside. */
export default async function GearIndexPage() {
  const { posts, categories, rods } = await sanityFetch({
    query: gearIndexQuery,
    tags: listTags('gearPost', 'lureGearCategory', 'rod'),
  })
  const top = compact(posts).filter((p) => !p.hasParent)
  const chips = (items: Array<{ _id: string; name: string | null; code: string; href: string | null }>) => (
    <ul className="flex flex-wrap gap-2">
      {items.map((c) => {
        const href = clean(c.href)
        return (
          <li key={c._id}>
            {href ? (
              <Link href={href} className={`inline-block rounded-[5px] bg-body px-2 py-1 font-mono text-xs ${linkClass}`}>
                {c.name ?? c.code}
              </Link>
            ) : (
              c.name
            )}
          </li>
        )
      })}
    </ul>
  )
  return (
    <IndexPage
      title="Gear"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Gear' }]}
      items={top.map((p) => ({ ...p, excerpt: p.metaDescription ?? p.excerpt }))}
      groupBy={(p) => p.family ?? p.pageType}
    >
      {compact(categories).length > 0 && (
        <section className="box space-y-3">
          <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-header">Lure categories</h2>
          {chips(compact(categories))}
        </section>
      )}
      {compact(rods).length > 0 && (
        <section className="box space-y-3">
          <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-header">
            <Link href="/gear/rods" className="hover:text-green-dark">
              Rods
            </Link>
          </h2>
          {chips(compact(rods))}
        </section>
      )}
    </IndexPage>
  )
}
