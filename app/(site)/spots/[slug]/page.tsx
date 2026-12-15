import type { ReactNode } from 'react'

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/JsonLd'
import { SpotMapLoader } from '@/components/map/SpotMapLoader'
import { LightboxScope } from '@/components/ui/LightboxScope'
import { lightboxTrigger } from '@/components/ui/lightbox'
import { StickyBreadcrumbs } from '@/components/site/StickyBreadcrumbs'
import type { MapPoint } from '@/components/map/mapConstants'
import { PortableBody, sectionNumber } from '@/components/portable-text/PortableBody'
import { GearRail, type GearItem } from '@/components/spot/rail/GearRail'
import { SectionBox } from '@/components/spot/SectionBox'
import { SpotTabs, type TabPanel } from '@/components/spot/SpotTabs'
import { ChartMiniCard } from '@/components/spot/ChartMiniCard'
import { HowToFishBox, LeadSummary, MicroSeasonBox, TagStrip } from '@/components/spot/TagLayouts'
import { SpotToc } from '@/components/spot/SpotToc'
import { ThumbTagList } from '@/components/spot/ThumbTagList'
import { ExtendedForecast } from '@/components/spot/tabs/ExtendedForecast'
import { SstChart } from '@/components/spot/tabs/SstChart'
import { WindyEmbed } from '@/components/spot/tabs/WindyEmbed'
import { FactorList, Facts, PageHeader, Panel, linkClass, toVideoCards } from '@/components/v2/parts'
import { sectionsToc } from '@/components/v2/Sections'
import { VideoCard } from '@/components/video/VideoCard'
import { placeSchema } from '@/lib/jsonld'
import { buildNearbyMarkers } from '@/lib/nearby'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { nearestSpots } from '@/lib/sanity/v2/nearby'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { spotBySlugQuery, spotCoordsQuery, spotMetaQuery, spotSlugsQuery } from '@/lib/sanity/v2/queries/spot'
import { detailTags, listTags } from '@/lib/sanity/v2/tags'
import { clean, cleanNumber, compact, excerpt, leadParagraphs } from '@/lib/sanity/v2/util'
import { headingsOf, type TocEntry } from '@/lib/spot-sections'

const TYPE = 'spot'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(spotSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(spotMetaQuery, TYPE, slug, 'Spot')
}

/** Display label for a spot pageType. */
const PAGE_TYPE_LABEL: Record<string, string> = {
  'fs - Featured Spot': 'Inshore Boat Spot',
  'fx Approach': 'Approach Spot',
  'Parent FS': 'Spot',
  'Boat Ramp': 'Boat Ramp',
  Loop: 'Loop',
  Region: 'Region Spot',
}

function formatCoords(lat: number | null, lng: number | null): string | null {
  return lat === null || lng === null ? null : `${lat.toFixed(6)}, ${lng.toFixed(6)}`
}

/** A plain-text field as paragraphs (the v2 notes fields are prose strings). */
function Prose({ text, label }: { text: string | null | undefined; label?: string }) {
  if (!text?.trim()) return null
  return (
    <div className="mt-4 first:mt-0">
      {label && (
        <p className="mb-1 font-mono text-xs font-semibold uppercase tracking-wide text-header">{label}</p>
      )}
      {text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className="my-2 max-w-[68ch] leading-[1.65]">
            {p}
          </p>
        ))}
    </div>
  )
}

function hasText(...values: Array<string | number | null | undefined>) {
  return values.some((v) => (typeof v === 'string' ? v.trim() !== '' : v != null))
}
function hasPT(value: ReadonlyArray<unknown> | null | undefined) {
  return Array.isArray(value) && value.length > 0
}

export default async function SpotPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [spot, coords] = await Promise.all([
    sanityFetch({ query: spotBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) }),
    sanityFetch({ query: spotCoordsQuery, tags: listTags(TYPE) }),
  ])
  if (!spot) notFound()

  const code = spot.code
  const title = spot.name ?? code
  const lat = cleanNumber(spot.latitude)
  const lng = cleanNumber(spot.longitude)
  const zoom = cleanNumber(spot.zoomLevel) ?? undefined
  const region = compact(spot.regions)[0] ?? null
  const regionHref = clean(region?.href ?? null)
  const pageType = clean(spot.pageType)
  const typeLabel = pageType ? (PAGE_TYPE_LABEL[pageType] ?? pageType) : null

  // Nearby: nearest routable spots by coordinates (v2 `nearbySpots` is text).
  const nearest = nearestSpots(spot, coords, 10)
  const nearbyMap = buildNearbyMarkers({ id: code, latitude: lat, longitude: lng }, nearest)

  // Sub-spots: map points on this spot's chart (they have no page).
  const subSpots = compact(spot.subSpots)
  const points: MapPoint[] = subSpots.flatMap((s) => {
    const sLat = cleanNumber(s.latitude)
    const sLng = cleanNumber(s.longitude)
    return sLat === null || sLng === null ? [] : [{ id: s._id, name: s.name ?? s.code, lat: sLat, lng: sLng }]
  })

  // Videos: curated related videos first, then any other video that references this spot.
  const seen = new Set<string>()
  const videos = toVideoCards(
    [...compact(spot.videos), ...compact(spot.linkedVideos)].filter((v) => !seen.has(v._id) && !!seen.add(v._id)),
  )

  const approachCards = compact(spot.approachCards)
  const ramps = compact(spot.boatRamps).filter((r) => r.ramp)

  // --- Overview sections: one registry drives the TOC and the boxes. Sections
  //     with nothing to show are left out of both.
  type Section = { id: string; title: string; icon: string; subs: TocEntry['subs']; show: boolean; body: ReactNode }
  const pt = (value: typeof spot.captMikeNotes) => <PortableBody value={value} docCode={code} />
  const sections: Section[] = [
    {
      id: 'sec-intro',
      title: 'Overview',
      icon: '📍',
      subs: headingsOf(spot.intro),
      show: hasPT(spot.intro),
      body: pt(spot.intro),
    },
    {
      id: 'sec-field-notes',
      title: "Capt. Mike's Field Notes",
      icon: '📝',
      subs: headingsOf(spot.captMikeNotes),
      show: hasPT(spot.captMikeNotes),
      body: pt(spot.captMikeNotes),
    },
    {
      id: 'sec-structure',
      title: 'Structure',
      icon: '🪨',
      subs: headingsOf(spot.structureApproach),
      show: hasPT(spot.structureApproach) || hasText(spot.structureNotes),
      body: (
        <>
          <PortableBody value={spot.structureApproach} docCode={code} gridFigures />
          <Prose text={spot.structureNotes} />
        </>
      ),
    },
    {
      id: 'sec-approaches',
      title: 'Approaches',
      icon: '🗺️',
      subs: [],
      show: approachCards.length > 0 || hasText(spot.approachNotes),
      body: (
        <>
          <Prose text={spot.approachNotes} />
          {approachCards.length > 0 && (
            // Two or more approaches: a 3-column card grid (image first, so the
            // cards line up). A single approach keeps the full-width stack.
            <ul
              className={
                approachCards.length > 1 ? 'mt-4 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3' : 'mt-4 space-y-6'
              }
            >
              {approachCards.map((a) => {
                const href = clean(a.href)
                const img = clean(a.featuredDiagramUrl)
                const inGrid = approachCards.length > 1
                const name = href ? (
                  <Link href={href} className={linkClass}>
                    {a.name ?? a.code}
                  </Link>
                ) : (
                  (a.name ?? a.code)
                )
                const alt = a.featuredDiagramCaption ?? `${a.name ?? 'Approach'} diagram`
                // In the grid, each diagram opens in the lightbox (the approaches
                // form one gallery); a single full-width approach stays a plain image.
                const image =
                  img &&
                  (inGrid ? (
                    <button
                      type="button"
                      {...lightboxTrigger('approaches', { src: img, alt, caption: a.name ?? a.code })}
                      className="group block w-full cursor-zoom-in rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-light"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- external diagram URL */}
                      <img src={img} alt={alt} loading="lazy" className="h-auto w-full rounded transition-opacity group-hover:opacity-90" />
                    </button>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element -- external diagram URL
                    <img src={img} alt={alt} loading="lazy" className="h-auto w-full rounded" />
                  ))
                return (
                  <li key={a._id} className="min-w-0 space-y-2">
                    {inGrid && image}
                    <p className="font-mono text-xs text-header/60">{a.code}</p>
                    <h3 className={`font-sans font-semibold text-header ${inGrid ? 'text-base leading-snug' : 'text-lg'}`}>
                      {name}
                    </h3>
                    {!inGrid && image}
                    <PortableBody value={a.description} docCode={a.code} />
                  </li>
                )
              })}
            </ul>
          )}
        </>
      ),
    },
    {
      id: 'sec-seasonal-historical',
      title: 'Seasonal & Historical Analysis',
      icon: '📅',
      subs: headingsOf(spot.historicalAnalysis),
      show: hasPT(spot.historicalAnalysis),
      body: pt(spot.historicalAnalysis),
    },
    {
      id: 'sec-gear-technique',
      title: 'Gear & Technique',
      icon: '🎣',
      subs: headingsOf(spot.gearTechnique),
      show: hasPT(spot.gearTechnique) || hasText(spot.gearTechniqueText, spot.lureCatalogField),
      body: (
        <>
          {pt(spot.gearTechnique)}
          <Prose text={spot.gearTechniqueText} />
          <Prose text={spot.lureCatalogField} label="Lures" />
        </>
      ),
    },
    {
      id: 'sec-wind-tide',
      title: 'Wind & Tide',
      icon: '🌬️',
      subs: [],
      show: hasText(spot.onshoreWind, spot.offshoreWind, spot.tideVariance),
      body: (
        <>
          <Prose text={spot.onshoreWind} label="Onshore wind" />
          <Prose text={spot.offshoreWind} label="Offshore wind" />
          {spot.tideVariance != null && <Prose text={String(spot.tideVariance)} label="Tide variance" />}
        </>
      ),
    },
    {
      id: 'sec-environmental',
      title: 'Environmental Factors',
      icon: '🌊',
      subs: headingsOf(spot.environmentalFactors),
      show: hasPT(spot.environmentalFactors) || compact(spot.eFactors).length > 0,
      body: (
        <>
          {pt(spot.environmentalFactors)}
          <FactorList title="Factor codes" items={spot.eFactors} />
        </>
      ),
    },
    {
      id: 'sec-observational',
      title: 'Observational Factors: B.A.S.E.',
      icon: '👁',
      subs: headingsOf(spot.observationalFactors),
      show: hasPT(spot.observationalFactors) || compact(spot.oFactors).length > 0,
      body: (
        <>
          {pt(spot.observationalFactors)}
          <FactorList title="Factor codes" items={spot.oFactors} />
        </>
      ),
    },
    {
      id: 'sec-hazards',
      title: 'Hazards',
      icon: '⚠️',
      subs: [],
      show: hasText(spot.hazards),
      body: <Prose text={spot.hazards} />,
    },
    {
      id: 'sec-qa',
      title: 'Q&A with Capt. Mike',
      icon: '❓',
      subs: headingsOf(spot.QAcaptMike, ['h3']),
      show: hasPT(spot.QAcaptMike),
      body: pt(spot.QAcaptMike),
    },
  ].filter((s) => s.show)

  // Long-page `sections[]` (a few spots): own boxes, positional heading ids.
  const longSections = compact(spot.sections)
  const longToc = sectionsToc(spot.sections)
  const tocEntries: TocEntry[] = [
    ...sections.map((s) => ({ id: s.id, title: s.title, hasContent: true, subs: s.subs })),
    ...longToc,
  ]

  const map = (
    <SpotMapLoader
      lat={lat}
      lng={lng}
      name={title}
      zoom={zoom}
      nearby={nearbyMap.markers}
      fitNearbyBounds={nearbyMap.allWithinCap}
      points={points}
    />
  )

  const factsRail = (
    <Facts
      rows={[
        [
          'Parking',
          clean(spot.parkingMapLink) && (
            <a href={clean(spot.parkingMapLink)!} target="_blank" rel="noopener noreferrer" className={linkClass}>
              Map
            </a>
          ),
        ],
        [
          'GPX',
          clean(spot.gpxFile) && (
            <a href={clean(spot.gpxFile)!} className={linkClass}>
              Download
            </a>
          ),
        ],
      ]}
    />
  )

  // --- Lead: the first 90 words of Capt. Mike's Field Notes (falling back to
  //     the Overview text) beside the map, with a jump to the full sections.
  const lead = leadParagraphs(hasPT(spot.captMikeNotes) ? spot.captMikeNotes : spot.intro, 90)
  const firstSectionId = tocEntries[0]?.id ?? null

  const leadBlock = lead.length > 0 && (
    <LeadSummary
      paragraphs={lead}
      srTitle={hasPT(spot.captMikeNotes) ? "Capt. Mike's Field Notes" : 'Overview'}
      keepReadingHref={firstSectionId ? `#${firstSectionId}` : null}
    />
  )

  // --- Spot info: what used to be the right rail, as one wide multi-column box.
  //     Every column is optional; the top row's column count follows what's there.
  const gear = (spot.lures ?? []).filter((g) => g != null) as GearItem[]
  const label = 'mb-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-header'
  const infoColumns: Array<{ key: string; node: ReactNode }> = []
  // Facts only renders rows with a value; skip the column when there are none,
  // so the details box never shows up empty.
  if (clean(spot.parkingMapLink) || clean(spot.gpxFile)) {
    infoColumns.push({
      key: 'facts',
      node: factsRail,
    })
  }
  if (gear.length > 0) {
    infoColumns.push({
      key: 'gear',
      node: <GearRail items={gear} variant="rail" max={3} />,
    })
  }
  if (ramps.length > 0) {
    infoColumns.push({
      key: 'ramps',
      node: (
        <>
          <h3 className={label}>Boat ramps</h3>
          <hr className="my-3 border-body" />
          <ul className="space-y-1.5 text-sm">
            {ramps.map((r) => {
              const href = clean(r.ramp!.href)
              return (
                <li key={r._key}>
                  {href ? (
                    <Link href={href} className={linkClass}>
                      {r.ramp!.name ?? r.ramp!.code}
                    </Link>
                  ) : (
                    (r.ramp!.name ?? r.ramp!.code)
                  )}
                  {r.distance != null && (
                    <span className="text-header">
                      {' '}
                      · {r.distance} {r.unit ?? ''}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      ),
    })
  }
  const INFO_GRID = ['', 'grid-cols-1', 'sm:grid-cols-2', 'sm:grid-cols-2 lg:grid-cols-3']
  // --- Details box: facts / gear / boat ramps.
  const infoBox = infoColumns.length > 0 && (
    <section id="sec-spot-info" aria-label="Spot details" className="box scroll-mt-28">
      <div className={`grid gap-x-8 gap-y-6 ${INFO_GRID[infoColumns.length]}`}>
        {infoColumns.map((c) => (
          <div key={c.key} className="min-w-0">
            {c.node}
          </div>
        ))}
      </div>
    </section>
  )

  // --- How to Fish box (below Related Videos); shared with the video page.
  const tagBox = (
    <HowToFishBox
      id="sec-how-to-fish"
      title="How to Fish This Spot"
      luresTitle="Lures to Fish at This Spot"
      structureThumbs={spot.structureThumbs}
      approachThumbs={spot.approachThumbs}
      techniqueThumbs={spot.techniqueThumbs}
      parentLureThumbs={spot.parentLureThumbs}
      lureCategories={spot.lureGearCategories}
      modes={spot.modes}
    />
  )

  // --- Related Videos (left half) and Micro-seasons (right half), side by side
  //     on desktop; either takes the full width when the other is empty.
  //     Videos are row cards (thumbnail 50% of the column, details to its right)
  //     in a list that scrolls past ~5 cards.
  const videoBox = videos.length > 0 && (
    <section className="box min-w-0" aria-labelledby="sec-related-videos-title">
      <h2 id="sec-related-videos-title" className="font-mono text-sm font-semibold uppercase tracking-wider text-header">
        Related Videos <span className="font-normal text-header/60">({videos.length})</span>
      </h2>
      <hr className="my-3 border-body" />
      <ul className="flex max-h-[560px] flex-col gap-3 overflow-y-auto overscroll-contain pr-1">
        {videos.map(({ key, ...v }) => (
          <li key={key}>
            <VideoCard {...v} layout="row" />
          </li>
        ))}
      </ul>
    </section>
  )

  const microSeasonBox = compact(spot.microSeasonCards).length > 0 && <MicroSeasonBox items={spot.microSeasonCards} />

  const overviewPanel = (
    <div className="space-y-6">
      {leadBlock ? (
        <div className="grid gap-6 lg:grid-cols-2 lg:items-stretch">
          {leadBlock}
          <div className="box overflow-hidden p-0">{map}</div>
        </div>
      ) : (
        <div className="box overflow-hidden p-0">{map}</div>
      )}

      {infoBox}

      {(videoBox || microSeasonBox) && (
        <div className={videoBox && microSeasonBox ? 'grid gap-6 lg:grid-cols-2 lg:items-start' : undefined}>
          {videoBox}
          {microSeasonBox}
        </div>
      )}

      {tagBox}

      <div className="lg:grid lg:grid-cols-[180px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <SpotToc entries={tocEntries} />

        <LightboxScope>
        {/* `measure-full`: narrative fills the column (see globals.css). */}
        <div className="measure-full min-w-0 space-y-6">
          {sections.map((s) => (
            <SectionBox key={s.id} id={s.id} title={s.title} icon={s.icon} isEmpty={false}>
              {s.body}
            </SectionBox>
          ))}
          {longSections.map((s, i) => (
            <section key={s._key} id={longToc[i].id} className="box scroll-mt-28">
              {s.title && <h2 className="font-sans text-2xl font-semibold text-header">{s.title}</h2>}
              <PortableBody value={s.body} docCode={code} section={{ n: sectionNumber(clean(s.anchor), i) }} />
            </section>
          ))}
          {subSpots.length > 0 && (
            // Sub-spots: a one-row card slider. They have no images (or pages)
            // of their own, so each card's thumbnail is the NOAA chart centered
            // on the sub-spot's coordinates.
            <Panel id="sec-sub-spots" title={`Sub-spots (${subSpots.length})`}>
              <ul className="-mx-1 flex snap-x gap-4 overflow-x-auto overscroll-x-contain px-1 pb-2">
                {subSpots.map((s) => {
                  const structures = compact(s.structures)
                    .map((r) => r.name ?? r.code)
                    .join(' · ')
                  return (
                    <li key={s._id} className="w-64 shrink-0 snap-start">
                      <ChartMiniCard
                        name={s.name ?? s.code}
                        code={s.code}
                        lat={cleanNumber(s.latitude)}
                        lng={cleanNumber(s.longitude)}
                        detail={[s.depthRange, structures].filter(Boolean).join(' · ') || null}
                        mapLink={clean(s.mapLink)}
                      />
                    </li>
                  )
                })}
              </ul>
            </Panel>
          )}
        </div>
        </LightboxScope>
      </div>
    </div>
  )

  const chartImg = clean(spot.spotChartUrl)
  const chartPanel = (
    <div className="space-y-6">
      <div className="box overflow-hidden p-0">{map}</div>
      {chartImg && (
        <figure className="box overflow-hidden p-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- external chart image */}
          <img src={chartImg} alt={`NOAA chart: ${title}`} loading="lazy" className="h-auto w-full" />
          <figcaption className="px-4 py-2 text-xs text-header">Chart for reference only, not for navigation.</figcaption>
        </figure>
      )}
    </div>
  )

  const videosPanel = (
    <Panel title="Related Videos">
      {videos.length === 0 ? (
        <p className="text-sm text-[#535c71]">No videos for this spot yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map(({ key, ...v }) => (
            <VideoCard key={key} {...v} />
          ))}
        </div>
      )}
    </Panel>
  )

  // Nearby Spots tab: chart-thumbnail cards (same style as the sub-spots), each
  // linking to the spot, with its distance. No intro text.
  const nearbyPanel = (
    <Panel title="Nearby Spots">
      {nearest.length === 0 ? (
        <p className="text-sm text-[#535c71]">No items found.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {nearest.map((s) => (
            <li key={s._id} className="min-w-0">
              <ChartMiniCard
                name={s.name ?? s.id ?? 'Spot'}
                code={s.id}
                lat={s.latitude}
                lng={s.longitude}
                detail={`${s.distanceNmi.toFixed(1)} nm away`}
                href={`/spots/${s.slug}`}
              />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )

  // Gear tab: parent lures and lure categories as 4-across image cards, plus any
  // catalog lures linked to the spot. Empty blocks are left out.
  const gearBlocks: Array<{ key: string; node: ReactNode }> = []
  if (compact(spot.parentLureThumbs).length > 0) {
    gearBlocks.push({
      key: 'parent-lures',
      node: <ThumbTagList title="Lures to Fish at This Spot" items={spot.parentLureThumbs} layout="cards" fit="contain" />,
    })
  }
  if (compact(spot.lureCategoryThumbs).length > 0) {
    gearBlocks.push({
      key: 'lure-categories',
      node: <ThumbTagList title="Lure category" items={spot.lureCategoryThumbs} layout="cards" fit="contain" />,
    })
  }
  if (gear.length > 0) {
    gearBlocks.push({
      key: 'catalog',
      node: <GearRail items={gear} variant="grid" />,
    })
  }
  const gearPanel = (
    <Panel title="Gear">
      {gearBlocks.length === 0 ? (
        <p className="text-sm text-[#535c71]">No items found.</p>
      ) : (
        gearBlocks.map((b, i) => (
          <div key={b.key}>
            {i > 0 && <hr className="my-6 border-body" />}
            {b.node}
          </div>
        ))
      )}
    </Panel>
  )

  const tabPanels: TabPanel[] = [
    { id: 'overview', label: 'Overview', content: overviewPanel },
    { id: 'chart', label: 'Chart', content: chartPanel },
    { id: 'videos', label: 'Videos', content: videosPanel },
    {
      id: 'weather',
      label: 'Weather',
      content: (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <SstChart lat={lat} lng={lng} zoom={zoom} name={title} />
            <WindyEmbed lat={lat} lng={lng} zoom={zoom} name={title} />
          </div>
          <ExtendedForecast lat={lat} lng={lng} />
        </div>
      ),
    },
    {
      id: 'gear',
      label: 'Gear',
      content: gearPanel,
    },
    { id: 'nearby', label: 'Nearby Spots', content: nearbyPanel },
  ]

  // --- Tag strip under the title (shared with the video page).
  const headerBox = (
    <TagStrip
      tags={{
        regions: spot.regions,
        macroRegions: spot.macroRegions,
        zones: spot.zones,
        targetSpecies: spot.targetSpecies,
        baitfish: spot.baitfish,
        methods: spot.methods,
        seasons: spot.seasons,
      }}
      code={code}
      codeLabel="Spot code"
    />
  )

  const crumbs = [
    { name: 'Home', href: '/' },
    { name: 'Spots', href: '/spots' },
    ...(region ? [{ name: region.name ?? region.code, href: regionHref ?? undefined }] : []),
    { name: title },
  ]

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      {/* Breadcrumbs slide down into the sticky site header once this scrolls away. */}
      <StickyBreadcrumbs crumbs={crumbs} watchId="spot-page-header" />
      <div id="spot-page-header">
        <PageHeader
          crumbs={crumbs}
          title={title}
          eyebrow={[typeLabel, formatCoords(lat, lng), region?.name].filter(Boolean).join(' · ')}
        />
      </div>
      <div className="mt-4 empty:hidden">{headerBox}</div>
      <div className="mt-6">
        <SpotTabs panels={tabPanels} />
      </div>
      <JsonLd
        data={placeSchema({
          name: title,
          description: excerpt(spot.descriptionText ?? spot.structureNotes, 300),
          latitude: lat,
          longitude: lng,
          url: `/spots/${clean(spot.slug) ?? slug}`,
        })}
      />
    </main>
  )
}
