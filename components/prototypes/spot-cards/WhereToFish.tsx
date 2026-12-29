'use client'

import { useState } from 'react'

import { RATINGS, type Matrix, type Rating, type Sea } from './matrix'

/** Ranks the sub-spots for a chosen tide and wind, best rating first. */
export function WhereToFish({ tides, winds, sea }: { tides: Matrix; winds: string[]; sea: Sea }) {
  const stages = Object.keys(tides)
  const [tide, setTide] = useState(stages[0])
  const [wind, setWind] = useState(1)
  const order = Object.keys(RATINGS) as Rating[]
  const ranked = tides[tide].rows
    .map((r) => ({ name: r.name, ...r.cells[wind] }))
    .sort((a, b) => order.indexOf(a.rating as Rating) - order.indexOf(b.rating as Rating))
  return (
    <>
      <div className="picker">
        <div role="group" aria-label="Tide">
          <p className="label">Tide</p>
          <div className="seg">
            {stages.map((s) => (
              <button key={s} type="button" aria-pressed={s === tide} onClick={() => setTide(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Wind">
          <p className="label">Wind</p>
          <div className="seg">
            {winds.map((w, i) => (
              <button key={w} type="button" aria-pressed={i === wind} onClick={() => setWind(i)}>
                {w}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="readbox" aria-live="polite">
        <p>
          <b>{tide}.</b> {tides[tide].intro}
        </p>
        <p>
          <b>{winds[wind]} wind.</b>{' '}
          {sea[winds[wind]]?.[tide] ?? 'No directional current: the drift and the sea are wind only.'}
        </p>
      </div>
      <ol className="rank">
        {ranked.map((r, i) => (
          <li key={r.name}>
            <span className="n">{i + 1}</span>
            <div>
              <p className="name">{r.name}</p>
              {r.note && <p className="note">{r.note}</p>}
            </div>
            <span className={`badge ${r.rating}`}>{RATINGS[r.rating as Rating]}</span>
          </li>
        ))}
      </ol>
    </>
  )
}
