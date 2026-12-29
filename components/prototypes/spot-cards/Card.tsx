'use client'

import { useState, type ReactNode } from 'react'

import { GuideSlot } from './Guide'

type Thumb = { src: string; w: number; h: number } | null
type CardState = 'closed' | 'more' | 'wide'

/** A section card: fixed height when closed, "More" opens it in place, "Wide" across the page. */
export function Card({
  id,
  title,
  dek,
  thumb = null,
  full = false,
  teaser,
  after,
  children,
}: {
  id: string
  title: string
  dek?: string | null
  thumb?: Thumb
  /** Always spans both columns; has no Wide button. */
  full?: boolean
  teaser: ReactNode
  /** Always visible, below the expandable text. */
  after?: ReactNode
  children: ReactNode
}) {
  const [state, setState] = useState<CardState>('closed')
  const closed = state === 'closed'
  return (
    <GuideSlot id={id} state={state} className={full ? 'full' : ''}>
      <section className="card doc" aria-labelledby={`title-${id}`}>
        {thumb && (
          // eslint-disable-next-line @next/next/no-img-element -- static prototype image, fixed crop
          <img className="thumb" src={thumb.src} width={thumb.w} height={thumb.h} alt="" loading="lazy" />
        )}
        <h2 id={`title-${id}`}>{title}</h2>
        {dek && <p className="dek">{dek}</p>}
        <div className="teaser" hidden={!closed}>
          {teaser}
        </div>
        <div hidden={closed}>{children}</div>
        {after}
        <div className="cbar">
          <button type="button" className="pill" aria-expanded={!closed} onClick={() => setState(closed ? 'more' : 'closed')}>
            {closed ? 'More' : 'Less'} <span aria-hidden>{closed ? '▾' : '▴'}</span>
          </button>
          {!full && (
            <button type="button" className="pill wide-btn" onClick={() => setState(state === 'wide' ? 'more' : 'wide')}>
              {state === 'wide' ? 'Narrow' : 'Wide'} <span aria-hidden>↔</span>
            </button>
          )}
        </div>
      </section>
    </GuideSlot>
  )
}

/** Full-width one-line bar (nearby spots, boat ramps) with a details table. */
export function SlimBar({ id, label, summary, children }: { id: string; label: string; summary: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <GuideSlot id={id} className="full">
      <section className="card slim" aria-label={label}>
        <div className="slim-row">
          <h2 className="label">{label}</h2>
          {summary}
          <button type="button" className="pill" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Less' : 'Details'} <span aria-hidden>{open ? '▴' : '▾'}</span>
          </button>
        </div>
        <div hidden={!open} style={{ marginTop: 12 }}>
          {children}
        </div>
      </section>
    </GuideSlot>
  )
}
