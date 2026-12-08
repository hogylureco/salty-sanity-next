import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { baitfishIndexQuery } from '@/lib/sanity/v2/queries/baitfish'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Baitfish',
  description: 'The bait that drives the bite, and where it shows up.',
}

export default async function Page() {
  const items = await sanityFetch({ query: baitfishIndexQuery, tags: listTags('baitfish') })
  return (
    <IndexPage
      title="Baitfish"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Baitfish' }]}
      items={items}
    />
  )
}
