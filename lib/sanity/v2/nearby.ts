import type { RawNearbySpot } from '@/lib/nearby'

import { clean, cleanNumber } from './util'

/**
 * v2 stores `nearbySpots` as display text, so the front end finds neighbours by
 * coordinates (as the v2 schema describes): the `k` closest routable spots,
 * nearest first. The result feeds `buildNearbyMarkers` unchanged.
 */

const EARTH_RADIUS_NMI = 3440.065

export function haversineNmi(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_NMI * Math.asin(Math.min(1, Math.sqrt(a)))
}

export interface CoordSpot {
  _id: string
  code: string | null
  name: string | null
  slug: string | null
  latitude: number | null
  longitude: number | null
}

export function nearestSpots(
  origin: { _id: string; latitude: unknown; longitude: unknown },
  candidates: ReadonlyArray<CoordSpot | null>,
  k = 10,
): Array<RawNearbySpot & { distanceNmi: number }> {
  const lat = cleanNumber(origin.latitude)
  const lng = cleanNumber(origin.longitude)
  if (lat === null || lng === null) return []
  const out: Array<RawNearbySpot & { distanceNmi: number }> = []
  for (const c of candidates) {
    if (!c || c._id === origin._id) continue
    const clat = cleanNumber(c.latitude)
    const clng = cleanNumber(c.longitude)
    const slug = clean(c.slug)
    if (clat === null || clng === null || !slug) continue
    out.push({
      _id: c._id,
      id: clean(c.code),
      name: c.name,
      slug,
      latitude: clat,
      longitude: clng,
      distanceNmi: haversineNmi(lat, lng, clat, clng),
    })
  }
  return out.sort((a, b) => a.distanceNmi - b.distanceNmi).slice(0, k)
}
