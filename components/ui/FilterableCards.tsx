'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { FacetPanel, matchesFacets, useFacetGroups, type FacetDef, type Selection } from './facets'

export type { FacetDef } from './facets'

/** One card: its values per facet, and the card itself (rendered on the server). */
export interface FilterItem {
  id: string
  /** facet key → this item's values for that facet. */
  facets: Record<string, string[]>
  card: ReactNode
  /** Sub-section key, when the grid is split into `sections`. */
  section?: string
}

const COLUMNS = {
  3: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
} as const

/**
 * A card grid with a checkbox filter column on its left (stacked above it on
 * small screens). On desktop the filter column is sticky, so it stays in view
 * while you scroll its section. Options come from the items, with counts.
 * Values combine with OR inside a facet and AND across facets.
 *
 * `sections` splits the cards into titled sub-sections (in that order; items
 * whose section isn't listed are dropped), all driven by the one filter.
 * `pageSize` shows that many cards per (sub-)section, then "Show more".
 * `title` names the grid at the top of the sticky filter box once the
 * section's own heading has scrolled away, so you know which list it filters.
 */
export function FilterableCards({
  items,
  facets,
  columns = 5,
  noun,
  pageSize,
  sections,
  title,
}: {
  items: FilterItem[]
  facets: FacetDef[]
  columns?: keyof typeof COLUMNS
  /** [singular, plural] for the result count. */
  noun: [string, string]
  /**
   * Show this many cards at first, then a "Show more" button adds another
   * page. For cards that each load several images (spot chart thumbnails).
   * Omit to show every card.
   */
  pageSize?: number
  sections?: Array<{ key: string; title: string }>
  /** The grid's name, shown in the filter box while scrolled into the grid. */
  title?: string
}) {
  const [selected, setSelected] = useState<Selection>({})
  const [limits, setLimits] = useState<Record<string, number>>({})

  // `scrolled`: the top of the grid has passed under the sticky site header,
  // i.e. the section heading is out of view, so the filter box shows `title`.
  const topRef = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const el = topRef.current
    if (!el || !title) return
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--site-header-h')) || 64
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting && e.boundingClientRect.top < headerH), {
      rootMargin: `-${headerH}px 0px 0px 0px`,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [title])
  const groups = useFacetGroups(items, facets)

  const filtered = useMemo(
    () => items.filter((it) => matchesFacets(it.facets, groups, selected)),
    [items, groups, selected],
  )

  const block = (key: string, list: FilterItem[]) => {
    const limit = limits[key] ?? pageSize ?? Infinity
    const shown = list.slice(0, limit)
    const remaining = list.length - shown.length
    return (
      <>
        <ul className={`grid gap-4 ${COLUMNS[columns]}`}>
          {shown.map((it) => (
            <li key={it.id} className="min-w-0">
              {it.card}
            </li>
          ))}
        </ul>
        {remaining > 0 && pageSize && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setLimits((p) => ({ ...p, [key]: limit + pageSize }))}
              className="rounded-[5px] border border-body bg-box px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-header transition-colors hover:border-green-light hover:text-green-dark"
            >
              Show {Math.min(pageSize, remaining)} more ({remaining} left)
            </button>
          </div>
        )}
      </>
    )
  }

  const grid = (
    <div className="min-w-0">
      <p className="mb-3 font-mono text-xs text-header">
        {filtered.length === items.length
          ? `${items.length} ${items.length === 1 ? noun[0] : noun[1]}`
          : `${filtered.length} of ${items.length} ${noun[1]}`}
      </p>
      {filtered.length === 0 ? (
        <p className="text-sm text-header">Nothing matches these filters.</p>
      ) : sections ? (
        <div className="space-y-8">
          {sections.map((s) => {
            const list = filtered.filter((it) => it.section === s.key)
            if (list.length === 0) return null
            return (
              <section key={s.key} aria-label={s.title}>
                <h3 className="mb-3 border-b border-body pb-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-header">
                  {s.title} <span className="font-normal text-header/60">({list.length})</span>
                </h3>
                {block(s.key, list)}
              </section>
            )
          })}
        </div>
      ) : (
        block('all', filtered)
      )}
    </div>
  )

  if (groups.length === 0) return grid

  return (
    <>
      <div ref={topRef} aria-hidden />
      <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <aside
          aria-label="Filter"
          className="mb-6 rounded-[5px] bg-body p-3 lg:sticky lg:mb-0 lg:max-h-[calc(100vh_-_var(--site-header-h,4rem)_-_2rem)] lg:overflow-y-auto"
          style={{ top: 'calc(var(--site-header-h, 4rem) + 1rem)' }}
        >
          {title && (
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-200 ${
                scrolled ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
              aria-hidden={!scrolled}
            >
              <p className="overflow-hidden">
                <span className="mb-3 block border-b border-box pb-2 font-mono text-sm font-bold text-green-dark">
                  {title}
                </span>
              </p>
            </div>
          )}
          <FacetPanel groups={groups} selected={selected} onChange={setSelected} />
        </aside>
        {grid}
      </div>
    </>
  )
}
