import type { ReactNode } from 'react'

import { SpotsOverviewMapLoader } from '@/components/map/SpotsOverviewMapLoader'
import type { OverviewMarker } from '@/components/map/mapConstants'
import { PortableBody, type PortableBodyValue } from '@/components/portable-text/PortableBody'
import { StickyBreadcrumbs } from '@/components/site/StickyBreadcrumbs'
import { ChartMiniCard } from '@/components/spot/ChartMiniCard'
import { TagStrip, type StripTags } from '@/components/spot/TagLayouts'
import { FilterableCards, type FacetDef, type FilterItem } from '@/components/ui/FilterableCards'
import { ImageCard } from '@/components/ui/ImageCard'
import { PageHeader, toVideoCards } from '@/components/v2/parts'
import type { Crumb } from '@/components/v2/types'
import { VideoCard } from '@/components/video/VideoCard'
import { formatWindow, microSeasonWindow, windowRank } from '@/lib/microSeasonCodeWindows'
import { clean, cleanNumber, compact } from '@/lib/sanity/v2/util'
import { formatVideoCategory } from '@/lib/video'
import type { RegionBySlugQueryResult } from '@/sanity/v2/sanity.types'

/** The lists every hub query projects with `HUB_LISTS` (same shape on every hub). */
type Lists = Pick<NonNullable<RegionBySlugQueryResult>, 'spots' | 'posts' | 'microSeasons' | 'videos'>

export interface HubDoc extends Lists {
  code: string
  description?: PortableBodyValue | null
}

/** A card in the chart's extra tab (Nearby Regions, Regions…). */
export interface HubTabCard {
  _id: string
  name: string
  href: string
  image: string | null
  meta: string
}

const POST_LABEL: Record<string, string> = {
  speciesPost: 'Species guide',
  gearPost: 'Gear guide',
  blogPost: 'Blog',
  ecPost: 'Etiquette',
  systemArticle: 'The System',
  report: 'Report',
}

/** Spot sub-sections, by `pageType`; anything else lands in "Other Spots". */
const SPOT_SECTIONS = [
  { key: 'Parent FS', title: 'Parent Spots' },
  { key: 'fs - Featured Spot', title: 'Featured Spots' },
  { key: 'fx Approach', title: 'Approaches' },
  { key: 'Boat Ramp', title: 'Boat Ramps' },
  { key: 'other', title: 'Other Spots' },
]
const SECTION_KEYS = new Set(SPOT_SECTIONS.map((s) => s.key))

const SPECIES: FacetDef = { key: 'species', label: 'Target species' }
const REGION: FacetDef = { key: 'region', label: 'Region' }

/** Cleaned, de-duplicated names (facet values), dropping nulls. */
const names = (xs: ReadonlyArray<string | null> | null | undefined): string[] => [
  ...new Set(
    compact(xs)
      .map((x) => clean(x))
      .filter((x): x is string => !!x),
  ),
]

function Section({ id, title, count, children }: { id: string; title: string; count: number; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="box scroll-mt-28">
      <h2 id={`${id}-title`} className="mb-4 font-mono text-sm font-semibold uppercase tracking-wider text-header">
        {title} <span className="font-normal text-header/60">({count})</span>
      </h2>
      {children}
    </section>
  )
}

/**
 * A hub page (a region, a species): title and tag strip, a chart of every
 * spot (with a facet filter overlaid and an optional extra tab of cards), then
 * filterable card grids for its videos, spots (in sub-sections by type),
 * micro-seasons (most relevant today first) and guides.
 *
 * `facetFocus` is what the page is about: its facet would be the same on every
 * item, so it's swapped out. A region page filters by target species; a
 * species page filters by region instead.
 */
export function HubPage({
  doc,
  title,
  crumbs,
  subtitle,
  stripTags,
  facetFocus,
  tab,
}: {
  doc: HubDoc
  title: string
  crumbs: Crumb[]
  subtitle?: ReactNode
  stripTags?: StripTags
  facetFocus: 'region' | 'species'
  tab?: { label: string; cards: HubTabCard[] }
}) {
  const other = facetFocus === 'region' ? SPECIES : REGION
  const spotFacets: FacetDef[] = [
    other,
    { key: 'method', label: 'Method' },
    { key: 'season', label: 'Season' },
    { key: 'zone', label: 'Zone' },
  ]
  const mapFacets: FacetDef[] = [other, { key: 'season', label: 'Season' }, { key: 'method', label: 'Method' }]
  const postFacets: FacetDef[] = [{ key: 'type', label: 'Type' }, { key: 'series', label: 'Series' }, other]
  const msFacets: FacetDef[] = [
    { key: 'season', label: 'Season' },
    other,
    { key: 'baitfish', label: 'Baitfish' },
    { key: 'zone', label: 'Zone' },
  ]
  const videoFacets: FacetDef[] = [
    { key: 'category', label: 'Category' },
    other,
    { key: 'method', label: 'Method' },
    { key: 'season', label: 'Season' },
  ]

  const spots = compact(doc.spots)
  const posts = compact(doc.posts)
  const microSeasons = compact(doc.microSeasons)
  const videoSrc = new Map(compact(doc.videos).map((v) => [v._id, v]))

  const markers: OverviewMarker[] = spots.flatMap((s) => {
    const lat = cleanNumber(s.latitude)
    const lng = cleanNumber(s.longitude)
    if (lat === null || lng === null) return []
    return [
      {
        id: s._id,
        name: s.name ?? s.code,
        slug: clean(s.slug),
        lat,
        lng,
        kind: clean(s.pageType ?? null) === 'Boat Ramp' ? ('ramp' as const) : ('spot' as const),
        facets: {
          species: names(s.species),
          region: names(s.regionNames),
          season: names(s.seasons),
          method: names(s.methods),
        },
      },
    ]
  })

  const spotItems: FilterItem[] = spots.map((s) => {
    const type = clean(s.pageType ?? null)
    return {
      id: s._id,
      section: type && SECTION_KEYS.has(type) ? type : 'other',
      facets: {
        species: names(s.species),
        region: names(s.regionNames),
        method: names(s.methods),
        season: names(s.seasons),
        zone: names(s.zoneNames),
      },
      card: (
        <ChartMiniCard
          name={s.name ?? s.code}
          lat={cleanNumber(s.latitude)}
          lng={cleanNumber(s.longitude)}
          detail={type}
          href={clean(s.href)}
        />
      ),
    }
  })

  const postItems: FilterItem[] = posts.map((p) => {
    const type = POST_LABEL[p._type] ?? p._type
    const series = clean(p.series ?? null)
    return {
      id: p._id,
      facets: {
        type: [type],
        series: series ? [series] : [],
        species: names(p.species),
        region: names(p.regionNames),
      },
      card: (
        <ImageCard
          name={p.name ?? 'Untitled'}
          image={clean(p.image ?? null)}
          meta={[type, clean(p.pageType ?? null)].filter(Boolean).join(' · ')}
          href={clean(p.href)}
          imageClassName="h-28"
        />
      ),
    }
  })

  // Most relevant first: in season today (ending soonest on top), then the
  // next to open. Runs with no known window go last, by name.
  const today = new Date()
  const msItems: FilterItem[] = microSeasons
    .map((m) => ({ m, w: microSeasonWindow(m.code) }))
    .sort((a, b) => (a.w ? windowRank(a.w, today) : 9999) - (b.w ? windowRank(b.w, today) : 9999))
    .map(({ m, w }) => ({
      id: m._id,
      facets: {
        season: names(m.seasons),
        species: names(m.species),
        region: names(m.regionNames),
        baitfish: names(m.baitfish),
        zone: names(m.zoneNames),
      },
      card: (
        <ImageCard
          name={m.name ?? m.code}
          image={clean(m.image)}
          meta={w ? formatWindow(w) : null}
          href={clean(m.href)}
          imageClassName="h-28"
        />
      ),
    }))

  const videoItems: FilterItem[] = toVideoCards(doc.videos).map(({ key, ...v }) => {
    const src = videoSrc.get(key)
    const category = formatVideoCategory(clean(src?.videoCategory ?? null))
    return {
      id: key,
      facets: {
        category: category ? [category] : [],
        species: names(src?.species),
        region: names(src?.regionNames),
        method: names(src?.methods),
        season: names(src?.seasons),
      },
      card: <VideoCard {...v} />,
    }
  })

  const tabContent = tab && tab.cards.length > 0 && (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {tab.cards.map((c) => (
        <li key={c._id} className="min-w-0">
          <ImageCard name={c.name} image={c.image} meta={c.meta} href={c.href} />
        </li>
      ))}
    </ul>
  )

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
      <StickyBreadcrumbs crumbs={crumbs} watchId="hub-page-header" />
      <div id="hub-page-header">
        <PageHeader crumbs={crumbs} title={title} subtitle={subtitle} />
        {stripTags && (
          <div className="mt-4 empty:hidden">
            <TagStrip tags={stripTags} />
          </div>
        )}
      </div>

      {Array.isArray(doc.description) && doc.description.length > 0 && (
        <div className="box">
          <PortableBody value={doc.description} docCode={doc.code} />
        </div>
      )}

      {markers.length > 0 && (
        <SpotsOverviewMapLoader
          markers={markers}
          facets={mapFacets}
          extraTab={tab && tabContent ? { label: tab.label, count: tab.cards.length, content: tabContent } : undefined}
        />
      )}

      {videoItems.length > 0 && (
        <Section id="videos" title="Videos" count={videoItems.length}>
          <FilterableCards
            items={videoItems}
            facets={videoFacets}
            columns={3}
            noun={['video', 'videos']}
            title="Videos"
          />
        </Section>
      )}

      {spotItems.length > 0 && (
        <Section id="spots" title="Spots" count={spotItems.length}>
          <FilterableCards
            items={spotItems}
            facets={spotFacets}
            noun={['spot', 'spots']}
            sections={SPOT_SECTIONS}
            pageSize={5}
            title="Spots"
          />
        </Section>
      )}

      {msItems.length > 0 && (
        <Section id="micro-seasons" title="Micro-seasons" count={msItems.length}>
          <FilterableCards
            items={msItems}
            facets={msFacets}
            noun={['micro-season', 'micro-seasons']}
            title="Micro-seasons"
          />
        </Section>
      )}

      {postItems.length > 0 && (
        <Section id="guides" title="Gear & Species Guides" count={postItems.length}>
          <FilterableCards
            items={postItems}
            facets={postFacets}
            noun={['guide', 'guides']}
            title="Gear & Species Guides"
          />
        </Section>
      )}
    </main>
  )
}
