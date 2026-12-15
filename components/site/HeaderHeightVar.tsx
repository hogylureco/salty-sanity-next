'use client'

import { useEffect } from 'react'

/**
 * Publishes the sticky site header's live height as `--site-header-h` on <html>,
 * so things that stick *below* the header (the spot tab bar, the on-page TOC,
 * anchor scroll offsets) track it even as it grows, e.g. when the breadcrumb
 * row slides down into it on scroll. Renders nothing.
 */
export function HeaderHeightVar({ targetId }: { targetId: string }) {
  useEffect(() => {
    const el = document.getElementById(targetId)
    if (!el) return
    const root = document.documentElement
    const sync = () => root.style.setProperty('--site-header-h', `${el.offsetHeight}px`)
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    return () => {
      ro.disconnect()
      root.style.removeProperty('--site-header-h')
    }
  }, [targetId])
  return null
}
