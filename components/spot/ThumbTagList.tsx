import Link from 'next/link'

import { clean, compact } from '@/lib/sanity/v2/util'

/** A tag reference with a thumbnail (see REF_THUMB in the v2 fragments). */
export interface ThumbTag {
  _id: string
  code: string
  name: string | null
  href: string | null
  image: string | null
  /** Optional second line under the name (e.g. a micro-season's dates). */
  meta?: string | null
}

/**
 * Row geometry for the `column` layout. Rows are a fixed height so "six rows
 * tall" is exact: the cap is 6 rows + 5 gaps, and anything past it scrolls
 * inside the column. The cap is read from `--tag-col-max`, so a wrapper (see
 * ExpandableTagColumns) can lift it for every column at once.
 */
const ROW_PX = 64
const GAP_PX = 8
export const VISIBLE_ROWS = 6
export const COLUMN_MAX_PX = ROW_PX * VISIBLE_ROWS + GAP_PX * (VISIBLE_ROWS - 1)

/** `grid` cards (Lures to Fish at This Spot): a 100px square image. */
const GRID_ROW_PX = 100

const label = 'mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-header'

/**
 * A titled list of tags, each with a thumbnail to the left of its name.
 *
 * - `column`: a vertical list, thumbnail 25% of the column width, capped at six
 *   rows (scrolling past that) unless the cap is lifted via `--tag-col-max`.
 * - `grid`: every tag shown, as wrapping cards with a 100px square thumbnail.
 * - `cards`: every tag as a card with a fixed-height (160px) image on top and
 *   the name (plus `meta`, when set) below; 2 / 3 / 4 across by default
 *   (the Gear tab), or up to 3 across with `cardColumns={3}`.
 *
 * `fit` picks how the image fills its slot: `cover` for diagrams, `contain` for
 * product photos (cut-out lures shouldn't be cropped). Tags with no image get a
 * plain placeholder so rows stay aligned. Links when the tag has a page.
 * Renders nothing when there are no tags.
 */
export function ThumbTagList({
  title,
  items,
  layout,
  fit = 'cover',
  showTitle = true,
  cardColumns = 4,
}: {
  title: string
  /** Off when the surrounding box already titles the list (the label stays for screen readers). */
  showTitle?: boolean
  /** `cards` layout: the most cards per row on desktop. */
  cardColumns?: 3 | 4
  items: ReadonlyArray<ThumbTag | null> | null | undefined
  layout: 'column' | 'grid' | 'cards'
  fit?: 'cover' | 'contain'
}) {
  const list = compact(items)
  if (list.length === 0) return null
  const isColumn = layout === 'column'
  const rowPx = isColumn ? ROW_PX : GRID_ROW_PX

  if (layout === 'cards') {
    return (
      <section aria-label={title} className="min-w-0">
        {showTitle && (
          <h3 className={label}>
            {title} <span className="font-normal text-header/60">({list.length})</span>
          </h3>
        )}
        <ul
          className={
            cardColumns === 3
              ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4'
          }
        >
          {list.map((t) => {
            const href = clean(t.href)
            const img = clean(t.image)
            const card = (
              <span className="flex h-full flex-col overflow-hidden rounded-[5px] border border-body bg-box transition-colors group-hover:border-green-light">
                {/* Fixed-height image slot: every card's image area is identical
                    whatever the photo's own proportions (an aspect-ratio box
                    can be stretched by a tall image; a fixed height can't). The
                    image is pinned inside it and scaled to fit. */}
                <span className={`relative block h-40 shrink-0 ${fit === 'contain' ? 'bg-box' : 'bg-body'}`}>
                  {img && (
                    // eslint-disable-next-line @next/next/no-img-element -- external ImageKit/Shopify URL
                    <img
                      src={img}
                      alt=""
                      loading="lazy"
                      className={`absolute inset-0 h-full w-full ${fit === 'contain' ? 'object-contain p-3' : 'object-cover'}`}
                    />
                  )}
                </span>
                <span className="border-t border-body px-3 py-2">
                  <span className="block text-sm font-semibold leading-snug text-ink">{t.name ?? t.code}</span>
                  {t.meta && <span className="mt-1 block text-xs leading-snug text-header">{t.meta}</span>}
                </span>
              </span>
            )
            return (
              <li key={t._id} className="min-w-0">
                {href ? (
                  <Link href={href} className="group block h-full">
                    {card}
                  </Link>
                ) : (
                  card
                )}
              </li>
            )
          })}
        </ul>
      </section>
    )
  }

  return (
    <section aria-label={title} className="min-w-0">
      {showTitle && (
        <h3 className={label}>
          {title} <span className="font-normal text-header/60">({list.length})</span>
        </h3>
      )}
      <ul
        className={
          isColumn
            ? 'flex flex-col overflow-y-auto overscroll-contain pr-1'
            : 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'
        }
        style={isColumn ? { maxHeight: `var(--tag-col-max, ${COLUMN_MAX_PX}px)`, gap: GAP_PX } : undefined}
      >
        {list.map((t) => {
          const href = clean(t.href)
          const img = clean(t.image)
          const name = t.name ?? t.code
          const inner = (
            <span
              className="flex items-center gap-3 overflow-hidden rounded-[5px] border border-body bg-box pr-3 transition-colors group-hover:border-green-light"
              style={{ height: rowPx }}
            >
              <span
                className={`h-full shrink-0 ${isColumn ? 'w-1/4' : ''} ${fit === 'contain' ? 'bg-box p-1' : 'bg-body'}`}
                style={isColumn ? undefined : { width: GRID_ROW_PX }}
              >
                {img && (
                  // eslint-disable-next-line @next/next/no-img-element -- external ImageKit/Shopify URL
                  <img
                    src={img}
                    alt=""
                    loading="lazy"
                    className={`h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
                  />
                )}
              </span>
              <span className="min-w-0">
                <span className={`block text-sm leading-snug text-ink ${t.meta ? 'line-clamp-1' : 'line-clamp-2'}`}>
                  {name}
                </span>
                {t.meta && (
                  <span className="mt-0.5 block truncate font-mono text-[0.7rem] text-header">{t.meta}</span>
                )}
              </span>
            </span>
          )
          return (
            <li key={t._id} className={isColumn ? 'shrink-0' : 'min-w-0'}>
              {href ? (
                <Link href={href} className="group block">
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
