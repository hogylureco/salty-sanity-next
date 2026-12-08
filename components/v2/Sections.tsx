import Link from 'next/link'

import { PortableBody, sectionHeadings, sectionNumber } from '@/components/portable-text/PortableBody'
import { clean, compact, excerpt } from '@/lib/sanity/v2/util'
import type { TocEntry } from '@/lib/spot-sections'

import { linkClass } from './parts'
import type { HostedApproach, Maybe, SectionItem } from './types'

/** Wrapper id: the stored anchor, else a positional fallback. */
function sectionId(s: SectionItem, i: number) {
  return clean(s.anchor) ?? `section-${i + 1}`
}

/** TOC entries for a long page: one per section, its h3s as sub-entries. */
export function sectionsToc(sections: Maybe<ReadonlyArray<SectionItem | null>>): TocEntry[] {
  return compact(sections).map((s, i) => ({
    id: sectionId(s, i),
    title: s.title ?? `Section ${i + 1}`,
    hasContent: Array.isArray(s.body) && s.body.length > 0,
    subs: sectionHeadings(s.body, sectionNumber(clean(s.anchor), i)),
  }))
}

/**
 * Long-page sections. The wrapper carries `sections[].anchor` as its id; the
 * body renders with positional h3/h4 ids (see PortableBody), which is what the
 * content's in-page links target.
 */
export function Sections({
  sections,
  docCode,
}: {
  sections: Maybe<ReadonlyArray<SectionItem | null>>
  docCode: string
}) {
  const list = compact(sections)
  if (list.length === 0) return null
  return (
    <div className="space-y-6">
      {list.map((s, i) => {
        const anchor = clean(s.anchor)
        const codes = Array.isArray(s.codes) ? s.codes.join(', ') : s.codes
        return (
          <section key={s._key} id={sectionId(s, i)} className="box scroll-mt-28">
            {s.title && (
              <h2 className="font-sans text-2xl font-semibold text-header">{s.title}</h2>
            )}
            {codes && <p className="mt-1 font-mono text-xs text-header/60">{codes}</p>}
            <PortableBody value={s.body} docCode={docCode} section={{ n: sectionNumber(anchor, i) }} />
          </section>
        )
      })}
    </div>
  )
}

/**
 * Approaches hosted on this page. Each entry's id is the approach's
 * `hostAnchor`, the target of the approach page's "hosted at" link.
 */
export function HostedApproaches({ items }: { items: Maybe<ReadonlyArray<HostedApproach | null>> }) {
  const list = compact(items)
  if (list.length === 0) return null
  return (
    <section className="box" id="hosted-approaches">
      <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-header">
        Approaches ({list.length})
      </h2>
      <hr className="my-3 border-body" />
      <ul className="space-y-5">
        {list.map((a) => {
          const href = clean(a.href)
          const img = clean(a.featuredDiagramUrl)
          const text = excerpt(a.excerpt, 260)
          return (
            <li key={a._id} id={clean(a.hostAnchor) ?? undefined} className="flex scroll-mt-28 gap-4">
              {img && (
                // eslint-disable-next-line @next/next/no-img-element -- external diagram URL
                <img
                  src={img}
                  alt={a.featuredDiagramCaption ?? `${a.name ?? 'Approach'} diagram`}
                  loading="lazy"
                  className="h-24 w-32 shrink-0 rounded object-cover"
                />
              )}
              <div className="min-w-0">
                <p className="font-mono text-xs text-header/60">{a.code}</p>
                {href ? (
                  <Link href={href} className={`font-sans font-semibold ${linkClass}`}>
                    {a.name ?? a.code}
                  </Link>
                ) : (
                  <span className="font-sans font-semibold">{a.name ?? a.code}</span>
                )}
                {text && <p className="mt-1 text-sm leading-relaxed">{text}</p>}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
