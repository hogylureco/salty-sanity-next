import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { blogPostsIndexQuery } from '@/lib/sanity/v2/queries/blogPost'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Blog',
  description: "Capt. Mike's field notes, rules of thumb and structure essays.",
}

export default async function Page() {
  const items = await sanityFetch({ query: blogPostsIndexQuery, tags: listTags('blogPost') })
  return (
    <IndexPage
      title="Blog"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Blog' }]}
      items={items}
      groupBy={(it) => it.pageType}
    />
  )
}
