import type { ReactNode } from 'react'

import Link from 'next/link'

import { clean, compact, excerpt } from '@/lib/sanity/v2/util'

import { PageHeader, linkClass } from './parts'
import type { Crumb, Refs } from './types'

export interface IndexItem {
  _id: string
  code: string
  name: string | null
  href: string | null
  image?: string | null
  excerpt?: string | null
  pageType?: string | null
}

/**
 * A list page: cards (thumbnail when the type has an image URL, a one-line
 * excerpt when it has a description), optionally grouped.
 */
export function IndexPage<T extends IndexItem>({
  title,
  crumbs,
  intro,
  items,
  groupBy,
  groupOrder,
  meta,
  children,
}: {
  title: string
  crumbs: Crumb[]
  intro?: ReactNode
  items: Refs<T>
  groupBy?: (item: T) => string | null | undefined
  groupOrder?: string[]
  meta?: (item: T) => ReactNode
  children?: ReactNode
}) {
  const list = compact(items)
  const groups = new Map<string, T[]>()
  for (const it of list) {
    const g = (groupBy?.(it) ?? '') || ''
    groups.set(g, [...(groups.get(g) ?? []), it])
  }
  const ordered = [...groups.entries()].sort(([a], [b]) => {
    if (!groupOrder) return 0
    const ia = groupOrder.indexOf(a)
    const ib = groupOrder.indexOf(b)
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
  })

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
      <PageHeader crumbs={crumbs} title={title} />
      {intro && <div className="max-w-[70ch] text-sm leading-relaxed">{intro}</div>}
      <p className="font-mono text-sm text-header">{list.length} pages</p>
      {children}
      {list.length === 0 ? (
        <p className="text-sm text-header">No pages yet.</p>
      ) : (
        ordered.map(([group, rows]) => (
          <section key={group || '_'} className="space-y-3">
            {group && (
              <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-header">
                {group} <span className="text-header/50">({rows.length})</span>
              </h2>
            )}
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((it) => {
                const href = clean(it.href)
                const img = clean(it.image ?? null)
                const text = excerpt(it.excerpt, 140)
                return (
                  <li key={it._id} className="box flex gap-3">
                    {img && (
                      // eslint-disable-next-line @next/next/no-img-element -- external image URL
                      <img src={img} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded object-cover" />
                    )}
                    <div className="min-w-0 space-y-1">
                      {href ? (
                        <Link href={href} className={`font-mono font-semibold leading-snug ${linkClass}`}>
                          {it.name ?? it.code}
                        </Link>
                      ) : (
                        <span className="font-mono font-semibold">{it.name ?? it.code}</span>
                      )}
                      <p className="font-mono text-[0.7rem] text-header/60">{it.code}</p>
                      {meta?.(it)}
                      {text && <p className="text-sm leading-relaxed">{text}</p>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </main>
  )
}
