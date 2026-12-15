import Link from 'next/link'

/**
 * A card with a fixed-height image on top and the name (plus an optional meta
 * line) below. The image slot is a fixed height, not an aspect ratio, so every
 * card in a row lines up whatever the photo's proportions. `fit="contain"` for
 * cut-out product photos, `cover` (default) for photos and diagrams. With no
 * image the slot stays as a plain placeholder. The whole card links when
 * `href` is set.
 */
export function ImageCard({
  name,
  image,
  meta,
  href,
  fit = 'cover',
  imageClassName = 'h-40',
}: {
  name: string
  image?: string | null
  meta?: string | null
  href?: string | null
  fit?: 'cover' | 'contain'
  /** The image slot's height class. */
  imageClassName?: string
}) {
  const card = (
    <span className="flex h-full flex-col overflow-hidden rounded-[5px] border border-body bg-box transition-colors group-hover:border-green-light">
      <span className={`relative block shrink-0 ${imageClassName} ${fit === 'contain' ? 'bg-box' : 'bg-body'}`}>
        {image && (
          // eslint-disable-next-line @next/next/no-img-element -- external ImageKit/Shopify URL
          <img
            src={image}
            alt=""
            loading="lazy"
            className={`absolute inset-0 h-full w-full ${fit === 'contain' ? 'object-contain p-3' : 'object-cover'}`}
          />
        )}
      </span>
      <span className="border-t border-body px-3 py-2">
        <span className="block text-sm font-semibold leading-snug text-ink group-hover:text-green-dark">{name}</span>
        {meta && <span className="mt-1 block text-xs leading-snug text-header">{meta}</span>}
      </span>
    </span>
  )
  return href ? (
    <Link href={href} className="group block h-full">
      {card}
    </Link>
  ) : (
    card
  )
}
