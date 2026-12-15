import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/JsonLd'
import { SpotsOverviewMapLoader } from '@/components/map/SpotsOverviewMapLoader'
import type { OverviewMarker } from '@/components/map/mapConstants'
import { PortableBody } from '@/components/portable-text/PortableBody'
import { StickyBreadcrumbs } from '@/components/site/StickyBreadcrumbs'
import { SectionBox } from '@/components/spot/SectionBox'
import { SpotToc } from '@/components/spot/SpotToc'
import { HowToFishBox, LuresBox, MicroSeasonBox, TagStrip } from '@/components/spot/TagLayouts'
import { LightboxScope } from '@/components/ui/LightboxScope'
import { FactorList, PageHeader } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { videoBySlugQuery, videoMetaQuery, videoSlugsQuery } from '@/lib/sanity/v2/queries/video'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, cleanNumber, compact, excerpt } from '@/lib/sanity/v2/util'
import { headingsOf, type TocEntry } from '@/lib/spot-sections'
import { formatVideoCategory, formatVideoDate, videoHref, youtubeThumb } from '@/lib/video'

const TYPE = 'video'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(videoSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(videoMetaQuery, TYPE, slug, 'Video')
}

/**
 * Video detail page, laid out like the spot page and built from the same tag
 * layouts (components/spot/TagLayouts):
 *
 *   breadcrumbs (slide into the sticky header on scroll) · title
 *   details row: episode · hosts · boat · featured lure (text labels)
 *   tag strip: region · zone · species · baitfish · method · season · code
 *   player
 *   Lures Used in This Video (image cards)
 *   Micro-seasons (3-across cards, image on top)
 *   Spots in This Video (chart cards)
 *   How to Fish It: structure / approach / technique columns, categories, mode
 *   [On this page | About This Video]: the full description, its images at 75%
 *
 * Every block is optional and drops out when empty.
 */
export default async function VideoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const video = await sanityFetch({ query: videoBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!video) notFound()

  const title = video.name ?? video.youtubeTitle ?? 'Untitled video'
  const code = video.code
  const videoId = clean(video.videoID)
  const watch = videoHref(clean(video.watchURL), videoId)
  const region = compact(video.regions)[0]
  const hasDescription = Array.isArray(video.description) && video.description.length > 0
  const hasFactors = compact(video.eFactors).length > 0 || compact(video.oFactors).length > 0

  const crumbs = [
    { name: 'Home', href: '/' },
    { name: 'Videos', href: '/videos' },
    ...(region ? [{ name: region.name ?? region.code, href: clean(region.href) ?? undefined }] : []),
    { name: title },
  ]

  // --- Player. referrerPolicy is required: YouTube's embed errors when no
  //     Referer arrives.
  const player = videoId && (
    <div className="box overflow-hidden p-0">
      <div className="relative aspect-video">
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  )

  // --- Details row above the tag strip: text labels (not icons), values
  //     inline. Empty values drop out; none → no row.
  const facts: Array<[string, string | null | undefined]> = [
    ['Episode', video.sctvEpisode],
    ['Hosts', video.hosts],
    ['Boat', video.boat],
    ['Featured lure', video.lureCatalogPrimary],
  ]
  const shownFacts = facts.filter(([, v]) => !!clean(v ?? null))
  const factsRow = shownFacts.length > 0 && (
    <dl aria-label="Video details" className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
      {shownFacts.map(([k, v]) => (
        <div key={k} className="flex min-w-0 items-baseline gap-2">
          <dt className="font-mono text-[0.7rem] font-semibold uppercase tracking-wider text-header">{k}</dt>
          <dd className="text-sm text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  )

  // --- Spots in This Video: the video's own related spots plus spots that list
  //     it, de-duplicated, as markers on one chart (click a marker → its page).
  const seen = new Set<string>()
  const spots = [...compact(video.fsSpots), ...compact(video.fxSpots), ...compact(video.linkedSpots)].filter(
    (s) => !!clean(s.href) && !seen.has(s._id) && !!seen.add(s._id),
  )
  const markers: OverviewMarker[] = spots.flatMap((s) => {
    const lat = cleanNumber(s.latitude)
    const lng = cleanNumber(s.longitude)
    if (lat === null || lng === null) return []
    const kind = clean(s.pageType ?? null) === 'Boat Ramp' ? ('ramp' as const) : ('spot' as const)
    return [{ id: s._id, name: s.name ?? s.code ?? 'Spot', slug: clean(s.slug), lat, lng, kind }]
  })
  const spotsBox = markers.length > 0 && (
    <section className="box min-w-0" aria-labelledby="sec-video-spots-title">
      <h2 id="sec-video-spots-title" className="font-mono text-sm font-semibold uppercase tracking-wider text-header">
        Spots in This Video <span className="font-normal text-header/60">({markers.length})</span>
      </h2>
      <hr className="my-3 border-body" />
      <SpotsOverviewMapLoader markers={markers} />
    </section>
  )
  // --- About: the full description beside an "On this page" list (the
  //     section plus its h2/h3 headings), like the spot sections.
  const aboutToc: TocEntry[] = hasDescription
    ? [{ id: 'sec-about', title: 'About This Video', hasContent: true, subs: headingsOf(video.description, ['h2', 'h3']) }]
    : []
  if (hasDescription && hasFactors) aboutToc.push({ id: 'sec-factors', title: 'Factors', hasContent: true, subs: [] })


  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      {/* Breadcrumbs slide down into the sticky site header once this scrolls away. */}
      <StickyBreadcrumbs crumbs={crumbs} watchId="video-page-header" />
      <div id="video-page-header">
        <PageHeader
          crumbs={crumbs}
          title={title}
          eyebrow={[formatVideoDate(video.videoFilmDate), formatVideoCategory(video.videoCategory)]
            .filter(Boolean)
            .join(' · ')}
        />
      </div>
      {factsRow && <div className="mt-4">{factsRow}</div>}
      <div className="mt-4 empty:hidden">
        <TagStrip
          tags={{
            regions: video.regions,
            macroRegions: video.macroRegions,
            zones: video.zones,
            targetSpecies: video.targetSpecies,
            baitfish: video.baitfish,
            methods: video.methods,
            seasons: video.seasons,
          }}
          code={code}
          codeLabel="Video code"
        />
      </div>

      <div className="mt-6 space-y-6">
        {player}

        <LuresBox id="sec-lures" title="Lures Used in This Video" items={video.parentLureThumbs} />

        <MicroSeasonBox items={video.microSeasonCards} layout="cards" />

        {spotsBox}

        <HowToFishBox
          id="sec-how-to-fish"
          title="How to Fish It"
          luresTitle="Lures Used in This Video"
          showLures={false}
          structureThumbs={video.structureThumbs}
          approachThumbs={video.approachThumbs}
          techniqueThumbs={video.techniqueThumbs}
          lureCategories={video.lureGearCategories}
          modes={video.modes}
        />

        {(hasDescription || hasFactors) && (
          <div className={aboutToc.length > 0 ? 'lg:grid lg:grid-cols-[180px_minmax(0,1fr)] lg:items-start lg:gap-6' : undefined}>
            {aboutToc.length > 0 && <SpotToc entries={aboutToc} />}
            <div className="min-w-0 space-y-6">
              {hasDescription && (
                <LightboxScope>
                  {/* Text runs the full column; images at 75% (globals.css). */}
                  <div className="measure-full images-75">
                    <SectionBox id="sec-about" title="About This Video" icon="🎬" isEmpty={false}>
                      <PortableBody value={video.description} docCode={code} gridFigures />
                    </SectionBox>
                  </div>
                </LightboxScope>
              )}
              {hasFactors && (
                <section id="sec-factors" aria-label="Factors" className="box grid scroll-mt-28 gap-6 sm:grid-cols-2">
                  <FactorList title="Environmental factors" items={video.eFactors} />
                  <FactorList title="Observational factors" items={video.oFactors} />
                </section>
              )}
            </div>
          </div>
        )}
      </div>

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'VideoObject',
          name: title,
          description: excerpt(video.descriptionText, 300) ?? title,
          ...(youtubeThumb(videoId) ? { thumbnailUrl: youtubeThumb(videoId) } : {}),
          ...(video.videoFilmDate ? { uploadDate: video.videoFilmDate } : {}),
          ...(videoId ? { embedUrl: `https://www.youtube.com/embed/${videoId}` } : {}),
          ...(watch ? { contentUrl: watch } : {}),
        }}
      />
    </main>
  )
}
