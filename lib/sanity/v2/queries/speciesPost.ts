import { defineQuery } from 'next-sanity'

import { IDENTITY, REF, ROD_CARD, ROUTABLE, TAGS } from './fragments'

export const speciesPostSlugsQuery = defineQuery(/* groq */ `
  *[_type == "speciesPost" && ${ROUTABLE}].slug.current
`)

export const speciesPostMetaQuery = defineQuery(/* groq */ `
  *[_type == "speciesPost" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const speciesPostBySlugQuery = defineQuery(/* groq */ `
  *[_type == "speciesPost" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    speciesStack,
    challenges,
    description,
    "rods": rods[]->${ROD_CARD},
    "conservation": conservation[]->${REF},
    ${TAGS}
  }
`)

/** /species: every species post, with species + baitfish facets for the grid. */
export const speciesPostsIndexQuery = defineQuery(/* groq */ `
  *[_type == "speciesPost" && ${ROUTABLE}] | order(name asc){
    _id,
    name,
    "slug": slug.current,
    pageType,
    speciesStack,
    "excerpt": pt::text(description),
    "species": targetSpecies[]->{ name, "slug": slug.current },
    "baitfish": baitfish[]->{ name, "slug": slug.current }
  }
`)
