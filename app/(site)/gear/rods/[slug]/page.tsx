import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts, LureGrid, Panel, RefChips, linkClass } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import { rodBySlugQuery, rodMetaQuery, rodSlugsQuery } from '@/lib/sanity/v2/queries/rod'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, compact } from '@/lib/sanity/v2/util'

const TYPE = 'rod'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(rodSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(rodMetaQuery, TYPE, slug, 'Rod')
}

function list(v: unknown): string | null {
  if (Array.isArray(v)) return v.filter(Boolean).join(', ') || null
  return typeof v === 'string' || typeof v === 'number' ? String(v) : null
}

export default async function RodPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: rodBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  const images = compact(doc.images.map((u) => clean(u)))
  const shop = clean(doc.productUrl)
  const postHref = clean(doc.rodPost?.href ?? null)
  return (
    <ContentPage
      doc={{ _id: doc._id, code: doc.code, name: doc.name, description: doc.description }}
      crumbs={[
        { name: 'Home', href: '/' },
        { name: 'Gear', href: '/gear' },
        { name: 'Rods', href: '/gear/rods' },
        { name: doc.name ?? doc.code },
      ]}
      eyebrow={doc.moniker}
      hero={{ src: images[0], alt: doc.name ?? 'Rod' }}
      facts={
        <Facts
          rows={[
            ['Code', <code key="c" className="font-mono">{doc.code}</code>],
            ['MPN', doc.mpn],
            ['Length', list(doc.length)],
            ['Power (inshore)', list(doc.powerInshore)],
            ['Power (offshore)', list(doc.powerOffshore)],
            ['Action', list(doc.action)],
            ['Lure range', list(doc.lureRange)],
            ['Sweet spot', list(doc.sweetSpot)],
            ['Methods', list(doc.methods)],
            ['Zone', list(doc.rodZone)],
            ['Platform', list(doc.rodPlatform)],
            ['Status', list(doc.status)],
            [
              'Guide',
              doc.rodPost &&
                (postHref ? (
                  <Link href={postHref} className={linkClass}>
                    {doc.rodPost.name ?? doc.rodPost.code}
                  </Link>
                ) : (
                  (doc.rodPost.name ?? doc.rodPost.code)
                )),
            ],
            [
              'Shop',
              shop && (
                <a href={shop} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  View product
                </a>
              ),
            ],
          ]}
        />
      }
      aside={
        compact(doc.targetSpecies).length > 0 && (
          <div className="box">
            <p className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-header">Target species</p>
            <RefChips items={doc.targetSpecies} />
          </div>
        )
      }
    >
      {images.length > 1 && (
        <Panel title="Gallery">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {images.slice(1).map((src) => (
              <li key={src}>
                {/* eslint-disable-next-line @next/next/no-img-element -- external product image */}
                <img src={src} alt="" loading="lazy" className="h-auto w-full rounded" />
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {compact(doc.lures).length > 0 && (
        <Panel title="Paired lures">
          <LureGrid items={doc.lures} />
        </Panel>
      )}
      {compact(doc.approaches).length > 0 && (
        <Panel title="Approaches">
          <RefChips items={doc.approaches} />
        </Panel>
      )}
    </ContentPage>
  )
}
