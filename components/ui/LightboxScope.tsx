'use client'

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'

/**
 * Click-to-enlarge for server-rendered images. Wrap any server content in
 * <LightboxScope>; inside it, render each enlargeable image inside a
 *
 *   <button type="button" data-lightbox="<group>" data-src data-alt data-caption>
 *
 * (see `lightboxTrigger` in ./lightbox). A click (or Enter/Space, which buttons turn into a
 * click) opens a modal on that image; every trigger in the scope with the same
 * group becomes the gallery, in document order, so ←/→ and the arrow buttons
 * step through it. Esc, the ✕ or a click on the backdrop closes it and focus
 * returns to the trigger. The content stays server-rendered: this component
 * only listens (event delegation) and draws the modal.
 */
interface LightboxImage {
  src: string
  alt: string
  caption: string | null
}

export function LightboxScope({ children }: { children: ReactNode }) {
  const scopeRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const [gallery, setGallery] = useState<LightboxImage[]>([])
  const [index, setIndex] = useState<number | null>(null)
  const open = index !== null && gallery.length > 0

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const trigger = (e.target as HTMLElement).closest<HTMLElement>('[data-lightbox]')
    if (!trigger || !scopeRef.current?.contains(trigger)) return
    e.preventDefault()
    const group = trigger.dataset.lightbox
    const triggers = Array.from(
      scopeRef.current.querySelectorAll<HTMLElement>(`[data-lightbox="${CSS.escape(group ?? '')}"]`),
    )
    setGallery(
      triggers.map((t) => ({ src: t.dataset.src ?? '', alt: t.dataset.alt ?? '', caption: t.dataset.caption || null })),
    )
    setIndex(Math.max(0, triggers.indexOf(trigger)))
    returnFocus.current = trigger
  }

  const close = useCallback(() => {
    setIndex(null)
    returnFocus.current?.focus()
  }, [])
  const step = useCallback(
    (d: number) => setIndex((i) => (i === null ? i : (i + d + gallery.length) % gallery.length)),
    [gallery.length],
  )

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, close, step])

  const current = open ? gallery[index] : null
  const many = gallery.length > 1
  const navBtn =
    'absolute top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-light'

  return (
    <div ref={scopeRef} onClick={onClick}>
      {children}
      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.caption ?? current.alt ?? 'Image'}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 sm:p-10"
          onClick={(e) => {
            if (e.target === e.currentTarget) close()
          }}
        >
          <figure className="flex max-h-full max-w-6xl flex-col items-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- external ImageKit URL */}
            <img src={current.src} alt={current.alt} className="max-h-[80vh] w-auto max-w-full rounded bg-white object-contain" />
            <figcaption className="mt-3 text-center font-mono text-sm text-white/90">
              {current.caption}
              {many && (
                <span className="ml-2 text-white/50">
                  {index! + 1} / {gallery.length}
                </span>
              )}
            </figcaption>
          </figure>

          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-3 top-3 rounded-full bg-white/10 px-3 py-1.5 font-mono text-lg text-white hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-light"
          >
            ✕
          </button>
          {many && (
            <>
              <button type="button" onClick={() => step(-1)} aria-label="Previous image" className={`${navBtn} left-2 sm:left-4`}>
                <Chevron dir="left" />
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next image" className={`${navBtn} right-2 sm:right-4`}>
                <Chevron dir="right" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-6 w-6">
      <path d={dir === 'left' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
    </svg>
  )
}
