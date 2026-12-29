'use client'

import { useRef, useState, type ReactNode } from 'react'

/** Scroll-snap slider state, shared by the map deck and the cheat sheet. */
function useSlides(count: number) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const go = (i: number) => {
    const el = track.current
    if (!el) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: Math.max(0, Math.min(count - 1, i)) * el.clientWidth, behavior: still ? 'auto' : 'smooth' })
  }
  const onScroll = () => {
    const el = track.current
    if (el && el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth))
  }
  return { track, index, go, onScroll }
}

function Arrows({ index, count, go, noun }: { index: number; count: number; go: (i: number) => void; noun: string }) {
  return (
    <>
      <button type="button" className="navbtn prev" aria-label={`Previous ${noun}`} disabled={index === 0} onClick={() => go(index - 1)}>
        ‹
      </button>
      <button type="button" className="navbtn next" aria-label={`Next ${noun}`} disabled={index === count - 1} onClick={() => go(index + 1)}>
        ›
      </button>
    </>
  )
}

export function MapDeck({ slides }: { slides: ReactNode[] }) {
  const { track, index, go, onScroll } = useSlides(slides.length)
  return (
    <div className="carousel deck">
      <div className="track" ref={track} onScroll={onScroll} tabIndex={0} role="region" aria-label="Spot maps">
        {slides}
      </div>
      <Arrows index={index} count={slides.length} go={go} noun="map" />
      <div className="dots">
        {slides.map((_, i) => (
          <button key={i} type="button" aria-label={`Map ${i + 1}`} aria-current={i === index} onClick={() => go(i)} />
        ))}
      </div>
    </div>
  )
}

export function CheatSheet({
  slides,
  split,
  structures,
  approaches,
}: {
  slides: ReactNode[]
  /** Index of the first approach plate. */
  split: number
  structures: number
  approaches: number
}) {
  const { track, index, go, onScroll } = useSlides(slides.length)
  return (
    <>
      <div className="cheat-top">
        <h3 className="eyebrow">Cheat sheet</h3>
        <div className="seg">
          <button type="button" aria-pressed={index < split} onClick={() => go(0)}>
            Structures · {structures}
          </button>
          <button type="button" aria-pressed={index >= split} onClick={() => go(split)}>
            Approaches · {approaches}
          </button>
        </div>
        <span className="count">
          {index + 1} / {slides.length}
        </span>
      </div>
      <div className="carousel">
        <div className="track" ref={track} onScroll={onScroll} tabIndex={0} role="region" aria-label="Structure and approach diagrams">
          {slides}
        </div>
        <Arrows index={index} count={slides.length} go={go} noun="diagram" />
      </div>
    </>
  )
}
