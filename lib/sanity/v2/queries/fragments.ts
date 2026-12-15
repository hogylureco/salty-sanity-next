/**
 * Shared GROQ projections for the v2 query modules. Plain string constants so
 * TypeGen can inline them into each `defineQuery`.
 *
 * Conventions (v2):
 * - `code` is the join key. Some taxonomy docs (post types, seasons, zones,
 *   methods, platforms) carry no `code`, so cards fall back to `_id`.
 * - Every reference is weak. A dereference of a missing target yields `null`;
 *   array items are filtered in JS with `compact()` (lib/sanity/v2/util.ts),
 *   never with `[defined(@)]` in GROQ.
 * - `href` is computed here, once, from `_type` + slug, so components never
 *   build URLs. Docs whose `pageType` is "Tag only (no page)" get `href: null`.
 */

/** Documents that have a page of their own. */
export const ROUTABLE = /* groq */ `defined(slug.current) && (!defined(pageType) || pageType != "Tag only (no page)")`

/** The site route for the current document, or null when it has no page. */
export const HREF = /* groq */ `select(
  !defined(slug.current) => null,
  pageType == "Tag only (no page)" => null,
  _type == "spot" => "/spots/" + slug.current,
  _type == "microSeason" => "/micro-seasons/" + slug.current,
  _type == "systemArticle" => "/system/" + slug.current,
  _type == "structure" => "/structures/" + slug.current,
  _type == "approach" => "/approaches/" + slug.current,
  _type == "techniqueRetrieve" => "/techniques/" + slug.current,
  _type == "gearPost" => "/gear/" + slug.current,
  _type == "lureGearCategory" => "/gear/" + slug.current,
  _type == "rod" => "/gear/rods/" + slug.current,
  _type == "parentLure" => "/parent-lures/" + slug.current,
  _type == "lureCatalog" => "/lures/" + slug.current,
  _type == "speciesPost" => "/species/posts/" + slug.current,
  _type == "targetSpecies" => "/species/" + slug.current,
  _type == "baitfish" => "/baitfish/" + slug.current,
  _type == "blogPost" => "/blog/" + slug.current,
  _type == "ecPost" => "/etiquette/" + slug.current,
  _type == "video" => "/videos/" + slug.current,
  _type == "report" => "/reports/" + slug.current,
  _type == "region" => "/regions/" + slug.current,
  _type == "zone" => "/zones/" + slug.current,
  _type == "season" => "/seasons/" + slug.current,
  null
)`

/** A referenced document as a chip/link. */
export const REF = /* groq */ `{
  _id,
  _type,
  "code": coalesce(code, _id),
  name,
  "slug": slug.current,
  "href": ${HREF}
}`

/**
 * A reference plus a thumbnail, for tag lists that show an image beside the
 * name. Structure, approach and technique docs carry a diagram
 * (`featuredDiagramUrl`); lure categories and parent lures a product photo
 * (`imageURL`). Null when the doc has neither.
 */
export const REF_THUMB = /* groq */ `{
  _id,
  _type,
  "code": coalesce(code, _id),
  name,
  "slug": slug.current,
  "href": ${HREF},
  "image": coalesce(imageURL, featuredDiagramUrl)
}`

/**
 * The image-card versions of a doc's tags, used by the shared tag layouts
 * (components/spot/TagLayouts) on the spot and video pages: thumbnail lists for
 * structure / approach / technique / parent lure / lure category, and
 * micro-season cards with their subtitle and date window.
 */
export const TAG_CARDS = /* groq */ `
  "structureThumbs": structure[]->${REF_THUMB},
  "approachThumbs": approach[]->${REF_THUMB},
  "techniqueThumbs": techniqueRetrieve[]->${REF_THUMB},
  "parentLureThumbs": parentLure[]->${REF_THUMB},
  "lureCategoryThumbs": lureGearCategory[]->${REF_THUMB},
  "microSeasonCards": microSeason[]->{
    _id,
    "code": coalesce(code, _id),
    name,
    "href": ${HREF},
    "image": imageURL,
    subtitle,
    "startDate": startDate{ month, day },
    "endDate": endDate{ month, day }
  }
`

/** Identity fields every detail query starts with. */
export const IDENTITY = /* groq */ `
  _id,
  _type,
  _updatedAt,
  "code": coalesce(code, _id),
  name,
  "slug": slug.current,
  pageType,
  launch,
  "postType": postType->{ name, "code": coalesce(code, _id) }
`

/** Spot as a card / map marker. */
export const SPOT_FIELDS = /* groq */ `
  _id,
  "code": coalesce(code, _id),
  name,
  "slug": slug.current,
  "href": ${HREF},
  pageType,
  latitude,
  longitude,
  "regionName": region[0]->name,
  "regionSlug": region[0]->slug.current,
  "summary": pt::text(coalesce(spotCard, intro, captMikeNotes))
`
export const SPOT_CARD = /* groq */ `{ ${SPOT_FIELDS} }`

/** Spot as a map pin / chart card: no summary text (for long lists). */
export const SPOT_PIN = /* groq */ `{
  _id,
  "code": coalesce(code, _id),
  name,
  "slug": slug.current,
  "href": ${HREF},
  pageType,
  latitude,
  longitude,
  "regionName": region[0]->name,
  "regionSlug": region[0]->slug.current
}`

/** Video as a card. */
export const VIDEO_FIELDS = /* groq */ `
  _id,
  "code": coalesce(code, _id),
  name,
  "slug": slug.current,
  "href": ${HREF},
  videoID,
  watchURL,
  videoFilmDate,
  videoCategory,
  "regionName": region[0]->name,
  "regionSlug": region[0]->slug.current
`
export const VIDEO_CARD = /* groq */ `{ ${VIDEO_FIELDS} }`

/** Product (lureCatalog) as a gear card. */
export const LURE_CARD = /* groq */ `{
  _id,
  "code": coalesce(code, _id),
  name,
  "slug": slug.current,
  "href": ${HREF},
  imageURL,
  websiteLink
}`

/** Rod as a card. */
export const ROD_CARD = /* groq */ `{
  _id,
  "code": coalesce(code, _id),
  name,
  "slug": slug.current,
  "href": ${HREF},
  moniker,
  length,
  "imageURL": image1,
  productUrl
}`

/**
 * An E/O factor: the code plus a link to its explanation on the Part 2 / Part 3
 * long page (`/system/<page slug>#<anchor>`). Null href when the page reference
 * is missing; no fragment when the anchor is empty.
 */
export const FACTOR = /* groq */ `{
  _key,
  code,
  name,
  anchor,
  "pageName": page->name,
  "href": select(
    defined(page->slug.current) && defined(anchor) && anchor != "" => "/system/" + page->slug.current + "#" + anchor,
    defined(page->slug.current) => "/system/" + page->slug.current,
    null
  )
}`

/** Long-page sections. Each section's anchor is the id of its wrapper. */
export const SECTIONS = /* groq */ `"sections": sections[]{ _key, title, anchor, codes, body }`

/**
 * The tag set shared by the content types (spot, posts, articles, taxonomy
 * pages built from the sheet). Types that lack a field simply get null.
 */
export const TAGS = /* groq */ `
  "zones": zone[]->${REF},
  "platforms": platform[]->${REF},
  "macroRegions": macroRegion[]->${REF},
  "regions": region[]->${REF},
  "microRegions": microRegion[]->${REF},
  "seasons": season[]->${REF},
  "microSeasons": microSeason[]->${REF},
  "modes": mode[]->${REF},
  "structures": structure[]->${REF},
  "approaches": approach[]->${REF},
  "methods": method[]->${REF},
  "techniques": techniqueRetrieve[]->${REF},
  "lureGearCategories": lureGearCategory[]->${REF},
  "parentLures": parentLure[]->${REF},
  "targetSpecies": targetSpecies[]->${REF},
  "baitfish": baitfish[]->${REF},
  "lures": lureCatalog[]->${LURE_CARD},
  "fsSpots": relatedFSSpots[]->${SPOT_CARD},
  "fxSpots": relatedFXSpots[]->${SPOT_CARD},
  "videos": relatedVideos[]->${VIDEO_CARD},
  "eFactors": environmentalFactorCodes[]${FACTOR},
  "oFactors": observationalFactorCodes[]${FACTOR}
`

/** A list row's fields: identity, a one-line summary, a thumbnail when the type has one. */
export const LIST_FIELDS = /* groq */ `
  _id,
  "code": coalesce(code, _id),
  name,
  "slug": slug.current,
  "href": ${HREF},
  pageType,
  "image": coalesce(imageURL, featuredDiagramUrl, image1),
  "excerpt": pt::text(description)
`

/** A list row. */
export const LIST_CARD = /* groq */ `{ ${LIST_FIELDS} }`

/**
 * Taxonomy pages (species, baitfish, region, zone, season): the doc plus every
 * routable document that references it, resolved in the same query.
 */
export const TAXON_DETAIL = /* groq */ `
  ${IDENTITY},
  scientificName,
  description,
  "spots": *[_type == "spot" && ${ROUTABLE} && references(^._id)] | order(name asc)${SPOT_PIN},
  "posts": *[_type in ["speciesPost", "blogPost", "ecPost", "gearPost", "systemArticle", "report"] && ${ROUTABLE} && references(^._id)] | order(_type asc, name asc){
    _id,
    _type,
    name,
    pageType,
    "href": ${HREF}
  },
  "videos": *[_type == "video" && ${ROUTABLE} && references(^._id)] | order(videoFilmDate desc)[0...12]${VIDEO_CARD},
  "microSeasonRefs": *[_type == "microSeason" && ${ROUTABLE} && references(^._id)] | order(code asc)${REF}
`

/**
 * Approaches whose `hostPost` is this document. Host pages render each one with
 * `id={hostAnchor}`, which is what the approach's "hosted at" link targets.
 */
export const HOSTED_APPROACHES = /* groq */ `
  "hostedApproaches": *[_type == "approach" && hostPost._ref == ^._id] | order(code asc){
    _id,
    "code": coalesce(code, _id),
    name,
    hostAnchor,
    featuredDiagramUrl,
    featuredDiagramCaption,
    "excerpt": pt::text(description),
    "href": ${HREF}
  }
`

/**
 * The hub-page lists (region and species pages, see components/v2/HubPage):
 * every routable spot, post, micro-season and video that references the
 * current doc, each with the names its filter facets need. Spots carry
 * coordinates for the chart and card thumbnails; posts their first body
 * figure as a card image.
 */
export const HUB_LISTS = /* groq */ `
  "spots": *[_type == "spot" && ${ROUTABLE} && references(^._id)] | order(name asc){
    _id,
    "code": coalesce(code, _id),
    name,
    "slug": slug.current,
    "href": ${HREF},
    pageType,
    latitude,
    longitude,
    "species": targetSpecies[]->name,
    "methods": method[]->name,
    "seasons": season[]->name,
    "zoneNames": zone[]->name,
    "regionNames": region[]->name
  },
  "posts": *[_type in ["speciesPost", "gearPost", "blogPost", "ecPost", "systemArticle", "report"] && ${ROUTABLE} && references(^._id)] | order(name asc){
    _id,
    _type,
    name,
    pageType,
    "href": ${HREF},
    "series": postType->name,
    "image": coalesce(imageURL, featuredDiagramUrl, description[_type in ["figure", "image"] && defined(url)][0].url),
    "species": targetSpecies[]->name,
    "regionNames": region[]->name
  },
  "microSeasons": *[_type == "microSeason" && ${ROUTABLE} && references(^._id)] | order(name asc){
    _id,
    "code": coalesce(code, _id),
    name,
    "href": ${HREF},
    "image": imageURL,
    subtitle,
    "startDate": startDate{ month, day },
    "endDate": endDate{ month, day },
    "seasons": season[]->name,
    "species": targetSpecies[]->name,
    "baitfish": baitfish[]->name,
    "zoneNames": zone[]->name,
    "regionNames": region[]->name
  },
  "videos": *[_type == "video" && ${ROUTABLE} && references(^._id)] | order(videoFilmDate desc){
    ${VIDEO_FIELDS},
    "species": targetSpecies[]->name,
    "methods": method[]->name,
    "seasons": season[]->name,
    "regionNames": region[]->name
  }
`
