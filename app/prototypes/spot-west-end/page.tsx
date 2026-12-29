import type { Metadata } from 'next'

import { SpotCardLayout } from '@/components/prototypes/spot-cards/SpotCardLayout'

/**
 * Alternate spot layout, for review. Static: no Sanity reads. It sits outside
 * the (site) group because that layout's footer queries Sanity.
 */
export const dynamic = 'force-static'

export const metadata: Metadata = {
  title: 'Prototype: West End of the Canal card layout | Salty Cape',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <SpotCardLayout />
}
