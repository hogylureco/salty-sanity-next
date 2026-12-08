import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContentPage } from '@/components/v2/ContentPage'
import { Facts, Panel, RefChips, RodGrid } from '@/components/v2/parts'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { docMetadata, slugParams } from '@/lib/sanity/v2/page'
import {
  speciesPostBySlugQuery,
  speciesPostMetaQuery,
  speciesPostSlugsQuery,
} from '@/lib/sanity/v2/queries/speciesPost'
import { detailTags } from '@/lib/sanity/v2/tags'
import { compact } from '@/lib/sanity/v2/util'

const TYPE = 'speciesPost'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  return slugParams(speciesPostSlugsQuery, TYPE)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return docMetadata(speciesPostMetaQuery, TYPE, slug, 'Species guide')
}

export default async function SpeciesPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await sanityFetch({ query: speciesPostBySlugQuery, params: { slug }, tags: detailTags(TYPE, slug) })
  if (!doc) notFound()
  const species = compact(doc.targetSpecies)[0]
  return (
    <ContentPage
      doc={doc}
      crumbs={[
        { name: 'Home', href: '/' },
        { name: 'Species', href: '/species' },
        ...(species ? [{ name: species.name ?? species.code, href: species.href ?? undefined }] : []),
        { name: doc.name ?? doc.code },
      ]}
      eyebrow={doc.pageType}
      facts={
        <Facts
          rows={[
            ['Code', <code key="c" className="font-mono">{doc.code}</code>],
            ['Post type', doc.postType?.name],
            ['Stack', doc.speciesStack],
            ['Challenges', Array.isArray(doc.challenges) ? doc.challenges.join(', ') : doc.challenges],
          ]}
        />
      }
      aside={
        compact(doc.conservation).length > 0 && (
          <div className="box">
            <p className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-header">Conservation</p>
            <RefChips items={doc.conservation} />
          </div>
        )
      }
    >
      {compact(doc.rods).length > 0 && (
        <Panel title="Rods">
          <RodGrid items={doc.rods} />
        </Panel>
      )}
    </ContentPage>
  )
}
