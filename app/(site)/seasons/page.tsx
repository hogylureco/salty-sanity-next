import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { seasonIndexQuery } from '@/lib/sanity/v2/queries/season'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Seasons',
  description: 'The fishing year, season by season.',
}

export default async function Page() {
  const items = await sanityFetch({ query: seasonIndexQuery, tags: listTags('season') })
  return (
    <IndexPage
      title="Seasons"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Seasons' }]}
      items={items}
    />
  )
}
