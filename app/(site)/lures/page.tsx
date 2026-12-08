import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { luresIndexQuery } from '@/lib/sanity/v2/queries/lureCatalog'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Lures',
  description: 'Every lure in the catalog.',
}

export default async function Page() {
  const items = await sanityFetch({ query: luresIndexQuery, tags: listTags('lureCatalog') })
  return (
    <IndexPage
      title="Lures"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Lures' }]}
      items={items}
    />
  )
}
