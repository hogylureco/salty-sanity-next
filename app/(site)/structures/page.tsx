import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { structuresIndexQuery } from '@/lib/sanity/v2/queries/structure'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Structures',
  description: 'Bottom, edge and current structure: what it is, where it sets up, and the approaches that fish it.',
}

export default async function Page() {
  const items = await sanityFetch({ query: structuresIndexQuery, tags: listTags('structure') })
  return (
    <IndexPage
      title="Structures"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Structures' }]}
      items={items}
    />
  )
}
