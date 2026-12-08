import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { systemArticlesIndexQuery } from '@/lib/sanity/v2/queries/systemArticle'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'The System',
  description: 'The Salty Cape System: the long-form framework behind every spot, approach and factor.',
}

export default async function SystemIndexPage() {
  const rows = await sanityFetch({ query: systemArticlesIndexQuery, tags: listTags('systemArticle') })
  return (
    <IndexPage
      title="The System"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'The System' }]}
      items={rows}
      groupBy={(r) => r.part}
      meta={(r) =>
        (r.pageType || r.sectionCount) && (
          <p className="font-mono text-xs text-green-dark">
            {[r.pageType, r.sectionCount ? `${r.sectionCount} sections` : null].filter(Boolean).join(' · ')}
          </p>
        )
      }
    />
  )
}
