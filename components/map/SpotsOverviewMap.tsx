'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { useRouter } from 'next/navigation'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import { FacetPanel, matchesFacets, useFacetGroups, type Selection } from '@/components/ui/facets'
import { WORKER_URL } from '@/lib/worker'

import { type SpotsOverviewMapProps } from './mapConstants'

/** Overview zoom band. Wider (lower min) than a single-spot view so the whole
 *  region — including offshore markers — fits. */
const MIN_ZOOM = 7
const MAX_ZOOM = 16
const OVERVIEW_HEIGHT = 480

const NOAA_PAPER_TILES = `${WORKER_URL}/noaa-chart/paper/{z}/{x}/{y}`
const SEAMARK_TILES = `${WORKER_URL}/openseamap/{z}/{x}/{y}`
const NOAA_ATTRIBUTION =
  'Chart data &copy; NOAA Office of Coast Survey — not for navigation'

// "Inshore detail earlier" trick: request tiles ONE zoom level deeper than the
// display zoom (zoomOffset +1) and render them at half size (tileSize 128) so
// the geographic scale stays correct but a more detailed chart band shows up a
// zoom sooner than the plain 256px/offset-0 layer would.
const DETAIL_TILE_SIZE = 128
const DETAIL_ZOOM_OFFSET = 1

const NAVY = '#2b6cb0'
const AMBER = '#e08a1e'
const LABEL_FONT = 'var(--font-sans), system-ui, sans-serif'

// Featured/"inshore boat spot" marker: navy teardrop (matches the single-spot
// pin). Boat-ramp marker: amber square — a different colour AND shape so the
// two read apart at a glance (colour alone fails colourblind users).
const spotIcon = L.divIcon({
  className: 'spot-map-marker',
  html: `<span style="display:block;width:14px;height:14px;background:${NAVY};border:2px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 0 3px rgba(0,0,0,.5)"></span>`,
  iconSize: [14, 14],
  iconAnchor: [7, 14],
})
const rampIcon = L.divIcon({
  className: 'spot-map-marker',
  html: `<span style="display:block;width:12px;height:12px;background:${AMBER};border:2px solid #fff;box-shadow:0 0 3px rgba(0,0,0,.5)"></span>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
})

type Filter = 'all' | 'spot' | 'ramp'

interface Tracked {
  id: string
  marker: L.Marker
  kind: 'spot' | 'ramp'
  name: string
  /** Route slug, or null — drives whether the label is clickable. */
  slug: string | null
}

const NO_FACETS: NonNullable<SpotsOverviewMapProps['facets']> = []

export default function SpotsOverviewMap({ markers, facets = NO_FACETS, extraTab }: SpotsOverviewMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const groupsRef = useRef<{ spot: L.LayerGroup; ramp: L.LayerGroup } | null>(
    null,
  )
  const trackedRef = useRef<Tracked[]>([])
  // Labels turn on one zoom-in past the initial fit ("click in once"). Captured
  // after the first fitBounds and held fixed so filtering doesn't move the bar.
  const labelZoomRef = useRef<number>(Infinity)
  const router = useRouter()
  const [filter, setFilter] = useState<Filter>('all')
  // The optional extra tab (e.g. Nearby Regions) swaps the chart for its content.
  const [extraOpen, setExtraOpen] = useState(false)
  // Whether marker names are shown as permanent labels (zoom ≥ threshold).
  // Drives the corner hint, which is only useful while labels are still hidden —
  // below the threshold you hover a marker to read its name instead.
  const [namesVisible, setNamesVisible] = useState(false)
  // The optional facet filter overlaid on the chart.
  const facetGroups = useFacetGroups(markers, facets)
  const [selected, setSelected] = useState<Selection>({})
  // Open beside the chart on desktop; closed on smaller screens, where the
  // panel would cover most of the chart. (Client-only component: `window` is
  // there on first render.)
  const [panelOpen, setPanelOpen] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  const visibleIds = useMemo(
    () => new Set(markers.filter((m) => matchesFacets(m.facets, facetGroups, selected)).map((m) => m.id)),
    [markers, facetGroups, selected],
  )
  const visibleKey = [...visibleIds].join(',')
  const activeFacetCount = Object.values(selected).reduce((n, a) => n + a.length, 0)

  const markerKey = markers.map((m) => m.id).join(',')

  // Label markers based on the current zoom vs the threshold. Past it every
  // marker gets a PERMANENT label; below it each marker instead gets a HOVER
  // tooltip so you can point at any marker to read its name without zooming in.
  // A Leaflet marker holds at most one tooltip, so we only rebind when the
  // permanent↔hover state actually flips (or the marker enters/leaves the map
  // via the filter) — not on every zoomend.
  function syncLabels(map: L.Map) {
    const show = map.getZoom() >= labelZoomRef.current
    setNamesVisible(show)
    for (const t of trackedRef.current) {
      const onMap = map.hasLayer(t.marker)
      const tip = t.marker.getTooltip()
      if (!onMap) {
        if (tip) t.marker.unbindTooltip()
        continue
      }
      // Already bound in the right mode (permanent vs hover)? Leave it.
      if (tip && Boolean(tip.options.permanent) === show) continue
      if (tip) t.marker.unbindTooltip()
      t.marker.bindTooltip(labelEl(t.name, t.kind), {
        permanent: show,
        // A permanent label is clickable — a click routes to the spot, same as
        // clicking the icon — but only when the spot has a page. A hover tooltip
        // just reports the name, so it needn't (and shouldn't) be interactive.
        interactive: show && t.slug != null,
        direction: 'top',
        offset: [0, t.kind === 'spot' ? -14 : -8],
        className: 'spot-label',
      })
    }
  }

  // Build the map + both marker groups once.
  useEffect(() => {
    if (!containerRef.current) return
    const map = L.map(containerRef.current, {
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      scrollWheelZoom: false, // don't hijack page scroll on a tall map
    })
    mapRef.current = map
    // Free the bottom-right corner for the "zoom in" hint.
    map.attributionControl.setPosition('bottomleft')

    L.tileLayer(NOAA_PAPER_TILES, {
      attribution: NOAA_ATTRIBUTION,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      tileSize: DETAIL_TILE_SIZE,
      zoomOffset: DETAIL_ZOOM_OFFSET,
    }).addTo(map)
    map.createPane('seamarks')
    const pane = map.getPane('seamarks')
    if (pane) pane.style.zIndex = '350'
    L.tileLayer(SEAMARK_TILES, {
      pane: 'seamarks',
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      tileSize: DETAIL_TILE_SIZE,
      zoomOffset: DETAIL_ZOOM_OFFSET,
      maxNativeZoom: 18,
    }).addTo(map)

    const tracked: Tracked[] = []
    const build = (kind: 'spot' | 'ramp') => {
      const group = L.layerGroup()
      for (const m of markers.filter((x) => x.kind === kind)) {
        const marker = L.marker([m.lat, m.lng], {
          icon: kind === 'spot' ? spotIcon : rampIcon,
        })
        if (m.slug) {
          const slug = m.slug
          marker.on('click', () => router.push(`/spots/${slug}`))
        }
        group.addLayer(marker)
        tracked.push({ id: m.id, marker, kind, name: m.name, slug: m.slug })
      }
      return group
    }
    groupsRef.current = { spot: build('spot'), ramp: build('ramp') }
    trackedRef.current = tracked

    // Initial view: fit all markers, then set the label threshold one zoom in.
    groupsRef.current.spot.addTo(map)
    groupsRef.current.ramp.addTo(map)
    if (markers.length > 0) {
      map.fitBounds(L.latLngBounds(markers.map((m) => [m.lat, m.lng])), {
        padding: [40, 40],
        maxZoom: 12,
      })
    } else {
      map.setView([41.6, -70.3], MIN_ZOOM)
    }
    labelZoomRef.current = map.getZoom() + 1
    map.on('zoomend', () => syncLabels(map))
    syncLabels(map)

    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(containerRef.current)

    return () => {
      ro.disconnect()
      map.remove()
      mapRef.current = null
      groupsRef.current = null
      trackedRef.current = []
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markerKey, router])

  // Apply the active filter: add/remove the two groups, refit, re-sync labels.
  useEffect(() => {
    const map = mapRef.current
    const groups = groupsRef.current
    if (!map || !groups) return
    const show = { spot: filter !== 'ramp', ramp: filter !== 'spot' }
    // Per marker: its kind's button is on AND it passes the facet filter.
    for (const t of trackedRef.current) {
      const group = groups[t.kind]
      const want = show[t.kind] && visibleIds.has(t.id)
      if (want && !group.hasLayer(t.marker)) group.addLayer(t.marker)
      else if (!want && group.hasLayer(t.marker)) group.removeLayer(t.marker)
    }
    const shown = markers.filter((m) => show[m.kind] && visibleIds.has(m.id))
    if (shown.length > 0) {
      map.fitBounds(L.latLngBounds(shown.map((m) => [m.lat, m.lng])), {
        padding: [40, 40],
        maxZoom: 12,
      })
    }
    syncLabels(map)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, markerKey, visibleKey])

  const counts = {
    spot: markers.filter((m) => m.kind === 'spot').length,
    ramp: markers.filter((m) => m.kind === 'ramp').length,
  }

  return (
    <div>
      {/* The buttons only when there's something to switch between: both
          marker kinds, or an extra tab. */}
      <div
        hidden={!(extraTab || (counts.spot > 0 && counts.ramp > 0))}
        className="mb-2 flex flex-wrap gap-2"
        role="group"
        aria-label="Map filter"
      >
        <FilterButton
          active={!extraOpen && filter === 'all'}
          onClick={() => {
            setExtraOpen(false)
            setFilter('all')
          }}
        >
          All ({counts.spot + counts.ramp})
        </FilterButton>
        <FilterButton
          active={!extraOpen && filter === 'spot'}
          onClick={() => {
            setExtraOpen(false)
            setFilter('spot')
          }}
        >
          Inshore Boat Spots ({counts.spot})
        </FilterButton>
        <FilterButton
          active={!extraOpen && filter === 'ramp'}
          onClick={() => {
            setExtraOpen(false)
            setFilter('ramp')
          }}
        >
          Boat Ramps ({counts.ramp})
        </FilterButton>
        {extraTab && extraTab.count > 0 && (
          <FilterButton active={extraOpen} onClick={() => setExtraOpen(true)}>
            {extraTab.label} ({extraTab.count})
          </FilterButton>
        )}
      </div>
      {extraOpen && extraTab && <div className="min-h-[200px]">{extraTab.content}</div>}
      {/* Hidden, not unmounted, while the extra tab shows: Leaflet keeps its
          state and the ResizeObserver re-measures when it comes back. */}
      <div className="relative isolate" hidden={extraOpen}>
        <div
          ref={containerRef}
          style={{ height: OVERVIEW_HEIGHT, width: '100%' }}
          aria-label="Map of inshore boat spots and boat ramps"
        />
        {facetGroups.length > 0 && (
          <div className="absolute right-2 top-2 z-[1000] flex max-h-[calc(100%_-_3rem)] w-56 max-w-[calc(100%_-_4rem)] flex-col items-end">
            <button
              type="button"
              onClick={() => setPanelOpen((o) => !o)}
              aria-expanded={panelOpen}
              aria-controls="map-facet-panel"
              className="rounded-[5px] bg-box/95 px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-header shadow ring-1 ring-body hover:text-green-dark"
            >
              {panelOpen ? 'Hide filter' : 'Filter spots'}
              {activeFacetCount > 0 && (
                <span className="ml-1.5 rounded-full bg-green-light/50 px-1.5 text-[0.65rem] text-ink">
                  {activeFacetCount}
                </span>
              )}
            </button>
            <div
              id="map-facet-panel"
              hidden={!panelOpen}
              className="mt-1.5 min-h-0 w-full overflow-y-auto rounded-[5px] bg-box/95 p-3 shadow ring-1 ring-body backdrop-blur"
            >
              <FacetPanel
                title={`${visibleIds.size} of ${markers.length} spots`}
                groups={facetGroups}
                selected={selected}
                onChange={setSelected}
              />
            </div>
          </div>
        )}
        {!namesVisible && (
          <div className="pointer-events-none absolute bottom-2 right-2 z-[1000] rounded-[5px] bg-box/90 px-2.5 py-1 font-mono text-xs font-semibold text-header shadow ring-1 ring-body backdrop-blur">
            Hover a marker for its name
          </div>
        )}
      </div>
      <div
        hidden={extraOpen}
        className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-header"
      >
        <LegendKey color={NAVY} teardrop label="Inshore boat spot" />
        <LegendKey color={AMBER} label="Boat ramp" />
        <span className="text-header/70">
          Hover a marker for its name; zoom in once to label them all.
        </span>
      </div>
    </div>
  )
}

function LegendKey({
  color,
  teardrop,
  label,
}: {
  color: string
  teardrop?: boolean
  label: string
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        style={{
          display: 'inline-block',
          width: teardrop ? 11 : 10,
          height: teardrop ? 11 : 10,
          background: color,
          border: '2px solid #fff',
          borderRadius: teardrop ? '50% 50% 50% 0' : 0,
          transform: teardrop ? 'rotate(-45deg)' : undefined,
          boxShadow: '0 0 2px rgba(0,0,0,.5)',
        }}
      />
      {label}
    </span>
  )
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3 py-1 font-mono text-xs font-semibold transition-colors ${
        active
          ? 'bg-box text-red-dark ring-2 ring-red-dark'
          : 'text-header ring-1 ring-body hover:text-ink hover:ring-header/30'
      }`}
    >
      {children}
    </button>
  )
}

/**
 * Permanent-label chip — same formatting as the single-spot chart's label
 * (navy plate, white DM-Sans-equivalent text, `spot-label` strips Leaflet's
 * tooltip chrome). Boat ramps use the amber marker colour to stay consistent
 * with their pin. textContent (never innerHTML) so a name can't inject markup.
 */
function labelEl(name: string, kind: 'spot' | 'ramp'): HTMLElement {
  const chip = document.createElement('span')
  chip.textContent = name
  const bg =
    kind === 'spot' ? 'rgba(43, 108, 176, 0.92)' : 'rgba(166, 95, 16, 0.95)'
  chip.style.cssText =
    `display:inline-block;font-family:${LABEL_FONT};background:${bg};` +
    'color:#fff;font-size:0.75rem;font-weight:600;padding:2px 7px;border-radius:5px;' +
    'box-shadow:0 1px 3px rgba(0,0,0,.35)'
  return chip
}
