'use client'

import { useEffect, useId, useRef, useState } from 'react'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { stegaClean } from '@sanity/client/stega'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import { WORKER_URL } from '@/lib/worker'

import { MAP_HEIGHT, type SpotMapProps } from './mapConstants'

/**
 * Zoom policy. The Worker renders NOAA charts across the whole slippy-tile range,
 * so we allow deep zoom (max ~19). The seamark overlay caps its native requests at
 * z18 and upscales past that (see maxNativeZoom below) rather than 404-ing. Default
 * per-spot zoom is tighter than a street map's so soundings and depth contours are
 * visible on load (overridden by a spot's `zoomLevel`).
 */
const MAP_MIN_ZOOM = 9
const MAP_MAX_ZOOM = 19
const DEFAULT_ZOOM = 14

/**
 * Width (px) the "fit nearby spots" zoom is computed against, whatever the real
 * container width. The same spot's map appears at different widths (half-width
 * beside the field notes on Overview, full-width on the Chart tab); fitting to
 * each container would open them at different zooms. Fitting to
 * min(container, this) keeps them identical on desktop, and on narrower screens
 * still fits the real container. Roughly the half-width Overview map at 1152px.
 */
const FIT_REFERENCE_WIDTH = 540
const FIT_PADDING = 32

/**
 * Base + overlay tile registry. The Salty Cape Worker exposes the NOAA charts and
 * the OpenSeaMap seamark overlay as ordinary XYZ tile routes — it does the WMS→XYZ
 * translation server-side — so every layer here is a vanilla `L.tileLayer`: no WMS
 * code, and the browser never calls NOAA directly. The Worker origin comes from
 * `WORKER_URL` (NEXT_PUBLIC_WORKER_URL, see lib/worker.ts) — never hardcode a host.
 */
const NOAA_ATTRIBUTION =
  'Chart data &copy; NOAA Office of Coast Survey — not for navigation'
const SEAMARK_ATTRIBUTION = '&copy; OpenSeaMap contributors'

/** NOAA raster charts, two renderings served by the Worker as XYZ tiles. */
const NOAA_PAPER_TILES = `${WORKER_URL}/noaa-chart/paper/{z}/{x}/{y}`
const NOAA_ECDIS_TILES = `${WORKER_URL}/noaa-chart/ecdis/{z}/{x}/{y}`

/** Transparent seamark overlay (buoys, lights, beacons, depth contours). */
const SEAMARK_TILES = `${WORKER_URL}/openseamap/{z}/{x}/{y}`

/**
 * Plain OSM raster — the "Standard" base option. Loaded DIRECTLY from
 * openstreetmap.org (never proxied through the Worker).
 */
const OSM_STANDARD = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap',
}

// Navy is a chart-only color with no brand token (the palette in globals.css is
// green/red accents). Kept in one place so the current-spot marker and its label
// chip stay in sync. `_CHIP` is the same navy, semi-opaque, for the label plate.
const NAVY = '#2b6cb0'
const NAVY_CHIP = 'rgba(43, 108, 176, 0.92)'
// Nearby-label plate: a near-white, semi-opaque "sand" chip so the dark spot
// name reads over the busy chart, with a seafoam (green-dark token) left-edge +
// eyebrow marking it as nearby — colour alone would fail colourblind users, so
// the "NEARBY" tag carries the meaning. There is no sand brand token, so the
// plate colour is a literal (like NAVY_CHIP); the seafoam accents use the token.
const SAND_CHIP = 'rgba(255, 255, 255, 0.92)'
// Deep navy used for the spot name text on the light nearby chip (matches the
// popup styling elsewhere in this file). Chart-only ink, no brand token.
const LABEL_INK = '#0f2a43'

/**
 * A pure-CSS teardrop pin via `L.divIcon` — no image URLs, so it sidesteps
 * Leaflet's bundler-broken default icon AND the flaky node_modules PNG imports
 * under Turbopack (which resolved to no usable `.src`). Styling is Phase 8.
 */
const spotIcon = L.divIcon({
  className: 'spot-map-marker',
  html: `<span style="display:block;width:16px;height:16px;background:${NAVY};border:2px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 0 3px rgba(0,0,0,.5)"></span>`,
  iconSize: [16, 16],
  iconAnchor: [8, 16],
  popupAnchor: [0, -16],
})

/**
 * Nearby-spot marker: a seafoam circle (green-light fill / green-dark ring, per
 * the design tokens) — deliberately a different color AND shape from the current
 * spot's navy teardrop, so the "you are here" marker stays unmistakable. Smaller,
 * too, to keep the current spot visually dominant.
 */
const nearbyIcon = L.divIcon({
  className: 'spot-map-marker spot-map-marker--nearby',
  html: '<span style="display:block;width:13px;height:13px;background:#64ffda;border:2px solid #0a7c5f;border-radius:50%;box-shadow:0 0 3px rgba(0,0,0,.4)"></span>',
  iconSize: [13, 13],
  iconAnchor: [6.5, 6.5],
  popupAnchor: [0, -8],
})

/** Sub-spot point: a small navy dot, below the nearby markers in emphasis. */
const pointIcon = L.divIcon({
  className: 'spot-map-marker spot-map-marker--point',
  html: `<span style="display:block;width:9px;height:9px;background:${NAVY};border:2px solid #fff;border-radius:50%;box-shadow:0 0 2px rgba(0,0,0,.5)"></span>`,
  iconSize: [9, 9],
  iconAnchor: [4.5, 4.5],
})

// Shared font stack for the label chips (IBM Plex Sans via the design token).
const LABEL_FONT = 'var(--font-sans), system-ui, sans-serif'

/**
 * Stega-clean a title for a tooltip. Zero-width Visual-Editing characters would
 * otherwise render as artifacts inside the label. Returns null for an
 * empty/missing title so the caller can skip binding a tooltip (no crash).
 */
function cleanTitle(value: string | null | undefined): string | null {
  const cleaned = stegaClean(value)
  return typeof cleaned === 'string' && cleaned.trim() !== '' ? cleaned : null
}

/**
 * Permanent-label plate for the current spot: a navy, semi-opaque chip with
 * white DM-Sans-equivalent text — the dominant label. Semi-opaque + shadow keeps
 * it legible over the dense chart symbology. textContent (never innerHTML) so a
 * spot name can't inject markup. Leaflet's own tooltip chrome/arrow is stripped
 * in globals.css (`.spot-label`).
 */
function currentLabelEl(title: string): HTMLElement {
  const chip = document.createElement('span')
  chip.textContent = title
  chip.style.cssText =
    `display:inline-block;font-family:${LABEL_FONT};` +
    `background:${NAVY_CHIP};color:#fff;font-size:0.82rem;font-weight:700;` +
    'padding:2px 8px;border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,.4)'
  return chip
}

/**
 * Hover-label plate for a nearby spot: a light "sand" chip, seafoam-marked
 * as nearby. A small caps "NEARBY" eyebrow (green-dark token) sits over the spot
 * name + great-circle distance, so the label is distinguished from the current
 * spot both by colour AND by text (colour alone fails colourblind users). The
 * marker itself stays click-to-navigate; this label just reads which spot it is
 * without a click. textContent (never innerHTML) so a spot name can't inject
 * markup. Tooltip chrome/arrow is stripped in globals.css (`.spot-label`).
 */
function nearbyLabelEl(title: string, distanceNmi: number): HTMLElement {
  const chip = document.createElement('span')
  chip.style.cssText =
    `display:inline-block;text-align:left;font-family:${LABEL_FONT};` +
    `background:${SAND_CHIP};border-left:3px solid var(--green-dark);` +
    'padding:2px 8px;border-radius:5px;box-shadow:0 1px 3px rgba(0,0,0,.35)'

  const eyebrow = document.createElement('span')
  eyebrow.textContent = 'NEARBY'
  eyebrow.style.cssText =
    'display:block;font-size:0.6rem;font-weight:700;letter-spacing:0.08em;' +
    'line-height:1.1;color:var(--green-dark)'

  const nameLine = document.createElement('span')
  nameLine.textContent =
    Number.isFinite(distanceNmi) && distanceNmi > 0
      ? `${title} · ${distanceNmi.toFixed(1)} nmi`
      : title
  nameLine.style.cssText =
    `display:block;font-size:0.76rem;font-weight:600;line-height:1.2;color:${LABEL_INK}`

  chip.append(eyebrow, nameLine)
  return chip
}

/**
 * Coerce a coordinate to a finite number; treat anything else as missing.
 * `stegaClean` first strips any zero-width Visual-Editing characters a Sanity
 * string field may carry — a stega-tainted coordinate would otherwise NaN out or
 * silently shift the map center. (Harmless no-op on plain numbers.)
 */
function toCoord(value: number | string | null | undefined): number | null {
  const cleaned = stegaClean(value)
  if (cleaned === null || cleaned === undefined || cleaned === '') return null
  const n = typeof cleaned === 'number' ? cleaned : Number(cleaned)
  return Number.isFinite(n) ? n : null
}

/** Same stega-safe coercion for the zoom level, falling back to the default. */
function toZoom(value: number | undefined): number {
  const cleaned = stegaClean(value)
  const n = typeof cleaned === 'number' ? cleaned : Number(cleaned)
  return Number.isFinite(n) ? n : DEFAULT_ZOOM
}

/**
 * Clean, low-contrast base used UNDER the SST overlay. The NOAA chart's dense
 * symbology fights a color heat-layer, so the SST view swaps the chart for this
 * light basemap — land/coastline for context, nothing that competes with the
 * temperature colors. (The plain nautical-chart view keeps the NOAA base.)
 */
const LIGHT_BASE = {
  url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
  subdomains: 'abcd',
  attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
}

/**
 * XWeather sea-surface-temperature raster, proxied same-origin (the proxy holds
 * the credentials — see app/api/xweather). Painted on its own pane above the
 * base tiles but below the marker. Opaque enough to read as a heat-map over the
 * light base. `maxNativeZoom` caps upstream requests (SST is coarse, updates
 * ~6h) and lets Leaflet upscale past it instead of requesting empty high-zoom
 * tiles.
 */
const SST_OVERLAY = {
  url: '/api/xweather/maritime-sst/{z}/{x}/{y}',
  opacity: 0.85,
  maxNativeZoom: 10,
}

export default function SpotMap({
  lat,
  lng,
  name,
  zoom = DEFAULT_ZOOM,
  sstOverlay = false,
  nearby = [],
  fitNearbyBounds = false,
  showLabels = true,
  points = [],
}: SpotMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  // Nearby-spots slide-out over the chart. Closed by default so the chart is
  // unobstructed on load. markerBySlug lets a list row show its marker's label.
  const [nearbyOpen, setNearbyOpen] = useState(false)
  const nearbyPanelId = useId()
  const markerBySlug = useRef(new Map<string, L.Marker>())
  const toggleRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  // Keep keyboard focus sensible: the toggle hides while the panel is open, so
  // focus moves to the panel's close button, and back to the toggle on close.
  const nearbyToggled = useRef(false)
  useEffect(() => {
    if (!nearbyToggled.current) return
    if (nearbyOpen) closeRef.current?.focus()
    else toggleRef.current?.focus()
  }, [nearbyOpen])
  const setNearby = (open: boolean) => {
    nearbyToggled.current = true
    setNearbyOpen(open)
  }
  const router = useRouter()
  const latNum = toCoord(lat)
  const lngNum = toCoord(lng)
  const zoomNum = toZoom(zoom)
  const hasCoords = latNum !== null && lngNum !== null

  // Read `nearby` through a ref so the map-building effect can depend on a stable
  // primitive key (the slug list) instead of the array's identity — otherwise a
  // parent re-render would rebuild the whole Leaflet map every render. The ref is
  // synced in its own effect (declared before the map effect, so it runs first).
  const nearbyRef = useRef(nearby)
  const nearbyKey = nearby.map((n) => n.slug).join(',')
  useEffect(() => {
    nearbyRef.current = nearby
  }, [nearby])
  const pointsRef = useRef(points)
  const pointsKey = points.map((p) => `${p.id}@${p.lat},${p.lng}`).join(',')
  useEffect(() => {
    pointsRef.current = points
  }, [points])

  useEffect(() => {
    if (latNum === null || lngNum === null || !containerRef.current) return
    // Clamp the requested zoom into the chart-supported band so a spot's own
    // zoomLevel can't land the view on blank/over-zoomed tiles.
    const initialZoom = Math.min(MAP_MAX_ZOOM, Math.max(MAP_MIN_ZOOM, zoomNum))
    const map = L.map(containerRef.current, {
      minZoom: MAP_MIN_ZOOM,
      maxZoom: MAP_MAX_ZOOM,
    }).setView([latNum, lngNum], initialZoom)

    if (sstOverlay) {
      // SST view: clean light base (no nautical-chart clutter) + the SST heat
      // layer on top, so the temperature colors render clearly.
      L.tileLayer(LIGHT_BASE.url, {
        subdomains: LIGHT_BASE.subdomains,
        attribution: LIGHT_BASE.attribution,
        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
      }).addTo(map)

      map.createPane('sst')
      const sstPane = map.getPane('sst')
      if (sstPane) sstPane.style.zIndex = '350'
      L.tileLayer(SST_OVERLAY.url, {
        pane: 'sst',
        opacity: SST_OVERLAY.opacity,
        maxNativeZoom: SST_OVERLAY.maxNativeZoom,
        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
        attribution: '&copy; XWeather',
      }).addTo(map)
    } else {
      // Chart view: three mutually-exclusive base layers + a seamark overlay,
      // every one a plain XYZ tile layer (Worker-served, or OSM direct for
      // Standard) toggled through Leaflet's layer control.

      // NOAA paper chart — the traditional look, and the default (fishing product).
      const paper = L.tileLayer(NOAA_PAPER_TILES, {
        attribution: NOAA_ATTRIBUTION,
        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
      })
      // NOAA ECDIS — the S-52 electronic-chart rendering.
      const ecdis = L.tileLayer(NOAA_ECDIS_TILES, {
        attribution: NOAA_ATTRIBUTION,
        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
      })
      // Standard — plain OSM raster (loaded direct, never through the Worker).
      const standard = L.tileLayer(OSM_STANDARD.url, {
        attribution: OSM_STANDARD.attribution,
        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
      })

      // Seamark overlay on its own pane so it always sits above the active base
      // (base tiles share the default tilePane; switching base must not cover it).
      map.createPane('seamarks')
      const seamarkPane = map.getPane('seamarks')
      if (seamarkPane) seamarkPane.style.zIndex = '350'
      const seamarks = L.tileLayer(SEAMARK_TILES, {
        pane: 'seamarks',
        attribution: SEAMARK_ATTRIBUTION,
        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
        // Cap native requests at z18 and upscale past it, rather than 404-ing
        // into empty high-zoom seamark tiles.
        maxNativeZoom: 18,
      })

      // Default base — change this one line to swap the default rendering.
      paper.addTo(map)
      seamarks.addTo(map) // overlay ON by default

      L.control
        .layers(
          {
            'Nautical Chart': paper,
            'Electronic (ECDIS)': ecdis,
            Standard: standard,
          },
          { Seamarks: seamarks },
          { collapsed: true },
        )
        .addTo(map)
    }

    // Current spot: navy marker + an always-visible name label (dominant). The
    // label replaces the old click popup; interactive:false so it never eats a
    // click. Title is stega-cleaned; a missing title just gets no label.
    const currentMarker = L.marker([latNum, lngNum], { icon: spotIcon }).addTo(map)
    const currentTitle = cleanTitle(name)
    if (showLabels && currentTitle) {
      currentMarker.bindTooltip(currentLabelEl(currentTitle), {
        permanent: true,
        interactive: false,
        direction: 'top',
        offset: [0, -8],
        className: 'spot-label spot-label--current',
      })
    }

    // Nearby-spot markers (seafoam). Only the current spot keeps an always-on
    // label; a nearby spot's label (name + distance, "NEARBY"-tagged) shows on
    // hover/focus only, so the chart stays uncluttered at every zoom. Clicking
    // navigates via the Next router (soft nav). Reads the ref so an array-identity
    // change alone doesn't re-run this effect (nearbyKey does).
    const markers = nearbyRef.current
    const bySlug = markerBySlug.current
    bySlug.clear()
    for (const m of markers) {
      const marker = L.marker([m.lat, m.lng], { icon: nearbyIcon }).addTo(map)
      bySlug.set(m.slug, marker)
      marker.on('click', () => router.push(`/spots/${m.slug}`))
      // Null-guard the title: a nearby spot whose title stega-cleans to nothing
      // (weak-ref with no name) simply gets no label — never a crash.
      const title = cleanTitle(m.name)
      if (showLabels && title) {
        marker.bindTooltip(nearbyLabelEl(title, m.distanceNmi), {
          direction: 'top',
          offset: [0, -8],
          className: 'spot-label spot-label--nearby',
        })
      }
    }

    // Sub-spot points: hover label only, no click target (they have no page).
    for (const p of pointsRef.current) {
      const title = cleanTitle(p.name)
      const marker = L.marker([p.lat, p.lng], { icon: pointIcon, keyboard: false }).addTo(map)
      if (title) marker.bindTooltip(title, { direction: 'top', offset: [0, -6] })
    }

    // Initial view. Widen to take in the neighbors only when the page vouched
    // that they're all within the cap radius, so a far outlier can't zoom us out;
    // otherwise the current spot stays centered at its own zoom.
    //
    // fitBounds depends on the container's size, so it must run against the real
    // size. The Chart tab's map mounts inside a hidden panel (0×0), where
    // fitBounds would pick a different zoom than the visible Overview map. So the
    // initial view is applied once the container first has a size (now, if it
    // already does, or on the tab reveal via the ResizeObserver below). That keeps
    // every copy of the map on a page at the same starting zoom.
    const container = containerRef.current
    let viewApplied = false
    const applyInitialView = () => {
      if (viewApplied || container.clientWidth === 0 || container.clientHeight === 0) return
      viewApplied = true
      map.invalidateSize()
      if (fitNearbyBounds && markers.length > 0) {
        const bounds = L.latLngBounds([
          [latNum, lngNum],
          ...markers.map((m) => [m.lat, m.lng] as [number, number]),
        ])
        // Same math as Leaflet's getBoundsZoom, but against the reference box
        // (see FIT_REFERENCE_WIDTH) rather than the live container size.
        const boxW = Math.min(container.clientWidth, FIT_REFERENCE_WIDTH) - FIT_PADDING * 2
        const boxH = container.clientHeight - FIT_PADDING * 2
        const span = map
          .project(bounds.getSouthEast(), 0)
          .subtract(map.project(bounds.getNorthWest(), 0))
        const scale = Math.min(boxW / Math.max(span.x, 1e-9), boxH / Math.max(span.y, 1e-9))
        const fitZoom = Math.min(MAP_MAX_ZOOM, Math.max(MAP_MIN_ZOOM, Math.floor(Math.log2(scale))))
        map.setView(bounds.getCenter(), fitZoom)
      } else {
        map.setView([latNum, lngNum], initialZoom)
      }
    }
    applyInitialView()

    // The map can mount inside a hidden tab panel (display:none → 0×0 container),
    // where Leaflet reads a zero size and lays down only a partial tile grid that
    // never recovers when the panel is shown ("a few tiles top-right, rest gray").
    // A ResizeObserver re-syncs Leaflet's cached size whenever the container gains
    // or changes dimensions (tab reveal, side-by-side reflow, window resize).
    // The first time it has a size, the initial view is applied (see above).
    const ro = new ResizeObserver(() => {
      map.invalidateSize()
      applyInitialView()
    })
    ro.observe(container)

    // Destroy on unmount — React StrictMode double-mounts in dev would otherwise
    // leak map instances / throw "Map container is already initialized".
    return () => {
      ro.disconnect()
      bySlug.clear()
      map.remove()
    }
  }, [
    latNum,
    lngNum,
    zoomNum,
    name,
    sstOverlay,
    nearbyKey,
    pointsKey,
    fitNearbyBounds,
    showLabels,
    router,
  ])

  if (!hasCoords) {
    return (
      <div style={{ height: MAP_HEIGHT }}>
        <p>Location not available</p>
      </div>
    )
  }

  const showNearbyLabel = (slug: string, show: boolean) => {
    const marker = markerBySlug.current.get(slug)
    if (show) marker?.openTooltip()
    else marker?.closeTooltip()
  }

  return (
    <div>
      {/* The slide-out is a sibling of the Leaflet container (not inside it), so
          scrolling/clicking the panel never pans or zooms the map. */}
      {/* `isolate` gives the map its own stacking context, so Leaflet's internal
          z-indexes (panes 200–700, controls 1000) can't paint over the sticky
          site header and tab bar when the page scrolls. */}
      <div className="relative isolate overflow-hidden" style={{ height: MAP_HEIGHT }}>
        <div
          ref={containerRef}
          style={{ height: '100%', width: '100%' }}
          aria-label={`Map showing ${name}`}
        />

        {nearby.length > 0 && (
          <>
            {/* Toggle: bottom-left, clear of the zoom (top-left), layers
                (top-right) and attribution (bottom-right) controls. */}
            <button
              type="button"
              aria-expanded={nearbyOpen}
              aria-controls={nearbyPanelId}
              ref={toggleRef}
              onClick={() => setNearby(true)}
              hidden={nearbyOpen}
              className="absolute bottom-3 left-3 z-[1001] flex items-center gap-1.5 rounded-[5px] bg-box px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-header shadow-md ring-1 ring-header/20 transition-colors hover:text-green-dark"
            >
              <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full border-2 border-green-dark bg-green-light" />
              Nearby spots ({nearby.length})
            </button>

            <aside
              id={nearbyPanelId}
              aria-label="Nearby spots"
              inert={!nearbyOpen}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setNearby(false)
              }}
              className={`absolute inset-y-0 left-0 z-[1000] flex w-[min(280px,85vw)] flex-col bg-box/95 shadow-lg backdrop-blur transition-transform duration-300 ease-out ${
                nearbyOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            >
              <div className="flex items-center justify-between border-b border-body px-4 py-3">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-header">
                  Nearby spots
                </h3>
                <button
                  type="button"
                  ref={closeRef}
                  onClick={() => setNearby(false)}
                  aria-label="Close nearby spots"
                  className="rounded px-1.5 font-mono text-sm text-header hover:text-red-dark"
                >
                  ✕
                </button>
              </div>
              <ul className="flex-1 divide-y divide-body overflow-y-auto">
                {nearby.map((n) => (
                  <li key={n.slug}>
                    <Link
                      href={`/spots/${n.slug}`}
                      onMouseEnter={() => showNearbyLabel(n.slug, true)}
                      onMouseLeave={() => showNearbyLabel(n.slug, false)}
                      onFocus={() => showNearbyLabel(n.slug, true)}
                      onBlur={() => showNearbyLabel(n.slug, false)}
                      className="flex items-baseline justify-between gap-3 px-4 py-2 text-sm text-ink hover:bg-body hover:text-green-dark"
                    >
                      <span className="min-w-0">{n.name}</span>
                      <span className="shrink-0 font-mono text-xs text-header/70">
                        {n.distanceNmi.toFixed(1)} nmi
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          </>
        )}
      </div>

      {/* Quiet legal line beneath the Leaflet canvas (not inside it). The SST view
          has its own footer, so only the chart view carries this. */}
      {!sstOverlay && (
        <p
          style={{
            margin: 0,
            padding: '4px 8px',
            fontSize: '0.7rem',
            lineHeight: 1.4,
            color: '#6b7280',
          }}
        >
          Charts for reference only — not for navigation.
        </p>
      )}
    </div>
  )
}
