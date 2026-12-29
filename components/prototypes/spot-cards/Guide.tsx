'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { GUIDE, MISMATCHES, ROLLOUT, SCOPE, STATUS, type GuideEntry, type Status } from './schema-guide'

type GuideState = {
  on: boolean
  /** Entry id, 'overview', or null when the panel is closed. */
  open: string | null
  filter: Status | null
  show: (id: string | null) => void
}

const GuideContext = createContext<GuideState | null>(null)

export function useGuide() {
  const ctx = useContext(GuideContext)
  if (!ctx) throw new Error('useGuide must be used inside <GuideShell>')
  return ctx
}

const byId = new Map(GUIDE.map((e) => [e.id, e]))
const STATUSES = Object.keys(STATUS) as Status[]

/** Top bar, page and schema panel. The page itself is server-rendered `children`. */
export function GuideShell({ label, children }: { label: string; children: ReactNode }) {
  const [on, setOn] = useState(true)
  const [open, setOpen] = useState<string | null>(null)
  const [filter, setFilter] = useState<Status | null>(null)

  const show = useCallback((id: string | null) => {
    setOpen((prev) => {
      // Closing returns focus to the tag that opened the panel.
      if (id === null && prev) document.getElementById(`tag-${prev}`)?.focus({ preventScroll: true })
      return id
    })
  }, [])

  // Opening the panel narrows the page and reflows the cards, so bring the
  // block being explained back into view afterwards.
  useEffect(() => {
    if (!open || open === 'overview') return
    const t = setTimeout(() => {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document.getElementById(`block-${open}`)?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
    }, 220)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && show(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, show])

  const value = useMemo(() => ({ on, open, filter, show }), [on, open, filter, show])

  return (
    <GuideContext.Provider value={value}>
      <div className="scv" data-guide={on ? 'on' : 'off'} data-panel={open ? 'open' : 'closed'}>
        <div className="topbar">
          <span className="brand">SALTY CAPE</span>
          <span className="draft">{label}</span>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            onClick={() => {
              setOn(!on)
              if (on) setOpen(null)
            }}
          >
            <span className="switch" aria-hidden />
            Schema guide
          </button>
          {on && (
            <button type="button" id="tag-overview" onClick={() => show('overview')}>
              Overview
            </button>
          )}
        </div>
        <div className="scv-page">{children}</div>
        {open && <Panel key={open} id={open} filter={filter} setFilter={setFilter} show={show} />}
      </div>
    </GuideContext.Provider>
  )
}

/** The label pinned to a block. Sits inside a positioned `.slot`. */
export function GuideTag({ id }: { id: string }) {
  const { open, show } = useGuide()
  const entry = byId.get(id)
  if (!entry) throw new Error(`No schema guide entry for "${id}"`)
  return (
    <button
      type="button"
      id={`tag-${id}`}
      className="tag"
      aria-expanded={open === id}
      onClick={() => show(open === id ? null : id)}
    >
      <span className="s">{STATUS[entry.status].label}</span>
      <span className="f">{entry.field}</span>
    </button>
  )
}

/** Wrapper that carries a block's outline, tag and anchor. */
export function GuideSlot({
  id,
  className = '',
  state,
  children,
}: {
  id: string
  className?: string
  state?: string
  children: ReactNode
}) {
  const { open, filter } = useGuide()
  const status = byId.get(id)?.status
  return (
    <div
      id={`block-${id}`}
      className={`slot g-${status} ${className}`}
      data-state={state}
      data-active={open === id}
      data-dim={filter !== null && filter !== status}
    >
      <GuideTag id={id} />
      {children}
    </div>
  )
}

/** Blocks that only make sense while the guide is showing. */
export function GuideOnly({ children }: { children: ReactNode }) {
  return useGuide().on ? children : null
}

function Panel({
  id,
  filter,
  setFilter,
  show,
}: {
  id: string
  filter: Status | null
  setFilter: (s: Status | null) => void
  show: (id: string | null) => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  const entry = byId.get(id)
  const index = entry ? GUIDE.indexOf(entry) : -1
  return (
    <aside className="panel" aria-label="Schema guide">
      <div className="panel-bar">
        <strong>{entry ? `${index + 1} of ${GUIDE.length}` : 'Overview'}</strong>
        {entry && (
          <>
            <button type="button" onClick={() => show('overview')}>
              Overview
            </button>
            <button type="button" aria-label="Previous block" disabled={index === 0} onClick={() => show(GUIDE[index - 1].id)}>
              ‹
            </button>
          </>
        )}
        <button
          type="button"
          aria-label="Next block"
          disabled={index === GUIDE.length - 1}
          onClick={() => show(GUIDE[index + 1].id)}
        >
          ›
        </button>
        <button type="button" onClick={() => show(null)}>
          Close
        </button>
      </div>
      <div className="panel-body">
        {entry ? (
          <Entry entry={entry} heading={heading} />
        ) : (
          <Overview heading={heading} filter={filter} setFilter={setFilter} show={show} />
        )}
      </div>
    </aside>
  )
}

type HeadingRef = React.RefObject<HTMLHeadingElement | null>

function Entry({ entry, heading }: { entry: GuideEntry; heading: HeadingRef }) {
  return (
    <>
      <span className={`status g-${entry.status}`}>{STATUS[entry.status].label}</span>
      <h2 ref={heading} tabIndex={-1}>
        {entry.title}
      </h2>
      <p>{entry.summary}</p>
      <h3>What each piece needs</h3>
      <ul className="parts">
        {entry.parts.map((p) => (
          <li key={p.what} className={`g-${p.status}`}>
            <span className="w">{p.what}</span>
            <code>
              {STATUS[p.status].label}: {p.field}
            </code>
            {p.note && <span>{p.note}</span>}
          </li>
        ))}
      </ul>
      {entry.code && (
        <>
          <h3>Proposed schema</h3>
          <pre tabIndex={0}>{entry.code}</pre>
        </>
      )}
      {entry.migrate && (
        <>
          <h3>Moving the content</h3>
          <p>{entry.migrate}</p>
        </>
      )}
      {entry.decide && (
        <>
          <h3>To decide</h3>
          <p className="ask">{entry.decide}</p>
        </>
      )}
    </>
  )
}

function Overview({
  heading,
  filter,
  setFilter,
  show,
}: {
  heading: HeadingRef
  filter: Status | null
  setFilter: (s: Status | null) => void
  show: (id: string) => void
}) {
  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        What this layout asks of the schema
      </h2>
      <p>
        Most of this page exists in Sanity as long rich text. The cards, charts and picker need it split into fields.
        Click any tag on the page for the detail. Every change here is a proposal; none is deployed.
      </p>
      <div className="filters" role="group" aria-label="Highlight blocks by status">
        {STATUSES.map((s) => (
          <button key={s} type="button" className={`g-${s}`} aria-pressed={filter === s} onClick={() => setFilter(filter === s ? null : s)}>
            <span className="status">
              {STATUS[s].label} {GUIDE.filter((e) => e.status === s).length}
            </span>
            <span>{STATUS[s].help}</span>
          </button>
        ))}
      </div>
      <h3>Blocks</h3>
      <ul className="index">
        {GUIDE.filter((e) => !filter || e.status === filter).map((e) => (
          <li key={e.id}>
            <button type="button" className={`g-${e.status}`} onClick={() => show(e.id)}>
              <i aria-hidden />
              <span>{e.title}</span>
              <code>{e.field}</code>
            </button>
          </li>
        ))}
      </ul>
      <h3>Where to start</h3>
      <ul className="plain">
        {SCOPE.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <h3>Order of work</h3>
      <ol>
        {ROLLOUT.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <h3>Content to check first</h3>
      <p>Sanity and the source doc disagree in these places, or the doc disagrees with itself.</p>
      <ul className="plain">
        {MISMATCHES.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </>
  )
}
