import type { Metadata } from 'next'

import { IndexPage } from '@/components/v2/IndexPage'
import { sanityFetch } from '@/lib/sanity/v2/client'
import { reportsIndexQuery } from '@/lib/sanity/v2/queries/report'
import { listTags } from '@/lib/sanity/v2/tags'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Reports',
  description: 'Fishing reports and short-range forecasts.',
}

export default async function ReportsPage() {
  const rows = await sanityFetch({ query: reportsIndexQuery, tags: listTags('report') })
  return (
    <IndexPage
      title="Reports"
      crumbs={[{ name: 'Home', href: '/' }, { name: 'Reports' }]}
      items={rows.map((r) => ({ ...r, name: r.displayName ?? r.name }))}
      meta={(r) => r.reportDate && <p className="font-mono text-xs text-green-dark">{r.reportDate}</p>}
    />
  )
}
