import type { ReactNode } from 'react'

/**
 * Leaflet-free shared constants/types. Kept separate so `SpotMapLoader` can
 * import them WITHOUT statically importing `SpotMap` (which pulls Leaflet and
 * would run browser-only code during SSR). Leaflet only loads via the loader's
 * `next/dynamic(..., { ssr: false })`.
 */
export const MAP_HEIGHT = 400

/** Cap radius (nautical miles) inside which nearby markers count as "close". */
export const NEARBY_CAP_NMI = 5

/**
 * A clickable nearby-spot marker. Coordinates are already stega-cleaned and
 * validated to finite numbers by the page's data layer (see lib/nearby.ts), so
 * the map can trust them directly — no re-parsing.
 */
export interface NearbyMarker {
  /** Spot route slug (never null — slugless spots are dropped upstream). */
  slug: string
  name: string
  lat: number
  lng: number
  /** Great-circle distance from the current spot, in nautical miles. */
  distanceNmi: number
}

/** One marker on the /spots overview map (featured spot or boat ramp). */
export interface OverviewMarker {
  /** Spot `_id` — React/Leaflet key only. */
  id: string
  name: string
  /** Route slug, or null (some boat ramps have no page → no navigation). */
  slug: string | null
  lat: number
  lng: number
  kind: 'spot' | 'ramp'
  /** facet key → values, for the optional filter overlay (see `facets`). */
  facets?: Record<string, string[]>
}

export interface SpotsOverviewMapProps {
  markers: OverviewMarker[]
  /**
   * When set, a checkbox filter panel is overlaid on the right of the chart,
   * one group per facet, hiding markers that don't match.
   */
  facets?: Array<{ key: string; label: string }>
  /**
   * An extra tab after "Boat Ramps" in the button row (e.g. "Nearby Regions"):
   * when selected, `content` replaces the chart.
   */
  extraTab?: { label: string; count: number; content: ReactNode }
}

/** One marker on the /regions overview map — coloured by its region. */
export interface RegionMarker {
  /** Spot `_id` — React/Leaflet key only. */
  id: string
  name: string
  /** Spot route slug, or null (no navigation). */
  slug: string | null
  lat: number
  lng: number
  /** Region slug this spot belongs to (drives colour + legend grouping). */
  regionSlug: string
  /** Region hex colour (from `lib/regionColors`). */
  color: string
}

/** One legend row on the /regions overview map (also the group toggle). */
export interface RegionLegendItem {
  slug: string
  name: string
  color: string
  /** Number of mapped (coordinate-bearing) spots in the region. */
  count: number
}

export interface RegionsOverviewMapProps {
  markers: RegionMarker[]
  /** Legend rows in fixed palette order; each toggles its region on the map. */
  legend: RegionLegendItem[]
}

export interface SpotMapProps {
  lat: number | string | null | undefined
  lng: number | string | null | undefined
  name: string
  zoom?: number
  /** Overlay the XWeather sea-surface-temperature raster on the chart. */
  sstOverlay?: boolean
  /**
   * Nearby-spot markers to draw alongside the current-spot marker. Optional so
   * the embeddable/SST uses render exactly as before; only the spot dashboard
   * opts in. Empty or omitted → no nearby markers.
   */
  nearby?: NearbyMarker[]
  /**
   * Expand the view to fit the nearby markers. The page sets this true only when
   * every marker falls within `NEARBY_CAP_NMI`; otherwise the current spot stays
   * centered at its own zoom (a far outlier must not zoom the chart out).
   */
  fitNearbyBounds?: boolean
  /**
   * Draw name labels: the current spot's always-visible navy chip and the
   * nearby spots' "NEARBY" chips, which show on hover only. On by default; an
   * embed can pass false to opt every label out.
   */
  showLabels?: boolean
  /**
   * Plain map points with no page of their own (a spot's sub-spots): small
   * navy dots with a hover label, no navigation. Optional; omitted → none.
   */
  points?: MapPoint[]
}

/** A labelled point with no route (sub-spot). */
export interface MapPoint {
  id: string
  name: string
  lat: number
  lng: number
}
