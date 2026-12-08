/**
 * Loose structural shapes for the v2 shared components. The generated query
 * result types (sanity/v2/sanity.types.ts) are assignable to these; components
 * accept nullable array items because every v2 reference is weak.
 */
import type { PortableBodyValue } from '@/components/portable-text/PortableBody'

export type Maybe<T> = T | null | undefined
export type Refs<T> = Maybe<ReadonlyArray<T | null>>

export interface RefItem {
  _id: string
  _type?: string
  code?: string | null
  name: string | null
  slug?: string | null
  href: string | null
}

export interface LureItem {
  _id: string
  code?: string | null
  name: string | null
  slug: string | null
  href: string | null
  imageURL: string | null
  websiteLink: string | null
}

export interface RodItem {
  _id: string
  code?: string | null
  name: string | null
  slug: string | null
  href: string | null
  moniker?: string | null
  length?: string | number | null
  imageURL?: string | null
  productUrl?: string | null
}

export interface SpotItem {
  _id: string
  code: string | null
  name: string | null
  slug: string | null
  href: string | null
  latitude?: number | null
  longitude?: number | null
  regionName?: string | null
  regionSlug?: string | null
  summary?: string | null
}

export interface VideoItem {
  _id: string
  name: string | null
  slug: string | null
  href?: string | null
  videoID: string | null
  watchURL: string | null
  videoFilmDate: string | null
  regionName?: string | null
  regionSlug?: string | null
}

export interface FactorItem {
  _key: string
  code: string | null
  name: string | null
  anchor?: string | null
  pageName?: string | null
  href: string | null
}

export interface SectionItem {
  _key: string
  title: string | null
  anchor: string | null
  codes?: ReadonlyArray<string> | string | null
  body: PortableBodyValue
}

export interface HostedApproach {
  _id: string
  code: string | null
  name: string | null
  hostAnchor: string | null
  featuredDiagramUrl: string | null
  featuredDiagramCaption?: string | null
  excerpt: string | null
  href: string | null
}

/** The TAGS fragment. */
export interface TagSet {
  zones?: Refs<RefItem>
  platforms?: Refs<RefItem>
  macroRegions?: Refs<RefItem>
  regions?: Refs<RefItem>
  microRegions?: Refs<RefItem>
  seasons?: Refs<RefItem>
  microSeasons?: Refs<RefItem>
  modes?: Refs<RefItem>
  structures?: Refs<RefItem>
  approaches?: Refs<RefItem>
  methods?: Refs<RefItem>
  techniques?: Refs<RefItem>
  lureGearCategories?: Refs<RefItem>
  parentLures?: Refs<RefItem>
  targetSpecies?: Refs<RefItem>
  baitfish?: Refs<RefItem>
  lures?: Refs<LureItem>
  fsSpots?: Refs<SpotItem>
  fxSpots?: Refs<SpotItem>
  videos?: Refs<VideoItem>
  eFactors?: Maybe<ReadonlyArray<FactorItem>>
  oFactors?: Maybe<ReadonlyArray<FactorItem>>
}

export interface Crumb {
  name: string
  href?: string
}
