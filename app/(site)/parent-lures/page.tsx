import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { parentLuresIndexQuery } from '@/lib/sanity/v2/queries/parentLure'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Parent lures',
  description: 'Lure families and their variants.',
}

export default async function Page() {
  const items = await sanityFetch({ query: parentLuresIndexQuery, tags: listTags('parentLure') })
  return (
    <IndexPage
      title="Parent lures"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Parent lures' }]}
      items={items}
    />
  )
}
