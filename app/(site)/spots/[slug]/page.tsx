import type { ReactNode } from 'react'

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/JsonLd'
import { SpotMapLoader } from '@/components/map/SpotMapLoader'
import type { MapPoint } from '@/components/map/mapConstants'
import { PortableBody, sectionNumber } from '@/components/portable-text/PortableBody'
import { SpotCard } from '@/components/SpotCard'
import { GearRail, type GearItem } from '@/components/spot/rail/GearRail'
import { SectionBox } from '@/components/spot/SectionBox'
import { SpotTabs, type TabPanel } from '@/components/spot/SpotTabs'
import { SpotToc } from '@/components/spot/SpotToc'
import { ExtendedForecast } from '@/components/spot/tabs/ExtendedForecast'
import { SstChart } from '@/components/spot/tabs/SstChart'
import { WindyEmbed } from '@/components/spot/tabs/WindyEmbed'
import { ChipGroups, FactorList, Facts, PageHeader, Panel, linkClass, toVideoCards } from '@/components/v2/parts'
import { sectionsToc } from '@/components/v2/Sections'
import { VideoCard } from '@/components/video/VideoCard'
import { placeSchema } from '@/lib/jsonld'
import { buildNearbyMarkers } from '@/lib/nearby'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { nearestSpots } from '@/lib/sanity/v2/nearby'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { spotBySlugQuery, spotCoordsQuery, spotMetaQuery, spotSlugsQuery } from '@/lib/sanity/v2/queries/spot'
import { detailTags, listTags } from '@/lib/sanity/v2/tags'
import { clean, cleanNumber, compact, excerpt } from '@/lib/sanity/v2/util'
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
          {pt(spot.structureApproach)}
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
            <ul className="mt-4 space-y-6">
              {approachCards.map((a) => {
                const href = clean(a.href)
                const img = clean(a.featuredDiagramUrl)
                return (
                  <li key={a._id} className="space-y-2">
                    <p className="font-mono text-xs text-header/60">{a.code}</p>
                    <h3 className="font-sans text-lg font-semibold text-header">
                      {href ? (
                        <Link href={href} className={linkClass}>
                          {a.name ?? a.code}
                        </Link>
                      ) : (
                        (a.name ?? a.code)
                      )}
                    </h3>
                    {img && (
                      // eslint-disable-next-line @next/next/no-img-element -- external diagram URL
                      <img
                        src={img}
                        alt={a.featuredDiagramCaption ?? `${a.name ?? 'Approach'} diagram`}
                        loading="lazy"
                        className="h-auto w-full rounded"
                      />
                    )}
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
        ['Code', <code key="c" className="font-mono">{code}</code>],
        ['Depth', spot.depthRange],
        ['Tide station', spot.tideStationId],
        ['Current station', spot.currentStationId],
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

  const overviewPanel = (
    <div className="space-y-6">
      <div className="box overflow-hidden p-0">{map}</div>

      {videos.length > 0 && (
        <div className="box">
          <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-header">Related Videos</h2>
          <hr className="my-3 border-body" />
          <ul className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
            {videos.map(({ key, ...v }) => (
              <li key={key} className="w-64 shrink-0 snap-start sm:w-72">
                <VideoCard {...v} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[180px_minmax(0,1fr)_260px] lg:items-start lg:gap-6">
        <SpotToc entries={tocEntries} />

        <div className="min-w-0 space-y-6">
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
            <Panel id="sec-sub-spots" title={`Sub-spots (${subSpots.length})`}>
              <ul className="divide-y divide-body text-sm">
                {subSpots.map((s) => (
                  <li key={s._id} className="py-2">
                    <span className="font-semibold">{s.name ?? s.code}</span>{' '}
                    <code className="font-mono text-xs text-header/60">{s.code}</code>
                    {s.depthRange && <span className="text-header"> · {s.depthRange}</span>}
                    {clean(s.mapLink) && (
                      <>
                        {' · '}
                        <a href={clean(s.mapLink)!} target="_blank" rel="noopener noreferrer" className={linkClass}>
                          Map
                        </a>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <aside className="mt-6 space-y-6 lg:mt-0">
          <div className="box">{factsRail}</div>
          <div className="box">
            <GearRail items={spot.lures as Array<GearItem | null> | null} variant="rail" max={3} />
          </div>
          <div className="box">
            <ChipGroups
              groups={[
                { label: 'Target species', items: spot.targetSpecies },
                { label: 'Baitfish', items: spot.baitfish },
                { label: 'Structure', items: spot.structures },
                { label: 'Approaches', items: spot.approaches },
                { label: 'Technique / retrieve', items: spot.techniques },
                { label: 'Lure category', items: spot.lureGearCategories },
                { label: 'Parent lure', items: spot.parentLures },
                { label: 'Method', items: spot.methods },
                { label: 'Mode', items: spot.modes },
                { label: 'Season', items: spot.seasons },
                { label: 'Micro-season', items: spot.microSeasons },
                { label: 'Zone', items: spot.zones },
                { label: 'Platform', items: spot.platforms },
                { label: 'Region', items: spot.regions },
                { label: 'Macro region', items: spot.macroRegions },
              ]}
            />
          </div>
          {ramps.length > 0 && (
            <div className="box">
              <p className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-header">Boat ramps</p>
              <ul className="space-y-1 text-sm">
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
            </div>
          )}
        </aside>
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

  const nearbyPanel = (
    <Panel title="Nearby Spots">
      <Prose text={spot.nearbySpotsText} />
      {nearest.length === 0 ? (
        <p className="text-sm text-[#535c71]">No items found.</p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {nearest.map((s) => (
            <SpotCard
              key={s._id}
              spot={{ _id: s._id, name: s.name, id: s.id, slug: s.slug, summary: `${s.distanceNmi.toFixed(1)} nm away` }}
            />
          ))}
        </div>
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
      content: (
        <div className="box">
          <GearRail items={spot.lures as Array<GearItem | null> | null} variant="grid" />
        </div>
      ),
    },
    { id: 'nearby', label: 'Nearby Spots', content: nearbyPanel },
  ]

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      <PageHeader
        crumbs={[
          { name: 'Home', href: '/' },
          { name: 'Spots', href: '/spots' },
          ...(region ? [{ name: region.name ?? region.code, href: regionHref ?? undefined }] : []),
          { name: title },
        ]}
        title={title}
        code={code}
        eyebrow={[typeLabel, formatCoords(lat, lng), region?.name].filter(Boolean).join(' · ')}
      />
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
