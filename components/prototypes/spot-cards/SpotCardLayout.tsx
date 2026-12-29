import type { ReactNode } from 'react'

import Link from 'next/link'

import { Card, SlimBar } from './Card'
import { CheatSheet, MapDeck } from './Carousel'
import { GuideOnly, GuideShell, GuideSlot } from './Guide'
import { LiveConditions } from './LiveConditions'
import { RATINGS, type Rating } from './matrix'
import { WhereToFish } from './WhereToFish'
import content from './west-end.json'
import './spot-cards.css'

/**
 * Static prototype of the card-based spot page (layout v2.8). All content comes
 * from west-end.json, extracted from the HTML mock in `mds/`. Its shape follows
 * the fields proposed in schema-guide.ts. No Sanity reads.
 */

type Img = { src: string; w: number; h: number; alt: string }

function Picture({ image }: { image: Img }) {
  // eslint-disable-next-line @next/next/no-img-element -- static prototype image with known size
  return <img src={image.src} width={image.w} height={image.h} alt={image.alt} loading="lazy" />
}

/** Doc text, stored as simple HTML (p, ul, li, strong, em) in the committed JSON file. */
function Prose({ html }: { html: string }) {
  return <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
}

function Table({ head, rows, className = '' }: { head?: string[]; rows: ReactNode[][]; className?: string }) {
  return (
    <div className={`tablewrap ${className}`} tabIndex={0} role="region" aria-label="Table, scrolls sideways">
      <table>
        {head && (
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Tiles({ items }: { items: Array<{ title: string; html: string }> }) {
  return (
    <div className="tiles">
      {items.map((t) => (
        <div key={t.title} className="tile">
          <h4>{t.title}</h4>
          <Prose html={t.html} />
        </div>
      ))}
    </div>
  )
}

/** Closed-card list: the first few titles, then "+n more". */
function Glance({ items, max = 6 }: { items: ReactNode[]; max?: number }) {
  return (
    <ul className="glance">
      {items.slice(0, max).map((t, i) => (
        <li key={i}>{t}</li>
      ))}
      {items.length > max && <li className="more-n">+{items.length - max} more</li>}
    </ul>
  )
}

function Part({ part }: { part: (typeof content.parts)[number] }) {
  return (
    <div className="divider">
      <p className="eyebrow">{part.eyebrow}</p>
      <h2>{part.title}</h2>
      {part.note && (
        <details className="sysnote">
          <summary>What this part is</summary>
          <p>{part.note}</p>
        </details>
      )}
    </div>
  )
}

function Heat() {
  const { months, rows } = content.opportunity
  return (
    <div className="heat">
      <span />
      {months.map((m) => (
        <span key={m} className="hm">
          {m}
        </span>
      ))}
      <span className="ha" />
      {rows.map((r) => (
        <div key={r.code} style={{ display: 'contents' }}>
          <span className="hl">
            <b>{r.species}</b> {r.method}
          </span>
          {r.scores.map((s, i) => (
            <span key={i} className={`hc h${s}`} title={`${months[i]}: ${s}`}>
              {s}
            </span>
          ))}
          <a className="ha" href={r.href}>
            {r.approach} ›
          </a>
        </div>
      ))}
    </div>
  )
}

function MonthChart() {
  const { months, targets, bait } = content.timing
  const level = ['', 'starting, arriving or thinning', 'in']
  const group = (title: string, data: Record<string, number[]>) => (
    <>
      <span className="mg">{title}</span>
      {Object.entries(data).map(([name, levels]) => (
        <div key={name} style={{ display: 'contents' }}>
          <span>{name}</span>
          {levels.map((l, i) => (
            <span key={i} className="mc">
              {l > 0 && <i className={`dot d${l}`} role="img" aria-label={`${months[i]}: ${level[l]}`} />}
            </span>
          ))}
        </div>
      ))}
    </>
  )
  return (
    <div className="mchart">
      <span className="mm" />
      {months.map((m) => (
        <span key={m} className="mm">
          {m.slice(0, 3)}
        </span>
      ))}
      {group('Targets', targets)}
      {group('Bait', bait)}
    </div>
  )
}

const monthKey = (
  <p className="key">
    <span>
      <i className="dot d2" aria-hidden /> in
    </span>
    <span>
      <i className="dot d1" aria-hidden /> starting, arriving or thinning
    </span>
  </p>
)

function FullMatrix() {
  const { tides, winds, sea, sea_intro, intro } = content.matrix
  const seaRows = sea as Record<string, Record<string, string>>
  return (
    <details className="more">
      <summary>The full matrix: every tide, wind and sub-spot, plus sea and drift</summary>
      <p className="para">{intro}</p>
      {Object.entries(tides).map(([tide, t]) => (
        <div key={tide}>
          <h3>{tide} tide</h3>
          <p className="para">{t.intro}</p>
          <Table
            className="matrix"
            head={['Sub-spot', ...winds]}
            rows={t.rows.map((r) => [
              r.name,
              ...r.cells.map((c, i) => (
                <span key={i}>
                  <strong>{RATINGS[c.rating as Rating]}.</strong> {c.note}
                </span>
              )),
            ])}
          />
        </div>
      ))}
      <h3>Sea and drift</h3>
      <p className="para">{sea_intro}</p>
      <Table head={['Wind', 'Outgoing', 'Incoming']} rows={winds.map((w) => [w, seaRows[w].Outgoing, seaRows[w].Incoming])} />
      <p className="muted">
        The doc also repeats the wind and tide strategy tables here. They are identical to the cards below, so this page shows them once.
      </p>
    </details>
  )
}

export function SpotCardLayout() {
  const { hero, deck, parts, cards, live, matrix, approaches, plates, nearby, ramps } = content
  const split = plates.findIndex((p) => p.kind === 'Approach')
  const firstParagraphs = (html: string, n: number) => html.split('</p>').slice(0, n).join('</p>') + '</p>'
  const plate = (p: (typeof plates)[number]) => (
    <div key={p.image.src} className="plate">
      <p>
        <span>{p.kind}</span>
        {p.code} · {p.name}
        {p.playbook && <em>{p.playbook}</em>}
      </p>
      <figure>
        <Picture image={p.image} />
        <figcaption>
          <b>{p.view}</b>
          {p.name}
        </figcaption>
      </figure>
    </div>
  )

  return (
    <GuideShell label="Spot page card layout v2.8 · static prototype">
      <header className="hero">
        <div className="wrap">
          <GuideSlot id="hero">
            <p className="crumbs">Spots › Buzzards Bay › {hero.title}</p>
            <p className="eyebrow">{hero.eyebrow}</p>
            <h1>{hero.title}</h1>
            <p className="lede">{hero.lede}</p>
            <p className="subspots">{hero.subSpots.join(' · ')}</p>
            <ul className="chips">
              {hero.chips.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </GuideSlot>
        </div>
      </header>

      <main className="wrap cards">
        <div className="phone slot full">
          <div className="app">
            <h3>Good on mobile. Soars on desktop.</h3>
            <p>Open this page on a laptop or tablet for the maps, tables and the wind and tide matrix at full size. On a phone, turn it sideways for the tables.</p>
          </div>
        </div>

        <GuideSlot id="deck" className="full">
          <section className="card" aria-label="Maps">
            <MapDeck
              slides={deck.map((s, i) => (
                <figure key={s.title}>
                  <Picture image={s.image} />
                  <figcaption>
                    <b>
                      {i + 1} of {deck.length} · {s.title}
                    </b>
                    {s.caption}
                  </figcaption>
                </figure>
              ))}
            />
          </section>
        </GuideSlot>

        {/* Part 1: The Pattern Layer */}
        <GuideSlot id="parts" className="full">
          <Part part={parts[0]} />
        </GuideSlot>

        <Card id="notes" {...cards.notes} teaser={<Prose html={content.notes} />}>
          <Prose html={content.notes} />
        </Card>

        <Card id="location" {...cards.location} teaser={<Prose html={firstParagraphs(content.location, 2)} />}>
          <Prose html={content.location} />
        </Card>

        <Card id="fishy" {...cards.fishy} teaser={<Glance items={content.fishy.map((f) => f.title)} />}>
          <Tiles items={content.fishy} />
        </Card>

        <Card
          id="subs"
          {...cards.subs}
          teaser={<Glance items={content.subSpots.items.map((s) => `${s.number}. ${s.name}`)} />}
        >
          <p className="para">{content.subSpots.intro}</p>
          <div className="tiles">
            {content.subSpots.items.map((s) => (
              <div key={s.code} className="tile">
                <h4>
                  {s.number}. {s.name}
                </h4>
                <p className="para">{s.approachRole}</p>
                <dl className="facts">
                  <dt>Depth</dt>
                  <dd>{s.depth}</dd>
                  <dt>Structure</dt>
                  <dd>{s.structure}</dd>
                  <dt>Lat/long</dt>
                  <dd>{s.latLong}</dd>
                  <dt>Spot ID</dt>
                  <dd>{s.code}</dd>
                </dl>
              </div>
            ))}
          </div>
        </Card>

        <Card
          id="opp"
          {...cards.opp}
          teaser={
            <>
              <Heat />
              <p className="key">5 best of season · 0 not applicable</p>
            </>
          }
        >
          <Heat />
          <p className="key">
            {['not applicable', 'marginal', 'possible', 'consistent', 'strong', 'best of season']
              .map((label, i) => (
                <span key={label}>
                  <span className={`hc h${i}`}>{i}</span>
                  {label}
                </span>
              ))
              .reverse()}
          </p>
          <p className="muted">{content.opportunity.key}</p>
          <Prose html={content.opportunity.notes} />
        </Card>

        <Card
          id="timing"
          {...cards.timing}
          teaser={
            <>
              <MonthChart />
              {monthKey}
            </>
          }
        >
          <MonthChart />
          {monthKey}
          {content.timing.detail.map((m) => (
            <details key={m.month} className="month">
              <summary>{m.month}</summary>
              <ul className="bullets">
                {m.items.map((html) => (
                  <li key={html} dangerouslySetInnerHTML={{ __html: html }} />
                ))}
              </ul>
            </details>
          ))}
        </Card>

        {/* Part 2: The Conditions Layer */}
        <Part part={parts[1]} />

        <GuideSlot id="live" className="full">
          <section className="card" aria-labelledby="title-live">
            <p className="eyebrow">Live conditions</p>
            <h2 id="title-live">Right now at the West End</h2>
            <LiveConditions live={live} />
          </section>
        </GuideSlot>

        <GuideSlot id="matrix" className="full">
          <section className="card" aria-labelledby="title-matrix">
            <p className="eyebrow">Wind and tide</p>
            <h2 id="title-matrix">Where to fish now</h2>
            <WhereToFish tides={matrix.tides} winds={matrix.winds} sea={matrix.sea} />
            <FullMatrix />
          </section>
        </GuideSlot>

        <Card
          id="tide"
          {...cards.tide}
          teaser={
            <ul className="bars">
              {content.tide.stages.map((s) => (
                <li key={s.stage}>
                  {s.stage.split(' ')[0]}
                  <span className="bt">
                    <span style={{ width: `${s.rating * 20}%` }} />
                  </span>
                  <b>
                    {s.rating} · {s.ratingLabel}
                  </b>
                </li>
              ))}
            </ul>
          }
        >
          <p className="para">{content.tide.intro}</p>
          <Table
            head={['Tide stage', 'Current direction', 'Rating', 'Why it fishes', 'Prime window']}
            rows={content.tide.stages.map((s) => [s.stage, s.current, `${s.rating} / ${s.ratingLabel}`, s.why, s.window])}
          />
          <Tiles items={content.tide.detail} />
        </Card>

        <Card
          id="wind"
          {...cards.wind}
          teaser={
            <ul className="calls">
              {content.wind.calls.map((c) => (
                <li key={c.condition}>
                  <span className={`badge ${c.call}`}>{c.call}</span> {c.condition}
                </li>
              ))}
            </ul>
          }
        >
          <p className="para">{content.wind.intro}</p>
          <Table
            head={['Condition', 'Call', 'Routing / notes']}
            rows={content.wind.calls.map((c) => [
              c.condition,
              <span key="call">
                <span className={`badge ${c.call}`}>{c.call}</span> {c.headline}
              </span>,
              c.notes,
            ])}
          />
          <Tiles items={content.wind.detail} />
        </Card>

        <Card id="weather" {...cards.weather} teaser={<Glance items={content.weather.map((w) => w.title)} />}>
          <Tiles items={content.weather} />
        </Card>

        <Card id="pressure" {...cards.pressure} teaser={<Prose html={firstParagraphs(content.pressure, 1)} />}>
          <Prose html={content.pressure} />
        </Card>

        {/* Part 3: The B.A.S.E. Layer */}
        <Part part={parts[2]} />

        <Card id="base" {...cards.base} teaser={<Glance items={content.base.map((b) => b.title)} />}>
          <Tiles items={content.base} />
        </Card>

        <Card id="overrides" {...cards.overrides} teaser={<Glance items={content.overrides.map((o) => o.see)} max={4} />}>
          <Table
            head={['What you see', 'What it means', 'Capt. Mike’s notes']}
            rows={content.overrides.map((o) => [o.see, o.means, o.notes])}
          />
        </Card>

        {/* Part 4: Structure & Approach */}
        <Part part={parts[3]} />

        <Card
          id="structure"
          full
          {...cards.structure}
          teaser={<Prose html={firstParagraphs(content.structureIntro, 2)} />}
          after={
            <>
              <h3>Pick an approach</h3>
              <div className="fxgrid">
                {approaches.map((a) => (
                  <a key={a.code} className="fx" href={a.href}>
                    <Picture image={a.image} />
                    <div>
                      <span className="t">{a.title}</span>
                      <span className="s">{a.tagline}</span>
                      <dl className="facts">
                        <dt>When</dt>
                        <dd>{a.when}</dd>
                        <dt>Target</dt>
                        <dd>{a.target}</dd>
                        <dt>Where</dt>
                        <dd>{a.where}</dd>
                        <dt>First pick</dt>
                        <dd>{a.firstPickShort}</dd>
                      </dl>
                      <span className="open">Open the approach ›</span>
                    </div>
                  </a>
                ))}
              </div>
              <GuideSlot id="plates" className="cheat">
                <CheatSheet
                  slides={plates.map(plate)}
                  split={split}
                  structures={new Set(plates.slice(0, split).map((p) => p.code)).size}
                  approaches={plates.length - split}
                />
              </GuideSlot>
            </>
          }
        >
          <Prose html={content.structureIntro} />
        </Card>

        <Card
          id="compare"
          {...cards.compare}
          teaser={
            <Glance
              items={approaches.map((a) => (
                <span key={a.code}>
                  <b>{a.tagline}</b> {a.when}
                </span>
              ))}
            />
          }
        >
          <Table
            className="wide-table"
            head={['Approach', 'Season', 'Target', 'Zone / depth', 'Expected forage', 'First pick', 'Backup', 'Finesse / tough day']}
            rows={approaches.map((a) => [`${a.tagline} (${a.code})`, a.when, a.target, a.zoneDepth, a.forage, a.firstPick, a.backup, a.finesse])}
          />
        </Card>

        <Card id="plan" {...cards.plan} teaser={<Glance items={content.tidePlan.rows.map((r) => r.stage)} />}>
          <p className="para">{content.tidePlan.intro}</p>
          <Table
            head={['Tide stage', 'Primary zone', 'Method', 'Notes']}
            rows={content.tidePlan.rows.map((r) => [r.stage, r.zone, r.method, r.notes])}
          />
        </Card>

        {/* Part 5: Gear & Technique */}
        <Part part={parts[4]} />

        <Card id="gear" {...cards.gear} teaser={<Glance items={content.gear.rows.map((r) => r.target)} />}>
          <p className="para">{content.gear.intro}</p>
          <Table
            head={['Species / target', 'Method', 'Structure', 'Best timing', 'Top picks']}
            rows={content.gear.rows.map((r) => [
              r.target,
              r.method,
              r.structure,
              r.timing,
              <ul key="picks" className="bullets">
                {r.picks.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>,
            ])}
          />
        </Card>

        <GuideSlot id="videos">
          <section className="card" aria-labelledby="title-videos">
            <h2 id="title-videos">{cards.videos.title}</h2>
            <div className="vids">
              {content.videos.map((v) => (
                <a key={v.href} className="vid" href={v.href} target="_blank" rel="noopener noreferrer">
                  <span>
                    <Picture image={v.image} />
                    <i aria-hidden>▶</i>
                  </span>
                  {v.title}
                </a>
              ))}
            </div>
            <Link className="pill" href="/videos" prefetch={false}>
              See all 10 videos ›
            </Link>
          </section>
        </GuideSlot>

        {/* Spot facts */}
        <Part part={parts[5]} />

        <Card id="qa" {...cards.qa} teaser={<Glance items={content.qa.map((q) => q.question)} max={5} />}>
          {content.qa.map((q) => (
            <details key={q.question} className="qa">
              <summary>{q.question}</summary>
              <p>{q.answer}</p>
            </details>
          ))}
        </Card>

        <Card
          id="meta"
          {...cards.meta}
          teaser={
            <dl className="facts">
              {content.meta.slice(0, 4).map(([k, v]) => (
                <div key={k} style={{ display: 'contents' }}>
                  <dt>{k.replace(' (centroid)', '')}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          }
        >
          <Table rows={content.meta} />
        </Card>

        {(
          [
            ['nearby', 'Nearby spots', nearby, ['Spot', 'Lat/long', 'Distance', 'Profile']],
            ['ramps', 'Boat ramps', ramps, ['Ramp', 'Lat/long', 'Distance', 'Context']],
          ] as const
        ).map(([id, label, bar, head]) => (
          <SlimBar
            key={id}
            id={id}
            label={label}
            summary={
              <ul>
                {bar.items.map((n) => (
                  <li key={n.name}>
                    <b>{n.name}</b> <span>{n.distance}</span>
                  </li>
                ))}
              </ul>
            }
          >
            {bar.intro && <p className="para">{bar.intro}</p>}
            <Table head={[...head]} rows={bar.rows.map((r) => [r.name, r.latLong, r.distance, r.context])} />
          </SlimBar>
        ))}

        <GuideOnly>
          <GuideSlot id="apps" className="full">
            <div className="divider">
              <p className="eyebrow">Shown with the guide only</p>
              <h2>App cards that fill an empty slot</h2>
              <div className="apps">
                {content.apps.map((a) => (
                  <div key={a.app} className="app">
                    <p className="eyebrow">{a.eyebrow}</p>
                    <h3>{a.title}</h3>
                    <p>{a.text}</p>
                    <span>{a.cta}</span>
                  </div>
                ))}
              </div>
            </div>
          </GuideSlot>
        </GuideOnly>
      </main>

      <footer className="wrap foot">Charts are for reference only, not for navigation.</footer>
    </GuideShell>
  )
}
