'use client'

import { useMemo } from 'react'

/** A filter facet: a key into each item's `facets`, and its heading. */
export interface FacetDef {
  key: string
  label: string
}

/** A facet with its options (value, item count), sorted by name. */
export interface FacetGroup extends FacetDef {
  options: Array<[string, number]>
}

/** facet key → the ticked values. */
export type Selection = Record<string, string[]>

/**
 * Each facet's options, counted across `items`. A facet with fewer than two
 * options is left out: it can't narrow anything.
 */
export function useFacetGroups(
  items: ReadonlyArray<{ facets?: Record<string, string[]> }>,
  facets: FacetDef[],
): FacetGroup[] {
  return useMemo(
    () =>
      facets
        .map((f) => {
          const counts = new Map<string, number>()
          for (const it of items)
            for (const v of new Set(it.facets?.[f.key] ?? [])) counts.set(v, (counts.get(v) ?? 0) + 1)
          return { ...f, options: [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])) }
        })
        .filter((g) => g.options.length > 1),
    [items, facets],
  )
}

/** OR within a facet, AND across facets. */
export function matchesFacets(
  itemFacets: Record<string, string[]> | undefined,
  groups: FacetGroup[],
  selected: Selection,
): boolean {
  return groups.every((g) => {
    const sel = selected[g.key]
    if (!sel?.length) return true
    const vals = itemFacets?.[g.key] ?? []
    return sel.some((s) => vals.includes(s))
  })
}

const heading = 'font-mono text-xs font-semibold uppercase tracking-wide text-header'

/**
 * The checkbox filter: a "Filter" title with Clear, then one group per facet,
 * each option with its count. The first group is always open; the rest fold
 * into disclosures (`allOpen` opens every group, for short lists).
 */
export function FacetPanel({
  groups,
  selected,
  onChange,
  title = 'Filter',
  allOpen = false,
}: {
  groups: FacetGroup[]
  selected: Selection
  onChange: (next: Selection) => void
  title?: string
  allOpen?: boolean
}) {
  const activeCount = Object.values(selected).reduce((n, a) => n + a.length, 0)
  const toggle = (key: string, value: string) => {
    const cur = selected[key] ?? []
    onChange({ ...selected, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] })
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-sm font-semibold uppercase tracking-wider text-header">{title}</p>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => onChange({})}
            className="font-mono text-xs font-semibold text-green-dark hover:underline"
          >
            Clear ({activeCount})
          </button>
        )}
      </div>
      <div className="mt-3 space-y-3">
        {groups.map((g, i) => {
          const sel = selected[g.key] ?? []
          const label = (
            <span className={heading}>
              {g.label}
              {sel.length > 0 && (
                <span className="ml-1.5 rounded-full bg-green-light/50 px-1.5 text-[0.65rem] text-ink">
                  {sel.length}
                </span>
              )}
            </span>
          )
          const boxes = (
            <fieldset className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
              <legend className="sr-only">{g.label}</legend>
              {g.options.map(([opt, n]) => (
                <label key={opt} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={sel.includes(opt)}
                    onChange={() => toggle(g.key, opt)}
                    className="h-3.5 w-3.5 shrink-0 accent-green-dark"
                  />
                  <span className="min-w-0 flex-1 truncate" title={opt}>
                    {opt}
                  </span>
                  <span className="font-mono text-[0.65rem] text-header/60">{n}</span>
                </label>
              ))}
            </fieldset>
          )
          return i === 0 || allOpen ? (
            <div key={g.key} className={i > 0 ? 'border-t border-box pt-3' : undefined}>
              <div className="mb-2">{label}</div>
              {boxes}
            </div>
          ) : (
            <details key={g.key} className="group border-t border-box pt-3" open={sel.length > 0 || undefined}>
              <summary className="flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
                {label}
                <span aria-hidden className="text-header/60 transition-transform group-open:rotate-90">
                  ▸
                </span>
              </summary>
              <div className="mt-2">{boxes}</div>
            </details>
          )
        })}
      </div>
    </>
  )
}
