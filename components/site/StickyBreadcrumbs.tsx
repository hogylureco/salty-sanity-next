'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

import Link from 'next/link'

import { SITE_HEADER_ID, SITE_HEADER_SLOT_ID } from '@/components/site/headerIds'

export interface StickyCrumb {
  name: string
  href?: string
}

/**
 * The page's breadcrumb trail as a row of the sticky site header. It is
 * portalled into the header's `#site-header-slot` and slides down out of the
 * header's bottom edge once `watchId` (the in-page header holding the regular
 * breadcrumb) has scrolled up under the sticky header, and slides back up when
 * it returns. Full trail from `md` up; a single "‹ parent" back-link below.
 *
 * Collapsed it is zero height (a 0fr grid row), so the header is unchanged
 * until it shows; HeaderHeightVar then picks up the taller header and the
 * spot tab bar / TOC re-dock beneath it.
 */
const noopSubscribe = () => () => {}

export function StickyBreadcrumbs({ crumbs, watchId }: { crumbs: StickyCrumb[]; watchId: string }) {
  // The header slot only exists in the browser: null during SSR and hydration
  // (so markup matches), then the live element.
  const slot = useSyncExternalStore(
    noopSubscribe,
    () => document.getElementById(SITE_HEADER_SLOT_ID),
    () => null,
  )
  const [show, setShow] = useState(false)

  useEffect(() => {
    const target = document.getElementById(watchId)
    const header = document.getElementById(SITE_HEADER_ID)
    if (!target || !header) return
    // Re-created when the header's base height is known, so the observer's
    // top edge sits exactly at the header's bottom.
    const io = new IntersectionObserver(
      ([entry]) => setShow(!entry.isIntersecting && entry.boundingClientRect.top < header.offsetHeight),
      { rootMargin: `-${header.offsetHeight}px 0px 0px 0px` },
    )
    io.observe(target)
    return () => io.disconnect()
  }, [watchId])

  if (!slot || crumbs.length === 0) return null
  const parent = [...crumbs.slice(0, -1)].reverse().find((c) => c.href)

  return createPortal(
    <div
      className={`grid transition-[grid-template-rows] duration-300 ease-out ${show ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      inert={!show}
    >
      <div className="overflow-hidden">
        <nav
          aria-label="Breadcrumb"
          className={`border-t border-body transition-transform duration-300 ease-out ${show ? 'translate-y-0' : '-translate-y-full'}`}
        >
          <div className="mx-auto flex max-w-6xl items-center px-4 py-1.5 font-mono text-[0.7rem] uppercase tracking-wider text-header">
            {parent?.href && (
              <Link href={parent.href} className="whitespace-nowrap hover:text-green-dark md:hidden">
                ‹ {parent.name}
              </Link>
            )}
            <ol className="hidden min-w-0 items-center md:flex">
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1
                return (
                  <li key={`${c.name}-${i}`} className={`flex items-center ${last ? 'min-w-0' : 'shrink-0'}`}>
                    {i > 0 && (
                      <span aria-hidden className="px-1.5">
                        ›
                      </span>
                    )}
                    {c.href && !last ? (
                      <Link href={c.href} className="whitespace-nowrap hover:text-green-dark">
                        {c.name}
                      </Link>
                    ) : (
                      <span aria-current={last ? 'page' : undefined} className="truncate font-semibold text-ink">
                        {c.name}
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        </nav>
      </div>
    </div>,
    slot,
  )
}
