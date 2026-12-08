import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { techniquesIndexQuery } from '@/lib/sanity/v2/queries/techniqueRetrieve'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Techniques',
  description: 'Retrieves and techniques, and the approaches and lures they go with.',
}

export default async function Page() {
  const items = await sanityFetch({ query: techniquesIndexQuery, tags: listTags('techniqueRetrieve') })
  return (
    <IndexPage
      title="Techniques"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Techniques' }]}
      items={items}
    />
  )
}
