/**
 * Props for an image's lightbox trigger: spread onto a `<button type="button">`
 * wrapping the image, inside a <LightboxScope>. Triggers sharing a `group` form
 * one gallery. A plain (non-client) module so server components can call it.
 */
export function lightboxTrigger(group: string, img: { src: string; alt?: string | null; caption?: string | null }) {
  const label = img.caption || img.alt
  return {
    'data-lightbox': group,
    'data-src': img.src,
    'data-alt': img.alt ?? '',
    'data-caption': img.caption ?? '',
    'aria-label': label ? `Enlarge image: ${label}` : 'Enlarge image',
  }
}
