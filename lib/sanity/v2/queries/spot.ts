import { defineQuery } from 'next-sanity'

import { HREF, IDENTITY, REF, ROUTABLE, SECTIONS, SPOT_CARD, TAG_CARDS, TAGS, VIDEO_CARD } from './fragments'

/** Slugs for generateStaticParams. Every spot page type has a page, boat ramps included. */
export const spotSlugsQuery = defineQuery(/* groq */ `
  *[_type == "spot" && ${ROUTABLE}].slug.current
`)

export const spotMetaQuery = defineQuery(/* groq */ `
  *[_type == "spot" && slug.current == $slug && ${ROUTABLE}][0]{
    name,
    "code": coalesce(code, _id),
    "excerpt": pt::text(coalesce(spotCard, intro, captMikeNotes, historicalAnalysis))
  }
`)

export const spotBySlugQuery = defineQuery(/* groq */ `
  *[_type == "spot" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    spotId,
    version,
    publishDate,
    latitude,
    longitude,
    zoomLevel,
    parkingLatitude,
    parkingLongitude,
    parkingMapLink,
    depthRange,
    hazards,
    "nearbySpotsText": nearbySpots,
    tideStationId,
    currentStationId,
    tideVariance,
    onshoreWind,
    offshoreWind,
    structureNotes,
    approachNotes,
    gearTechniqueText,
    lureCatalogField,
    approachCodePrefix,
    approachCount,
    gpxFile,
    spotChartUrl,
    "boatRamps": boatRamps[]{
      _key,
      distance,
      unit,
      "ramp": ramp->${SPOT_CARD}
    },
    spotCard,
    intro,
    captMikeNotes,
    historicalAnalysis,
    environmentalFactors,
    observationalFactors,
    structureApproach,
    gearTechnique,
    QAcaptMike,
    ${SECTIONS},
    ${TAGS},
    ${TAG_CARDS},
    "approachCards": approach[]->{
      _id,
      "code": coalesce(code, _id),
      name,
      "slug": slug.current,
      "href": ${HREF},
      featuredDiagramUrl,
      featuredDiagramCaption,
      description
    },
    "subSpots": *[_type == "subSpot" && parentSpot._ref == ^._id] | order(name asc){
      _id,
      "code": coalesce(code, _id),
      name,
      latitude,
      longitude,
      depthRange,
      mapLink,
      "structures": structure[]->${REF},
      "approaches": approach[]->${REF}
    },
    "linkedVideos": *[_type == "video" && references(^._id)] | order(videoFilmDate desc)[0...12]${VIDEO_CARD},
    "descriptionText": pt::text(coalesce(spotCard, intro, captMikeNotes, historicalAnalysis))
  }
`)

/**
 * Every spot with coordinates: the candidates for a spot page's nearby markers
 * (v2 `nearbySpots` is display text; the front end computes nearby spots from
 * latitude and longitude, as the schema describes).
 */
export const spotCoordsQuery = defineQuery(/* groq */ `
  *[_type == "spot" && ${ROUTABLE} && defined(latitude) && defined(longitude)]{
    _id,
    "code": coalesce(code, _id),
    name,
    "slug": slug.current,
    latitude,
    longitude
  }
`)

/** The /spots index: map markers + the filterable grid. */
export const spotsIndexQuery = defineQuery(/* groq */ `
  *[_type == "spot" && ${ROUTABLE}] | order(name asc){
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
    "structures": structure[]->name,
    "species": targetSpecies[]->name
  }
`)
