import type { ReactNode } from 'react'

/**
 * Small inline icons that mark each tag group in the spot header strip. The
 * group name lives in the wrapper's tooltip and screen-reader text, so the SVGs
 * are aria-hidden. One stroke style (24px grid, 1.8 stroke, round caps) and
 * `currentColor`, so they follow the surrounding text color.
 */
function Icon({ children, className = 'h-4 w-4' }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  )
}

type IconProps = { className?: string }

/** Region: map pin. */
export function PinIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </Icon>
  )
}

/** Target species: game fish (deep body, forked tail, dorsal fin, eye). */
export function FishIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M2.5 12c2.6-3.6 6-5.5 9.6-5.5 3.4 0 6.2 1.9 7.9 5.5-1.7 3.6-4.5 5.5-7.9 5.5-3.6 0-7-1.9-9.6-5.5Z" />
      <path d="M20 12l2.5-3.2v6.4L20 12Z" />
      <path d="M10.5 6.8 12.5 4.5l1.6 2.2" />
      <circle cx="6.6" cy="11.3" r="0.9" fill="currentColor" stroke="none" />
    </Icon>
  )
}

/** Baitfish: slim minnow. */
export function MinnowIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M2.5 12c2.8-2 6.2-3 9.5-3s5.6.9 7.3 3c-1.7 2.1-4 3-7.3 3s-6.7-1-9.5-3Z" />
      <path d="M19.3 12 22 9.8v4.4L19.3 12Z" />
      <circle cx="6" cy="11.6" r="0.8" fill="currentColor" stroke="none" />
    </Icon>
  )
}

/** Method: fishing hook. */
export function HookIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="14" cy="3.5" r="1.5" />
      <path d="M14 5v10a4 4 0 0 1-8 0v-2.5l2.5 2" />
    </Icon>
  )
}

/** Season: calendar. */
export function CalendarIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Icon>
  )
}

/** Zone: radar (rings, a sweep line, and a contact blip). */
export function RadarIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 12 18.4 5.6" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
    </Icon>
  )
}

/** Micro-season: a small fish inside a calendar (a short fishing window). */
export function FishCalendarIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9.5h18M8 3v4M16 3v4" />
      <path d="M6.5 15.2c1.3-1.6 2.9-2.4 4.6-2.4 1.6 0 2.9.8 3.7 2.4-.8 1.6-2.1 2.4-3.7 2.4-1.7 0-3.3-.8-4.6-2.4Z" strokeWidth="1.5" />
      <path d="M14.8 15.2 17.5 13.4v3.6l-2.7-1.8Z" strokeWidth="1.5" />
    </Icon>
  )
}

/** Spot code: an "i" in a circle. */
export function InfoIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5" />
      <circle cx="12" cy="7.6" r="1" fill="currentColor" stroke="none" />
    </Icon>
  )
}
