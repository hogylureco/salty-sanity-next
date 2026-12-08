import { defineQuery } from 'next-sanity'

import { IDENTITY, LIST_CARD, LURE_CARD, REF, ROUTABLE } from './fragments'

export const rodSlugsQuery = defineQuery(/* groq */ `
  *[_type == "rod" && ${ROUTABLE}].slug.current
`)

export const rodMetaQuery = defineQuery(/* groq */ `
  *[_type == "rod" && slug.current == $slug && ${ROUTABLE}][0]{ name, moniker, "excerpt": pt::text(description) }
`)

export const rodBySlugQuery = defineQuery(/* groq */ `
  *[_type == "rod" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    mpn,
    moniker,
    rodZone,
    rodPlatform,
    powerInshore,
    powerOffshore,
    action,
    length,
    lureRange,
    sweetSpot,
    methods,
    productUrl,
    status,
    "images": [image1, image2, image3, image4],
    description,
    "rodPost": rodPost->${REF},
    "targetSpecies": targetSpecies[]->${REF},
    "lures": *[_type == "lureCatalog" && ^._id in pairedRod[]._ref] | order(name asc)${LURE_CARD},
    "approaches": *[_type == "approach" && ^._id in approachRod[]._ref] | order(code asc)${REF}
  }
`)

export const rodsIndexQuery = defineQuery(/* groq */ `
  *[_type == "rod" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
