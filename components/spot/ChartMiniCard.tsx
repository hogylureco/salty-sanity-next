import Link from 'next/link'

import { StaticChartThumb } from '@/components/map/StaticChartThumb'
import { linkClass } from '@/components/v2/parts'

/**
 * A compact spot card with a NOAA chart thumbnail centered on its coordinates:
 * name, code, a detail line, and an optional link. Used for sub-spots (no page;
 * an "Open in Maps" link) and nearby spots (the whole card links to the spot).
 * Width comes from the parent (a slider item or a grid cell). `row` puts the
 * thumbnail on the left at 50% of the card, details to its right (the video
 * page's "Spots in This Video" list, mirroring the row video cards).
 */
export function ChartMiniCard({
  name,
  code,
  lat,
  lng,
  detail,
  href,
  mapLink,
  layout = 'stacked',
}: {
  name: string
  code?: string | null
  lat: number | null
  lng: number | null
  /** One line under the code: depth, structure, distance… */
  detail?: string | null
  /** The card's own page: the whole card becomes a link. */
  href?: string | null
  /** External map link, shown as "Open in Maps" (used when there's no page). */
  mapLink?: string | null
  layout?: 'stacked' | 'row'
}) {
  const row = layout === 'row'
  return (
    <article
      className={`group relative flex h-full overflow-hidden rounded-[5px] border border-body bg-box transition-colors hover:border-green-light ${row ? 'items-center' : 'flex-col'}`}
    >
      <div className={row ? 'w-1/2 shrink-0' : undefined}>
        <StaticChartThumb lat={lat} lng={lng} />
      </div>
      <div className={`flex flex-1 flex-col gap-1 p-3 ${row ? 'min-w-0' : ''}`}>
        <h3 className="font-mono text-sm font-semibold leading-snug text-header group-hover:text-green-dark">
          {href ? (
            <Link href={href} className="after:absolute after:inset-0">
              {name}
            </Link>
          ) : (
            name
          )}
        </h3>
        {code && <code className="font-mono text-[0.7rem] text-header/60">{code}</code>}
        {detail && <p className="text-xs text-ink">{detail}</p>}
        {mapLink && (
          <a
            href={mapLink}
            target="_blank"
            rel="noopener noreferrer"
            className={`relative mt-auto self-start pt-1 text-xs ${linkClass}`}
          >
            Open in Maps
          </a>
        )}
      </div>
    </article>
  )
}
