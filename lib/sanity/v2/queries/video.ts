import { defineQuery } from 'next-sanity'

import { IDENTITY, ROUTABLE, SPOT_PIN, TAG_CARDS, TAGS } from './fragments'

export const videoSlugsQuery = defineQuery(/* groq */ `
  *[_type == "video" && ${ROUTABLE}].slug.current
`)

export const videoMetaQuery = defineQuery(/* groq */ `
  *[_type == "video" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const videoBySlugQuery = defineQuery(/* groq */ `
  *[_type == "video" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    watchURL,
    videoID,
    youtubeTitle,
    videoFilmDate,
    videoCategory,
    sctvEpisode,
    hosts,
    boat,
    lureCatalogPrimary,
    description,
    "descriptionText": pt::text(description),
    ${TAGS},
    ${TAG_CARDS},
    // Spots that list this video (spot.relatedVideos) — the reverse of the
    // video's own related-spot refs; merged with them on the page.
    "linkedSpots": *[_type == "spot" && references(^._id) && ${ROUTABLE}] | order(name asc)${SPOT_PIN}
  }
`)

/** /videos: cards + facet names for the filterable grid. */
export const videosIndexQuery = defineQuery(/* groq */ `
  *[_type == "video" && ${ROUTABLE}] | order(videoFilmDate desc){
    _id,
    name,
    "slug": slug.current,
    videoID,
    watchURL,
    videoFilmDate,
    videoCategory,
    "region": region[0]->{ name, "slug": slug.current },
    "species": targetSpecies[]->name,
    "gearCategories": lureGearCategory[]->name,
    "techniques": techniqueRetrieve[]->name,
    "structures": structure[]->name,
    "seasons": season[]->name
  }
`)
