import type { ReactNode } from 'react'

import { ExpandableTagColumns } from '@/components/spot/ExpandableTagColumns'
import {
  CalendarIcon,
  FishCalendarIcon,
  FishIcon,
  HookIcon,
  InfoIcon,
  MinnowIcon,
  PinIcon,
  RadarIcon,
} from '@/components/spot/TagIcons'
import { ThumbTagList, VISIBLE_ROWS, type ThumbTag } from '@/components/spot/ThumbTagList'
import { ChipGroups, RefChips } from '@/components/v2/parts'
import type { RefItem, Refs } from '@/components/v2/types'
import { clean, compact } from '@/lib/sanity/v2/util'

/**
 * The tag layouts shared by the spot and video detail templates, so the two
 * pages present taxonomy the same way:
 *
 * - <TagStrip>: the icon + white-chip strip under the title (where / what /
 *   when), ending with the doc's code.
 * - <LeadSummary>: the drop-cap summary box with a "Keep reading" jump.
 * - <HowToFishBox>: Structure / Approaches / Technique thumbnail columns (six
 *   rows, one "show all" arrow), parent lures as image cards, lure categories
 *   as a chip slider, and Mode chips.
 * - <MicroSeasonBox>: micro-season image cards with each season's dates.
 *
 * Every piece renders nothing when it has nothing to show.
 */

const boxTitle = 'font-mono text-sm font-semibold uppercase tracking-wider text-header'

/* ------------------------------------------------------------------ strip */

export interface StripTags {
  regions?: Refs<RefItem>
  macroRegions?: Refs<RefItem>
  zones?: Refs<RefItem>
  targetSpecies?: Refs<RefItem>
  baitfish?: Refs<RefItem>
  methods?: Refs<RefItem>
  seasons?: Refs<RefItem>
}

/**
 * Full width under the title, no box. Geography leads (regions + macro
 * regions, de-duplicated), then zone, species, baitfish, method, season, and
 * the code. Each group is an icon + white chips; the group name is the icon's
 * tooltip and screen-reader text. Empty groups are left out.
 */
export function TagStrip({
  tags,
  code,
  codeLabel = 'Code',
}: {
  tags: StripTags
  code?: string | null
  codeLabel?: string
}) {
  const seen = new Set<string>()
  const geography = [...compact(tags.regions), ...compact(tags.macroRegions)].filter(
    (r) => !seen.has(r._id) && !!seen.add(r._id),
  )
  type Group = { label: string; items: Refs<RefItem>; icon: ReactNode; text?: string | null }
  const all: Group[] = [
    { label: 'Region', items: geography, icon: <PinIcon /> },
    { label: 'Zone', items: tags.zones, icon: <RadarIcon /> },
    { label: 'Target species', items: tags.targetSpecies, icon: <FishIcon /> },
    { label: 'Baitfish', items: tags.baitfish, icon: <MinnowIcon /> },
    { label: 'Method', items: tags.methods, icon: <HookIcon /> },
    { label: 'Season', items: tags.seasons, icon: <CalendarIcon /> },
    // The code is plain text (not a link), so it carries `text`, not refs.
    { label: codeLabel, items: null, icon: <InfoIcon />, text: clean(code ?? null) },
  ]
  const groups = all.filter((g) => !!g.text || compact(g.items).length > 0)
  if (groups.length === 0) return null

  return (
    <aside aria-label="Species, season and region">
      <dl className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {groups.map((g) => (
          <div key={g.label} className="flex min-w-0 max-w-full items-center gap-2">
            <dt className="text-header" title={g.label}>
              {g.icon}
              <span className="sr-only">{g.label}</span>
            </dt>
            <dd className="min-w-0">
              {g.text ? (
                <code className="inline-block rounded-[5px] bg-box px-2 py-1 font-mono text-xs text-header shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
                  {g.text}
                </code>
              ) : (
                <RefChips items={g.items} tone="white" />
              )}
            </dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}

/* ------------------------------------------------------------------- lead */

/**
 * The summary box: plain paragraphs (from `leadParagraphs`), a drop cap on the
 * first letter, and a "Keep reading" button that jumps to `keepReadingHref`.
 * No visible title; `srTitle` is the screen-reader heading.
 */
export function LeadSummary({
  paragraphs,
  srTitle,
  keepReadingHref,
}: {
  paragraphs: string[]
  srTitle: string
  keepReadingHref?: string | null
}) {
  if (paragraphs.length === 0) return null
  return (
    <div className="box flex flex-col">
      <h2 className="sr-only">{srTitle}</h2>
      <div className="flex-1">
        {paragraphs.map((p, i) => (
          <p
            key={i}
            className={`my-3 max-w-[68ch] leading-[1.65] first:mt-0 ${
              i === 0
                ? 'first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:font-mono first-letter:text-5xl first-letter:font-bold first-letter:leading-[0.8] first-letter:text-header'
                : ''
            }`}
          >
            {p}
          </p>
        ))}
      </div>
      {keepReadingHref && (
        <a
          href={keepReadingHref}
          className="mt-4 inline-flex items-center gap-1.5 self-start rounded-[5px] bg-red-dark px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-header"
        >
          Keep reading <span aria-hidden>↓</span>
        </a>
      )}
    </div>
  )
}

/* ------------------------------------------------------------ how to fish */

type Thumbs = ReadonlyArray<ThumbTag | null> | null | undefined

/**
 * The "How to Fish" box. `title` and `luresTitle` let each template word it
 * for its subject ("How to Fish This Spot" / "Lures to Fish at This Spot").
 * `showLures={false}` leaves the parent-lure cards out (the video page shows
 * them in their own <LuresBox>).
 */
export function HowToFishBox({
  id,
  title,
  luresTitle,
  structureThumbs,
  approachThumbs,
  techniqueThumbs,
  parentLureThumbs,
  lureCategories,
  modes,
  showLures = true,
}: {
  id: string
  title: string
  luresTitle: string
  showLures?: boolean
  structureThumbs?: Thumbs
  approachThumbs?: Thumbs
  techniqueThumbs?: Thumbs
  parentLureThumbs?: Thumbs
  lureCategories?: Refs<RefItem>
  modes?: Refs<RefItem>
}) {
  const columns = [
    { title: 'Structure', items: structureThumbs },
    { title: 'Approaches', items: approachThumbs },
    { title: 'Technique / retrieve', items: techniqueThumbs },
  ].filter((c) => compact(c.items).length > 0)
  const COLS = ['', 'grid-cols-1', 'md:grid-cols-2', 'md:grid-cols-3']
  const hidden = columns.reduce((n, c) => n + Math.max(0, compact(c.items).length - VISIBLE_ROWS), 0)
  const categories = compact(lureCategories)
  const chipGroups: Array<{ label: string; items: Refs<RefItem> }> = [{ label: 'Mode', items: modes }]
  const hasChips = chipGroups.some((g) => compact(g.items).length > 0)

  const blocks: Array<{ key: string; node: ReactNode }> = []
  if (columns.length > 0) {
    blocks.push({
      key: 'columns',
      node: (
        <ExpandableTagColumns hiddenCount={hidden}>
          <div className={`grid gap-x-6 gap-y-6 ${COLS[columns.length]}`}>
            {columns.map((c) => (
              <ThumbTagList key={c.title} title={c.title} items={c.items} layout="column" />
            ))}
          </div>
        </ExpandableTagColumns>
      ),
    })
  }
  if (showLures && compact(parentLureThumbs).length > 0) {
    blocks.push({
      key: 'parent-lures',
      node: <ThumbTagList title={luresTitle} items={parentLureThumbs} layout="grid" fit="contain" />,
    })
  }
  if (categories.length > 0) {
    blocks.push({
      key: 'lure-categories',
      node: (
        <section aria-label="Lure category" className="min-w-0">
          <h3 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-header">
            Lure category <span className="font-normal text-header/60">({categories.length})</span>
          </h3>
          <RefChips items={categories} slider />
        </section>
      ),
    })
  }
  if (hasChips) blocks.push({ key: 'chips', node: <ChipGroups groups={chipGroups} /> })
  if (blocks.length === 0) return null

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="box scroll-mt-28">
      <div className="flex items-center gap-2">
        <span aria-hidden className="text-sm text-header/60">
          🧭
        </span>
        <h2 id={`${id}-title`} className={boxTitle}>
          {title}
        </h2>
      </div>
      <hr className="my-3 border-body" />
      {blocks.map((b, i) => (
        <div key={b.key}>
          {i > 0 && <hr className="my-6 border-body" />}
          {b.node}
        </div>
      ))}
    </section>
  )
}

/** Parent lures as their own titled box of image cards (video page). */
export function LuresBox({ id, title, items }: { id: string; title: string; items?: Thumbs }) {
  const list = compact(items)
  if (list.length === 0) return null
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="box scroll-mt-28">
      <div className="flex items-center gap-2">
        <span aria-hidden className="text-sm text-header/60">
          🎣
        </span>
        <h2 id={`${id}-title`} className={boxTitle}>
          {title} <span className="font-normal text-header/60">({list.length})</span>
        </h2>
      </div>
      <hr className="my-3 border-body" />
      <ThumbTagList title={title} items={items} layout="grid" fit="contain" showTitle={false} />
    </section>
  )
}

/* ---------------------------------------------------------- micro-seasons */

type MonthDay = { month: number | null; day: number | null } | null

export interface MicroSeasonCard {
  _id: string
  code: string
  name: string | null
  href: string | null
  image: string | null
  subtitle: string | null
  startDate: MonthDay
  endDate: MonthDay
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monthDay = (d: MonthDay) =>
  d?.month && d.month >= 1 && d.month <= 12 ? `${MONTHS[d.month - 1]}${d.day ? ` ${d.day}` : ''}` : null

/** A micro-season's date window, or its subtitle while the v2 dates are empty. */
export function microSeasonMeta(m: Pick<MicroSeasonCard, 'startDate' | 'endDate' | 'subtitle'>): string | null {
  const range = [monthDay(m.startDate), monthDay(m.endDate)].filter(Boolean).join(' – ')
  return range || clean(m.subtitle)
}

/**
 * Micro-season cards: image, name, and the season's date window (falling back
 * to its subtitle while the v2 dates are empty).
 * - `column` (spot page): thumbnail rows, six then scrolling.
 * - `cards` (video page): image on top, name and description below, 3 across.
 */
export function MicroSeasonBox({
  items,
  layout = 'column',
}: {
  items: ReadonlyArray<MicroSeasonCard | null> | null | undefined
  layout?: 'column' | 'cards'
}) {
  const cards: ThumbTag[] = compact(items).map((m) => ({ ...m, meta: microSeasonMeta(m) }))
  if (cards.length === 0) return null
  return (
    <section className="box min-w-0" aria-labelledby="sec-micro-seasons-title">
      <div className="flex items-center gap-2">
        <span aria-hidden className="text-header/60">
          <FishCalendarIcon />
        </span>
        <h2 id="sec-micro-seasons-title" className={boxTitle}>
          Micro-seasons <span className="font-normal text-header/60">({cards.length})</span>
        </h2>
      </div>
      <hr className="my-3 border-body" />
      {layout === 'cards' ? (
        <ThumbTagList title="Micro-seasons" items={cards} layout="cards" cardColumns={3} showTitle={false} />
      ) : (
        <ThumbTagList title="Micro-seasons" items={cards} layout="column" showTitle={false} />
      )}
    </section>
  )
}
