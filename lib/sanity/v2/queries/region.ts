import { defineQuery } from 'next-sanity'

import { HREF, HUB_LISTS, IDENTITY, LIST_CARD, REF, ROUTABLE } from './fragments'

export const regionSlugsQuery = defineQuery(/* groq */ `
  *[_type == "region" && ${ROUTABLE}].slug.current
`)

export const regionMetaQuery = defineQuery(/* groq */ `
  *[_type == "region" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

/**
 * A region and everything tagged with it, each list carrying the facet values
 * its filter grid needs (names, not refs). Spots carry coordinates for the
 * chart and the card thumbnails; posts their first body figure as a card image.
 */
export const regionBySlugQuery = defineQuery(/* groq */ `
  *[_type == "region" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    description,
    "states": state[]->${REF},
    "macroRegions": macroRegion[]->${REF},
    "otherRegions": *[_type == "region" && ${ROUTABLE} && _id != ^._id]{
      _id,
      name,
      "code": coalesce(code, _id),
      "href": ${HREF},
      "spotCount": count(*[_type == "spot" && references(^._id) && defined(latitude) && defined(longitude)]),
      "lat": math::avg(*[_type == "spot" && references(^._id) && defined(latitude)].latitude),
      "lng": math::avg(*[_type == "spot" && references(^._id) && defined(longitude)].longitude),
      "image": *[_type == "microSeason" && references(^._id) && defined(imageURL)] | order(code asc)[0].imageURL,
      "videoID": *[_type == "video" && references(^._id) && defined(videoID)] | order(videoFilmDate desc)[0].videoID
    },
    ${HUB_LISTS}
  }
`)

export const regionIndexQuery = defineQuery(/* groq */ `
  *[_type == "region" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
