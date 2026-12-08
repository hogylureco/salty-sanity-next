import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { regionIndexQuery } from '@/lib/sanity/v2/queries/region'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Regions',
  description: 'Every region, with its spots, articles and videos.',
}

export default async function Page() {
  const items = await sanityFetch({ query: regionIndexQuery, tags: listTags('region') })
  return (
    <IndexPage
      title="Regions"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Regions' }]}
      items={items}
    />
  )
}
