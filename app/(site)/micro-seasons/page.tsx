import type { Metadata } from 'next'
import Link from 'next/link'

import { IndexPage } from '@/components/v2/IndexPage'
import { linkClass } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { microSeasonsIndexQuery } from '@/lib/sanity/v2/queries/microSeason'
import { listTags } from '@/lib/sanity/v2/tags'
import { clean, compact } from '@/lib/sanity/v2/util'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Micro-seasons',
  description: 'The short windows inside each season when a specific bite turns on, and where.',
}

/** Top-level micro-seasons, each with its regional pages. */
export default async function MicroSeasonsPage() {
  const rows = await sanityFetch({ query: microSeasonsIndexQuery, tags: listTags('microSeason') })
  return (
    <IndexPage
      title="Micro-seasons"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Micro-seasons' }]}
      items={rows.map((r) => ({ ...r, excerpt: r.excerpt ?? r.subtitle }))}
      meta={(r) => {
        const children = compact(r.children)
        return (
          <>
            {r.triggerType && <p className="font-mono text-xs text-green-dark">{r.triggerType}</p>}
            {children.length > 0 && (
              <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                {children.map((c) => {
                  const href = clean(c.href)
                  return (
                    <li key={c._id}>
                      {href ? (
                        <Link href={href} className={linkClass}>
                          {c.name}
                        </Link>
                      ) : (
                        c.name
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )
      }}
    />
  )
}
