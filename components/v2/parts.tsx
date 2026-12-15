import type { ReactNode } from 'react'

import Link from 'next/link'

import { JsonLd } from '@/components/JsonLd'
import { SpotCard } from '@/components/SpotCard'
import { VideoCard } from '@/components/video/VideoCard'
import { breadcrumbList } from '@/lib/jsonld'
import { clean, compact } from '@/lib/sanity/v2/util'
import { formatVideoDate, videoHref, youtubeThumb } from '@/lib/video'

import type {
  Crumb,
  FactorItem,
  LureItem,
  Maybe,
  RefItem,
  Refs,
  RodItem,
  SpotItem,
  TagSet,
  VideoItem,
} from './types'

export const linkClass =
  'text-red-dark underline underline-offset-2 hover:decoration-green-light hover:decoration-2'
const chipBase = 'inline-block rounded-[5px] px-2 py-1 font-mono text-xs'
/** Chip fills: grey on a white box (default), or white on the grey page. */
const CHIP_TONE = {
  grey: `${chipBase} bg-body`,
  white: `${chipBase} bg-box shadow-[0_1px_2px_rgb(0_0_0/0.06)]`,
} as const

/** Breadcrumb trail + h1 + code line. Also emits the BreadcrumbList JSON-LD. */
export function PageHeader({
  crumbs,
  title,
  code,
  eyebrow,
  subtitle,
}: {
  crumbs: Crumb[]
  title: string
  code?: string | null
  eyebrow?: ReactNode
  subtitle?: ReactNode
}) {
  return (
    <header className="space-y-2">
      <nav aria-label="Breadcrumb" className="font-mono text-xs uppercase tracking-wider text-header">
        {crumbs.map((c, i) => (
          <span key={`${c.name}-${i}`}>
            {i > 0 && <span aria-hidden> › </span>}
            {c.href ? (
              <Link href={c.href} className="hover:text-green-dark">
                {c.name}
              </Link>
            ) : (
              c.name
            )}
          </span>
        ))}
      </nav>
      {eyebrow && <p className="font-mono text-sm text-green-dark">{eyebrow}</p>}
      <h1 className="font-mono text-3xl font-bold leading-tight text-header sm:text-4xl">{title}</h1>
      {subtitle && <p className="max-w-[68ch] text-lg text-header">{subtitle}</p>}
      {code && <p className="font-mono text-[0.7rem] text-header/50">{code}</p>}
      <JsonLd
        data={breadcrumbList(
          crumbs.map((c) => (c.href ? { name: c.name, path: c.href } : { name: c.name })),
        )}
      />
    </header>
  )
}

/** A titled `.box` panel. */
export function Panel({
  id,
  title,
  children,
  className = '',
}: {
  id?: string
  title?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section id={id} className={`box scroll-mt-28 ${className}`}>
      {title && (
        <>
          <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-header">{title}</h2>
          <hr className="my-3 border-body" />
        </>
      )}
      {children}
    </section>
  )
}

/**
 * Reference chips: links when the target has a page, inert otherwise. `tone`
 * picks the fill: grey (default) for chips inside a white box, white for chips
 * sitting directly on the grey page background. `slider` keeps them on one row
 * that scrolls sideways instead of wrapping.
 */
export function RefChips({
  items,
  tone = 'grey',
  slider = false,
}: {
  items: Refs<RefItem>
  tone?: keyof typeof CHIP_TONE
  slider?: boolean
}) {
  const chip = CHIP_TONE[tone]
  const list = compact(items)
  if (list.length === 0) return null
  return (
    <ul
      className={
        slider ? '-mx-1 flex snap-x gap-2 overflow-x-auto overscroll-x-contain px-1 pb-2' : 'flex flex-wrap gap-2'
      }
    >
      {list.map((r) => {
        const href = clean(r.href)
        const label = r.name ?? r.code ?? r._id
        return (
          <li key={r._id} className={slider ? 'shrink-0 snap-start whitespace-nowrap' : undefined}>
            {href ? (
              <Link href={href} className={`${chip} ring-1 ring-transparent hover:ring-green-light`}>
                {label}
              </Link>
            ) : (
              <span className={`${chip} text-header`}>{label}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Labelled chip groups; groups with nothing resolved are left out. `columns`
 * flows the groups into CSS columns (1 → 2 → 4) for a wide box instead of a
 * single stacked rail; a group never splits across columns.
 */
export function ChipGroups({
  groups,
  columns = false,
}: {
  groups: Array<{ label: string; items: Refs<RefItem> }>
  columns?: boolean
}) {
  const shown = groups.filter((g) => compact(g.items).length > 0)
  if (shown.length === 0) return null
  return (
    <dl className={columns ? 'columns-1 gap-8 sm:columns-2 lg:columns-4' : 'space-y-4'}>
      {shown.map((g) => (
        <div key={g.label} className={columns ? 'mb-4 break-inside-avoid' : undefined}>
          <dt className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-header">{g.label}</dt>
          <dd>
            <RefChips items={g.items} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** The taxonomy chips of the TAGS fragment, in reading order. */
export function tagGroups(tags: TagSet): Array<{ label: string; items: Refs<RefItem> }> {
  return [
    { label: 'Target species', items: tags.targetSpecies },
    { label: 'Baitfish', items: tags.baitfish },
    { label: 'Structure', items: tags.structures },
    { label: 'Approaches', items: tags.approaches },
    { label: 'Technique / retrieve', items: tags.techniques },
    { label: 'Lure category', items: tags.lureGearCategories },
    { label: 'Parent lure', items: tags.parentLures },
    { label: 'Method', items: tags.methods },
    { label: 'Mode', items: tags.modes },
    { label: 'Season', items: tags.seasons },
    { label: 'Micro-season', items: tags.microSeasons },
    { label: 'Zone', items: tags.zones },
    { label: 'Platform', items: tags.platforms },
    { label: 'Region', items: tags.regions },
    { label: 'Macro region', items: tags.macroRegions },
    { label: 'Micro region', items: tags.microRegions },
  ]
}

/** E/O factor codes, each linking to its explanation on the system long page. */
export function FactorList({ title, items }: { title: string; items: Maybe<ReadonlyArray<FactorItem>> }) {
  const list = compact(items)
  if (list.length === 0) return null
  return (
    <div>
      <p className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-header">{title}</p>
      <ul className="space-y-1 text-sm">
        {list.map((f) => {
          const href = clean(f.href)
          const label = (
            <>
              <code className="font-mono text-xs">{f.code}</code> {f.name}
            </>
          )
          return (
            <li key={f._key}>
              {href ? (
                <Link href={href} className={linkClass}>
                  {label}
                </Link>
              ) : (
                label
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Product cards (lureCatalog). */
export function LureGrid({ items, max }: { items: Refs<LureItem>; max?: number }) {
  const list = compact(items).slice(0, max)
  if (list.length === 0) return null
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {list.map((l) => {
        const href = clean(l.href)
        const img = clean(l.imageURL)
        return (
          <li key={l._id} className="flex flex-col gap-2 rounded border border-body p-2">
            {img && (
              // eslint-disable-next-line @next/next/no-img-element -- external product image
              <img src={img} alt={l.name ?? ''} loading="lazy" className="aspect-square w-full object-contain" />
            )}
            {href ? (
              <Link href={href} className={`text-sm ${linkClass}`}>
                {l.name ?? l.code}
              </Link>
            ) : (
              <span className="text-sm">{l.name ?? l.code}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Rod cards. */
export function RodGrid({ items }: { items: Refs<RodItem> }) {
  const list = compact(items)
  if (list.length === 0) return null
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((r) => {
        const href = clean(r.href)
        const img = clean(r.imageURL ?? null)
        return (
          <li key={r._id} className="flex gap-3 rounded border border-body p-3">
            {img && (
              // eslint-disable-next-line @next/next/no-img-element -- external product image
              <img src={img} alt="" loading="lazy" className="h-16 w-16 shrink-0 object-contain" />
            )}
            <div className="min-w-0">
              {href ? (
                <Link href={href} className={`font-mono text-sm font-semibold ${linkClass}`}>
                  {r.name ?? r.code}
                </Link>
              ) : (
                <span className="font-mono text-sm font-semibold">{r.name ?? r.code}</span>
              )}
              {(r.moniker || r.length) && (
                <p className="text-xs text-header">{[r.moniker, r.length].filter(Boolean).join(' · ')}</p>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Spot cards via the shared SpotCard (it keys its region badge off the code). */
export function SpotGrid({ items }: { items: Refs<SpotItem> }) {
  const list = compact(items)
  if (list.length === 0) return null
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((s) => (
        <SpotCard
          key={s._id}
          spot={{ _id: s._id, name: s.name, id: s.code, slug: clean(s.slug), summary: s.summary ?? null }}
        />
      ))}
    </div>
  )
}

/** Video cards via the shared VideoCard. */
export function toVideoCards(items: Refs<VideoItem>) {
  return compact(items)
    .map((v) => {
      const slug = clean(v.slug)
      const internal = slug ? `/videos/${slug}` : null
      const href = internal ?? videoHref(clean(v.watchURL), clean(v.videoID))
      if (!href) return null
      return {
        key: v._id,
        title: v.name ?? 'Untitled video',
        date: formatVideoDate(v.videoFilmDate),
        regionName: v.regionName ?? null,
        regionSlug: clean(v.regionSlug ?? null),
        thumbnailUrl: youtubeThumb(clean(v.videoID)),
        href,
        external: internal === null,
      }
    })
    .filter((v): v is NonNullable<typeof v> => v !== null)
}

export function VideoGrid({ items }: { items: Refs<VideoItem> }) {
  const cards = toVideoCards(items)
  if (cards.length === 0) return null
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map(({ key, ...v }) => (
        <VideoCard key={key} {...v} />
      ))}
    </div>
  )
}

/** Key/value facts; rows with no value are left out. */
export function Facts({ rows }: { rows: Array<[string, ReactNode]> }) {
  const shown = rows.filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== false)
  if (shown.length === 0) return null
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-sm">
      {shown.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="font-mono text-xs font-semibold uppercase tracking-wide text-header">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A wide image from an external URL (v2 stores images as URLs). */
export function HeroImage({ src, alt, caption }: { src: string | null | undefined; alt: string; caption?: string | null }) {
  const url = clean(src ?? null)
  if (!url) return null
  return (
    <figure className="box overflow-hidden p-0">
      {/* eslint-disable-next-line @next/next/no-img-element -- external ImageKit URL, no asset pipeline */}
      <img src={url} alt={alt} className="h-auto w-full" />
      {caption && <figcaption className="px-4 py-2 text-sm text-header">{caption}</figcaption>}
    </figure>
  )
}

/** A plain list of links (children, siblings, posts). */
export function LinkList({ items }: { items: Refs<{ _id: string; name: string | null; href: string | null; code?: string | null }> }) {
  const list = compact(items)
  if (list.length === 0) return null
  return (
    <ul className="divide-y divide-body">
      {list.map((it) => {
        const href = clean(it.href)
        return (
          <li key={it._id} className="py-1.5 text-sm">
            {href ? (
              <Link href={href} className={linkClass}>
                {it.name ?? it.code ?? it._id}
              </Link>
            ) : (
              (it.name ?? it.code ?? it._id)
            )}
          </li>
        )
      })}
    </ul>
  )
}
