import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { approachesIndexQuery } from '@/lib/sanity/v2/queries/approach'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Approaches',
  description: 'Every approach: how to set up on a piece of structure and fish it.',
}

export default async function Page() {
  const items = await sanityFetch({ query: approachesIndexQuery, tags: listTags('approach') })
  return (
    <IndexPage
      title="Approaches"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Approaches' }]}
      items={items}
    />
  )
}
