import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { zoneIndexQuery } from '@/lib/sanity/v2/queries/zone'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Zones',
  description: 'Fishing zones, from the beach to offshore.',
}

export default async function Page() {
  const items = await sanityFetch({ query: zoneIndexQuery, tags: listTags('zone') })
  return (
    <IndexPage
      title="Zones"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Zones' }]}
      items={items}
    />
  )
}
