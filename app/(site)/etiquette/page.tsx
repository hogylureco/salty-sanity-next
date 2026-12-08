import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { ecPostsIndexQuery } from '@/lib/sanity/v2/queries/ecPost'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Etiquette',
  description: 'How to share the water.',
}

export default async function Page() {
  const items = await sanityFetch({ query: ecPostsIndexQuery, tags: listTags('ecPost') })
  return (
    <IndexPage
      title="Etiquette"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Etiquette' }]}
      items={items}
    />
  )
}
