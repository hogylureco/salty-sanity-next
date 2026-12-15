import { defineQuery } from 'next-sanity'

import { HREF, HUB_LISTS, IDENTITY, LIST_CARD, ROUTABLE } from './fragments'

export const targetSpeciesSlugsQuery = defineQuery(/* groq */ `
  *[_type == "targetSpecies" && ${ROUTABLE}].slug.current
`)

export const targetSpeciesMetaQuery = defineQuery(/* groq */ `
  *[_type == "targetSpecies" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

/**
 * A species and everything tagged with it (the hub lists), plus the regions
 * its spots sit in, each with how many of this species' spots it holds.
 */
export const targetSpeciesBySlugQuery = defineQuery(/* groq */ `
  *[_type == "targetSpecies" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    scientificName,
    description,
    ${HUB_LISTS},
    "regions": *[_type == "region" && ${ROUTABLE} && count(*[_type == "spot" && ${ROUTABLE} && references(^._id) && references(^.^._id)]) > 0] | order(name asc){
      _id,
      name,
      "code": coalesce(code, _id),
      "href": ${HREF},
      "spotCount": count(*[_type == "spot" && ${ROUTABLE} && references(^._id) && references(^.^._id)]),
      "image": *[_type == "microSeason" && references(^._id) && references(^.^._id) && defined(imageURL)] | order(code asc)[0].imageURL,
      "regionImage": *[_type == "microSeason" && references(^._id) && defined(imageURL)] | order(code asc)[0].imageURL,
      "videoID": *[_type == "video" && references(^._id) && defined(videoID)] | order(videoFilmDate desc)[0].videoID
    }
  }
`)

export const targetSpeciesIndexQuery = defineQuery(/* groq */ `
  *[_type == "targetSpecies" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
