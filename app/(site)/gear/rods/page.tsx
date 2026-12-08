import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { rodsIndexQuery } from '@/lib/sanity/v2/queries/rod'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Rods',
  description: 'Rods, with their specs and paired lures.',
}

export default async function Page() {
  const items = await sanityFetch({ query: rodsIndexQuery, tags: listTags('rod') })
  return (
    <IndexPage
      title="Rods"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Gear', href: '/gear' }, { name: 'Rods' }]}
      items={items}
    />
  )
}
