import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts, Panel, SpotGrid, linkClass } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { catchAllParams, docMetadata } from '@/lib/sanity/v2/page'
import {
  microSeasonBySlugQuery,
  microSeasonMetaQuery,
  microSeasonSlugsQuery,
} from '@/lib/sanity/v2/queries/microSeason'
import { detailTags } from '@/lib/sanity/v2/tags'
import { clean, compact } from '@/lib/sanity/v2/util'

/** microSeason slugs contain `/` (region/season), hence the catch-all. */
const TYPE = 'microSeason'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return catchAllParams(microSeasonSlugsQuery, TYPE)
}

type Params = { params: Promise<{ slug: string[] }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const slug = (await params).slug.map(decodeURIComponent).join('/')
  return docMetadata(microSeasonMetaQuery, TYPE, slug, 'Micro-season')
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function md(d: { month?: number | null; day?: number | null } | null | undefined) {
  if (!d?.month) return null
  return `${MONTHS[d.month - 1] ?? d.month}${d.day ? ` ${d.day}` : ''}`
}
function range(a: string | null, b: string | null) {
  return a || b ? `${a ?? '?'} – ${b ?? '?'}` : null
}

export default async function MicroSeasonPage({ params }: Params) {
  const slug = (await params).slug.map(decodeURIComponent).join('/')
  const doc = await sanityFetch({ query: microSeasonBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  const parentHref = clean(doc.parent?.href ?? null)
  const children = compact(doc.children)
  return (
    <ContentPage
      doc={doc}
      crumbs={[
        { name: 'Home', href: '/' },
        { name: 'Micro-seasons', href: '/micro-seasons' },
        ...(doc.parent ? [{ name: doc.parent.name ?? doc.parent.code, href: parentHref ?? undefined }] : []),
        { name: doc.name ?? doc.code },
      ]}
      eyebrow={doc.pageType}
      subtitle={doc.subtitle}
      hero={{ src: doc.imageURL, alt: doc.name ?? 'Micro-season' }}
      facts={
        <Facts
          rows={[
            ['Code', <code key="c" className="font-mono">{doc.code}</code>],
            ['Window', range(md(doc.startDate), md(doc.endDate))],
            ['Peak', range(md(doc.peakStartDate), md(doc.peakEndDate))],
            ['Trigger', doc.triggerType],
            ['Skill', doc.skillScore],
            ['Sub-spots', doc.relatedSubSpots],
            [
              'Part of',
              doc.parent &&
                (parentHref ? (
                  <Link href={parentHref} className={linkClass}>
                    {doc.parent.name ?? doc.parent.code}
                  </Link>
                ) : (
                  (doc.parent.name ?? doc.parent.code)
                )),
            ],
          ]}
        />
      }
      lead={
        doc.triggerDetail && (
          <div className="box">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-header">What sets it off</p>
            <p className="mt-2 max-w-[68ch] leading-[1.65]">{doc.triggerDetail}</p>
          </div>
        )
      }
    >
      {children.length > 0 && (
        <Panel title={`By region (${children.length})`}>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {children.map((c) => {
              const href = clean(c.href)
              const img = clean(c.imageURL)
              return (
                <li key={c._id} className="flex gap-3">
                  {img && (
                    // eslint-disable-next-line @next/next/no-img-element -- external image URL
                    <img src={img} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded object-cover" />
                  )}
                  <div className="min-w-0 text-sm">
                    {href ? (
                      <Link href={href} className={`font-semibold ${linkClass}`}>
                        {c.name ?? c.code}
                      </Link>
                    ) : (
                      <span className="font-semibold">{c.name ?? c.code}</span>
                    )}
                    {c.subtitle && <p className="text-header">{c.subtitle}</p>}
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>
      )}
      {compact(doc.loops).length > 0 && (
        <Panel title="Loops">
          <SpotGrid items={doc.loops} />
        </Panel>
      )}
    </ContentPage>
  )
}
