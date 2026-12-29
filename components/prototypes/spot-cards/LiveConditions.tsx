'use client'

import { useState, type ReactNode } from 'react'

import type content from './west-end.json'

type Live = typeof content.live
type Pt = { h: number; v: number }

/** Sample data is in hours from midnight today; the mock's "now" is fixed so the page is static. */
const NOW = 10.5
const DAY_LABELS = ['Today', 'Tomorrow', 'Day 3', 'Day 4']
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const compass = (deg: number) => COMPASS[Math.round(deg / 45) % 8]
const DIR_COLOR: Record<string, string> = { N: '#2c6aa0', NW: '#2c6aa0', NE: '#6d3bb3', E: '#6d3bb3', S: '#a86a00', SE: '#a86a00', SW: '#0a7c5f', W: '#0a7c5f' }

function clock(h: number) {
  const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440
  const hr = Math.floor(m / 60)
  return `${hr % 12 || 12}:${String(m % 60).padStart(2, '0')}${hr < 12 ? 'a' : 'p'}`
}

/** Smooth curve through highs and lows (or max and slack). */
function smooth(pts: Pt[]): Pt[] {
  return pts.slice(0, -1).flatMap((a, i) => {
    const b = pts[i + 1]
    return Array.from({ length: 16 }, (_, k) => ({
      h: a.h + ((b.h - a.h) * k) / 16,
      v: a.v + ((b.v - a.v) * (1 - Math.cos((Math.PI * k) / 16))) / 2,
    }))
  })
}

const W = 960
const H = 240
const PAD = { l: 44, r: 16, t: 34, b: 28 }

function Chart({
  from,
  to,
  line,
  dashed,
  bars,
  marks = [],
  zero = false,
  label,
}: {
  from: number
  to: number
  line: Pt[]
  dashed?: Pt[]
  bars?: Array<Pt & { color: string }>
  marks?: Array<Pt & { text: string }>
  zero?: boolean
  label: string
}) {
  const inside = (p: Pt) => p.h >= from && p.h <= to
  const vals = [...line, ...(dashed ?? []), ...(bars ?? [])].filter(inside).map((p) => p.v)
  const lo = Math.min(...vals)
  const hi = Math.max(...vals)
  const gap = (hi - lo) * 0.15 || 1
  const y0 = bars ? 0 : lo - gap
  const y1 = hi + gap
  const x = (h: number) => PAD.l + ((h - from) / (to - from)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - (v - y0) / (y1 - y0)) * (H - PAD.t - PAD.b)
  const path = (pts: Pt[]) => pts.filter(inside).map((p, i) => `${i ? 'L' : 'M'}${x(p.h).toFixed(1)} ${y(p.v).toFixed(1)}`).join('')
  const step = to - from <= 24 ? 6 : 24
  const ticks = Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)
  const main = line.filter(inside)
  const base = zero ? y(0) : H - PAD.b
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={PAD.t} y2={H - PAD.b} stroke="#e2e7e5" />
            <text x={x(t)} y={H - 9} textAnchor={t === from ? 'start' : t === to ? 'end' : 'middle'}>
              {step === 6 ? clock(t).replace(':00', '') : t === 0 ? 'today' : `${t > 0 ? '+' : '−'}${Math.abs(t / 24)}d`}
            </text>
          </g>
        ))}
        {[lo, hi].map((v) => (
          <text key={v} x={PAD.l - 6} y={y(v) + 4} textAnchor="end">
            {Math.abs(v) < 100 ? v.toFixed(1) : Math.round(v)}
          </text>
        ))}
        {zero && <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} stroke="#8a969e" strokeDasharray="3 3" />}
        {bars?.filter(inside).map((b) => (
          <rect key={b.h} x={x(b.h) - 2} width={4} y={y(b.v)} height={H - PAD.b - y(b.v)} fill={b.color} />
        ))}
        {main.length > 1 && !bars && (
          <path d={`${path(line)}L${x(main[main.length - 1].h)} ${base}L${x(main[0].h)} ${base}Z`} fill="#2c8aa0" opacity={0.14} />
        )}
        {dashed && <path d={path(dashed)} fill="none" stroke="#a86a00" strokeWidth={1.5} strokeDasharray="5 4" />}
        {main.length > 1 && <path d={path(line)} fill="none" stroke="#0e2a3b" strokeWidth={2.2} />}
        {NOW >= from && NOW <= to && (
          <g>
            <line x1={x(NOW)} x2={x(NOW)} y1={16} y2={H - PAD.b} stroke="#0a7c5f" strokeDasharray="2 2" />
            <text className="now" x={x(NOW)} y={11} textAnchor="middle">
              NOW
            </text>
          </g>
        )}
        {marks.filter(inside).map((m) => (
          <g key={m.h}>
            <circle cx={x(m.h)} cy={y(m.v)} r={4} fill="#0a7c5f" />
            <text className="mark" x={Math.min(Math.max(x(m.h), 90), W - 60)} y={y(m.v) + (m.v === lo || m.v < 0 ? 17 : -9)} textAnchor="middle">
              {m.text}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

const TABS = [
  ['tide', 'Tide'],
  ['curr', 'Current'],
  ['fcst', 'Forecast'],
  ['wind', 'Wind'],
  ['seas', 'Seas'],
  ['baro', 'Baro'],
  ['hist', 'History'],
  ['sst', 'SST'],
  ['wmap', 'Wind map'],
  ['wave', 'Wave map'],
  ['rain', 'Rain'],
  ['noaa', 'NOAA chart'],
] as const
type Tab = (typeof TABS)[number][0]

export function LiveConditions({ live }: { live: Live }) {
  const [tab, setTab] = useState<Tab>('curr')
  const [day, setDay] = useState(0)
  const [period, setPeriod] = useState(0)
  const { sample, stations } = live

  const at = <T extends { h: number }>(rows: T[]) => rows.reduce((a, b) => (Math.abs(b.h - NOW) < Math.abs(a.h - NOW) ? b : a))
  const obs = at(sample.obs)
  const before = sample.obs.find((r) => r.h === obs.h - 3) ?? obs
  const sea = at(sample.marine)
  const nextTide = sample.tide.find((t) => t.h > NOW)!
  const nextCurrent = sample.curr.find((t) => t.h > NOW && t.type !== 'slack')!
  const strip: Array<[string, string, string]> = [
    ['Wind', `${Math.round(obs.kt)} kt ${compass(obs.dir)}`, `gust ${Math.round(obs.g)}`],
    ['Tide', nextTide.type === 'H' ? 'Rising' : 'Falling', `${nextTide.type === 'H' ? 'high' : 'low'} ${clock(nextTide.h)}`],
    ['Current', nextCurrent.type === 'flood' ? 'Flood' : 'Ebb', `max ${clock(nextCurrent.h)} · ${Math.abs(nextCurrent.v)} kt`],
    ['Waves', `${sea.ft.toFixed(1)} ft`, `${sea.per.toFixed(0)} s period`],
    ['Sea temp', `${Math.round(sea.sst)}°F`, 'surface'],
    ['Baro', `${Math.round(obs.mb)} mb`, `${obs.mb >= before.mb ? '+' : '−'}${Math.abs(obs.mb - before.mb).toFixed(1)} in 3 h`],
  ]

  const span = { from: day * 24, to: day * 24 + 24 }
  let body: ReactNode
  if (tab === 'tide') {
    body = (
      <Chart {...span} label="Sample tide height, feet" line={smooth(sample.tide)} marks={sample.tide.map((t) => ({ ...t, text: `${t.v} ft ${clock(t.h)}` }))} />
    )
  } else if (tab === 'curr') {
    body = (
      <Chart
        {...span}
        zero
        label="Sample current speed, knots; flood above the line, ebb below"
        line={smooth(sample.curr)}
        marks={sample.curr.filter((c) => c.type !== 'slack').map((c) => ({ ...c, text: `${Math.abs(c.v)} kt ${c.type} ${clock(c.h)}` }))}
      />
    )
  } else if (tab === 'wind') {
    body = (
      <Chart from={0} to={72} label="Sample wind forecast, knots; gusts dashed" line={sample.forecast.map((r) => ({ h: r.h, v: r.kt }))} dashed={sample.forecast.map((r) => ({ h: r.h, v: r.g }))} />
    )
  } else if (tab === 'seas') {
    body = <Chart from={-48} to={72} label="Sample wave height, feet" line={sample.marine.map((r) => ({ h: r.h, v: r.ft }))} />
  } else if (tab === 'baro') {
    body = <Chart from={-72} to={24} label="Sample pressure, millibars" line={sample.obs.map((r) => ({ h: r.h, v: r.mb }))} />
  } else if (tab === 'hist') {
    body = (
      <Chart from={-168} to={24} label="Sample observed wind, last 7 days, colored by direction" line={[]} bars={sample.obs.map((r) => ({ h: r.h, v: r.kt, color: DIR_COLOR[compass(r.dir)] }))} />
    )
  } else if (tab === 'fcst') {
    const p = sample.days[period]
    body = (
      <>
        {sample.alerts.map((a) => (
          <p key={a.event} className="alert">
            <b>{a.event}</b> · {stations.marineZoneName}, {DAY_LABELS[Math.floor(a.on / 24)]} {clock(a.on)} to {DAY_LABELS[Math.floor(a.off / 24)]} {clock(a.off)}
          </p>
        ))}
        <div className="days">
          {sample.days.map((d, i) => (
            <button key={d.h} type="button" aria-pressed={i === period} onClick={() => setPeriod(i)}>
              {DAY_LABELS[Math.floor(i / 2)] ?? `Day ${Math.floor(i / 2) + 1}`} {d.day ? '' : 'night'}
              <b>{d.temp}°F</b>
              {d.short}
            </button>
          ))}
        </div>
        <p className="para" aria-live="polite">
          {p.text} {sample.marineText[period] && <>On the water: {sample.marineText[period].text}</>}
        </p>
      </>
    )
  } else {
    const map = live.maps[tab]
    body = (
      <div className="lv-map">
        {/* eslint-disable-next-line @next/next/no-img-element -- static prototype image */}
        <img src={map.image.src} width={map.image.w} height={map.image.h} alt={map.image.alt} />
      </div>
    )
  }

  const note = (live.notes as Partial<Record<Tab, string>>)[tab]
  const byDay = tab === 'tide' || tab === 'curr'
  return (
    <>
      <p className="muted">
        <span className="sample">Sample</span>
        All readings here are made up. The real page would load them live from NOAA, the weather service and Xweather.
      </p>
      <dl className="strip">
        {strip.map(([k, v, s]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>
              <b>{v}</b>
              <small>{s}</small>
            </dd>
          </div>
        ))}
      </dl>
      <div className="lv-tabs" role="group" aria-label="Conditions view">
        {TABS.map(([id, name], i) => (
          <button key={id} type="button" className={i > 6 ? 'map' : undefined} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {name}
          </button>
        ))}
      </div>
      {byDay && (
        <div className="lv-day">
          <button type="button" aria-label="Previous day" disabled={day === 0} onClick={() => setDay(day - 1)}>
            ‹
          </button>
          <span aria-live="polite">{DAY_LABELS[day]}</span>
          <button type="button" aria-label="Next day" disabled={day === DAY_LABELS.length - 1} onClick={() => setDay(day + 1)}>
            ›
          </button>
        </div>
      )}
      {body}
      {note && <p className="lv-note">{note}</p>}
      <p className="lv-cap">
        {`On the live page: ${live.captions[tab]} Advisory only. Go / no-go is the operator’s call.`}
      </p>
    </>
  )
}
