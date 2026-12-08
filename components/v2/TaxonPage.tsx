import type { ReactNode } from 'react'

import Link from 'next/link'

import { SpotsOverviewMapLoader } from '@/components/map/SpotsOverviewMapLoader'
import type { OverviewMarker } from '@/components/map/mapConstants'
import { PortableBody, type PortableBodyValue } from '@/components/portable-text/PortableBody'
import { clean, cleanNumber, compact } from '@/lib/sanity/v2/util'

import { LinkList, PageHeader, Panel, RefChips, VideoGrid, linkClass } from './parts'
import type { Crumb, Maybe, RefItem, Refs, SpotItem, VideoItem } from './types'

export interface TaxonDoc {
  _id: string
  code: string
  name: string | null
  scientificName?: string | null
  description?: PortableBodyValue
  spots: Refs<SpotItem & { pageType?: string | null }>
  posts: Refs<{ _id: string; _type: string; name: string | null; pageType?: string | null; href: string | null }>
  videos: Refs<VideoItem>
  microSeasonRefs: Refs<RefItem>
}

const POST_LABEL: Record<string, string> = {
  speciesPost: 'Species guides',
  blogPost: 'Blog',
  ecPost: 'Etiquette',
  gearPost: 'Gear guides',
  systemArticle: 'The System',
  report: 'Reports',
}

function groupBy<T>(items: T[], key: (t: T) => string): Array<[string, T[]]> {
  const m = new Map<string, T[]>()
  for (const it of items) {
    const k = key(it)
    m.set(k, [...(m.get(k) ?? []), it])
  }
  return [...m.entries()]
}

/**
 * Taxonomy page (species, baitfish, zone, season, region): the term itself,
 * then everything that references it: spots on a map and by region, posts by
 * type, videos, micro-seasons.
 */
export function TaxonPage({
  doc,
  crumbs,
  facts,
  children,
}: {
  doc: TaxonDoc
  crumbs: Crumb[]
  facts?: ReactNode
  children?: ReactNode
}) {
  const title = doc.name ?? doc.code
  const spots = compact(doc.spots)
  const posts = compact(doc.posts)
  const markers: OverviewMarker[] = spots.flatMap((s) => {
    const lat = cleanNumber(s.latitude)
    const lng = cleanNumber(s.longitude)
    if (lat === null || lng === null) return []
    return [
      {
        id: s._id,
        name: s.name ?? s.code ?? s._id,
        slug: clean(s.slug),
        lat,
        lng,
        kind: clean(s.pageType ?? null) === 'Boat Ramp' ? ('ramp' as const) : ('spot' as const),
      },
    ]
  })

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
      <PageHeader
        crumbs={crumbs}
        title={title}
        code={doc.code}
        subtitle={doc.scientificName ? <em>{doc.scientificName}</em> : undefined}
      />
      {facts && <div className="box">{facts}</div>}
      {Array.isArray(doc.description) && doc.description.length > 0 && (
        <div className="box">
          <PortableBody value={doc.description} docCode={doc.code} />
        </div>
      )}
      {children}
      {markers.length > 0 && <SpotsOverviewMapLoader markers={markers} />}
      {spots.length > 0 && (
        <Panel title={`Spots (${spots.length})`}>
          <div className="columns-1 gap-8 sm:columns-2 lg:columns-3">
            {groupBy(spots, (s) => s.regionName ?? 'Other').map(([region, list]) => (
              <div key={region} className="mb-4 break-inside-avoid">
                <p className="mb-1 font-mono text-xs font-semibold uppercase tracking-wide text-header">{region}</p>
                <ul className="space-y-0.5 text-sm">
                  {list.map((s) => {
                    const href = clean(s.href)
                    return (
                      <li key={s._id}>
                        {href ? (
                          <Link href={href} className={linkClass}>
                            {s.name ?? s.code}
                          </Link>
                        ) : (
                          (s.name ?? s.code)
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </Panel>
      )}
      {posts.length > 0 && (
        <Panel title="Articles">
          <div className="grid gap-6 sm:grid-cols-2">
            {groupBy(posts, (p) => p._type).map(([type, list]) => (
              <div key={type}>
                <p className="mb-1 font-mono text-xs font-semibold uppercase tracking-wide text-header">
                  {POST_LABEL[type] ?? type}
                </p>
                <LinkList items={list} />
              </div>
            ))}
          </div>
        </Panel>
      )}
      {compact(doc.microSeasonRefs).length > 0 && (
        <Panel title="Micro-seasons">
          <RefChips items={doc.microSeasonRefs} />
        </Panel>
      )}
      {compact(doc.videos).length > 0 && (
        <Panel title="Videos">
          <VideoGrid items={doc.videos} />
        </Panel>
      )}
    </main>
  )
}

export type { Maybe }
