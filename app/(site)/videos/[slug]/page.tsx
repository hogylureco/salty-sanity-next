import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/JsonLd'
import { ContentPage } from '@/components/v2/ContentPage'
import { Facts } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { videoBySlugQuery, videoMetaQuery, videoSlugsQuery } from '@/lib/sanity/v2/queries/video'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, compact, excerpt } from '@/lib/sanity/v2/util'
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

export default async function VideoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const video = await sanityFetch({ query: videoBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!video) notFound()

  const title = video.name ?? video.youtubeTitle ?? 'Untitled video'
  const videoId = clean(video.videoID)
  const watch = videoHref(clean(video.watchURL), videoId)
  const region = compact(video.regions)[0]

  return (
    <>
      <ContentPage
        doc={video}
        crumbs={[
          { name: 'Home', href: '/' },
          { name: 'Videos', href: '/videos' },
          ...(region ? [{ name: region.name ?? region.code, href: region.href ?? undefined }] : []),
          { name: title },
        ]}
        eyebrow={[formatVideoDate(video.videoFilmDate), formatVideoCategory(video.videoCategory)].filter(Boolean).join(' · ')}
        lead={
          <>
            {videoId && (
              // referrerPolicy is required: YouTube's embed errors when no Referer arrives.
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
            )}
            {watch && (
              <p>
                <a
                  href={watch}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-sm font-semibold text-green-dark hover:underline"
                >
                  Watch on YouTube ↗
                </a>
              </p>
            )}
          </>
        }
        facts={
          <Facts
            rows={[
              ['Code', <code key="c" className="font-mono">{video.code}</code>],
              ['Episode', video.sctvEpisode],
              ['Hosts', video.hosts],
              ['Boat', video.boat],
              ['Featured lure', video.lureCatalogPrimary],
              ['YouTube title', video.youtubeTitle !== title ? video.youtubeTitle : null],
            ]}
          />
        }
      />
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
    </>
  )
}
