import type { ReactNode } from 'react'

import { PortableBody, type PortableBodyValue } from '@/components/portable-text/PortableBody'
import { SpotToc } from '@/components/spot/SpotToc'
import { compact } from '@/lib/sanity/v2/util'

import {
  ChipGroups,
  FactorList,
  HeroImage,
  LureGrid,
  PageHeader,
  Panel,
  SpotGrid,
  VideoGrid,
  tagGroups,
} from './parts'
import { HostedApproaches, Sections, sectionsToc } from './Sections'
import type { Crumb, HostedApproach, Maybe, SectionItem, TagSet } from './types'

export interface ContentDoc extends TagSet {
  _id: string
  code: string
  name: string | null
  description?: PortableBodyValue
  sections?: Maybe<ReadonlyArray<SectionItem | null>>
  hostedApproaches?: Maybe<ReadonlyArray<HostedApproach | null>>
}

/**
 * The generic v2 detail page: header, optional hero, description, long-page
 * sections with a TOC, hosted approaches, type-specific panels, then the shared
 * tag rail (taxonomy chips, E/O factors) and related lures / spots / videos.
 *
 * Empty parts render nothing, so a doc with only a name and tags still makes a
 * complete page.
 */
export function ContentPage({
  doc,
  crumbs,
  eyebrow,
  subtitle,
  hero,
  facts,
  lead,
  children,
  aside,
  hideTags = false,
}: {
  doc: ContentDoc
  crumbs: Crumb[]
  eyebrow?: ReactNode
  subtitle?: ReactNode
  hero?: { src: string | null | undefined; alt: string; caption?: string | null }
  /** Rendered in the rail above the tags. */
  facts?: ReactNode
  /** Rendered above the description. */
  lead?: ReactNode
  /** Type-specific panels after the body. */
  children?: ReactNode
  /** Extra rail content after the tags. */
  aside?: ReactNode
  hideTags?: boolean
}) {
  const title = doc.name ?? doc.code
  const toc = sectionsToc(doc.sections)
  const groups = hideTags ? [] : tagGroups(doc)
  const hasTags = groups.some((g) => compact(g.items).length > 0)
  const hasFactors = compact(doc.eFactors).length > 0 || compact(doc.oFactors).length > 0
  const fsSpots = compact(doc.fsSpots)
  const fxSpots = compact(doc.fxSpots)
  const videos = compact(doc.videos)
  const lures = compact(doc.lures)

  const body = (
    <div className="min-w-0 space-y-6">
      <HeroImage src={hero?.src} alt={hero?.alt ?? title} caption={hero?.caption} />
      {lead}
      {Array.isArray(doc.description) && doc.description.length > 0 && (
        <div className="box">
          <PortableBody value={doc.description} docCode={doc.code} />
        </div>
      )}
      <Sections sections={doc.sections} docCode={doc.code} />
      <HostedApproaches items={doc.hostedApproaches} />
      {children}
      {lures.length > 0 && (
        <Panel title={`Gear (${lures.length})`}>
          <LureGrid items={lures} />
        </Panel>
      )}
      {fsSpots.length > 0 && (
        <Panel title="Featured spots">
          <SpotGrid items={fsSpots} />
        </Panel>
      )}
      {fxSpots.length > 0 && (
        <Panel title="Approach spots">
          <SpotGrid items={fxSpots} />
        </Panel>
      )}
      {videos.length > 0 && (
        <Panel title="Videos">
          <VideoGrid items={videos} />
        </Panel>
      )}
    </div>
  )

  const rail =
    facts || hasTags || hasFactors || aside ? (
      <aside className="mt-6 space-y-6 lg:mt-0">
        {facts && <div className="box">{facts}</div>}
        {hasFactors && (
          <div className="box space-y-4">
            <FactorList title="Environmental factors" items={doc.eFactors} />
            <FactorList title="Observational factors" items={doc.oFactors} />
          </div>
        )}
        {hasTags && (
          <div className="box">
            <ChipGroups groups={groups} />
          </div>
        )}
        {aside}
      </aside>
    ) : null

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      <PageHeader crumbs={crumbs} title={title} code={doc.code} eyebrow={eyebrow} subtitle={subtitle} />
      <div
        className={`mt-6 lg:grid lg:items-start lg:gap-6 ${
          toc.length > 0
            ? 'lg:grid-cols-[180px_minmax(0,1fr)_260px]'
            : rail
              ? 'lg:grid-cols-[minmax(0,1fr)_280px]'
              : ''
        }`}
      >
        {toc.length > 0 && <SpotToc entries={toc} />}
        {body}
        {rail}
      </div>
    </main>
  )
}
