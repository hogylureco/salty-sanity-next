import { defineQuery } from 'next-sanity'

import { IDENTITY, LIST_CARD, LURE_CARD, ROUTABLE, TAGS } from './fragments'

export const parentLureSlugsQuery = defineQuery(/* groq */ `
  *[_type == "parentLure" && ${ROUTABLE}].slug.current
`)

export const parentLureMetaQuery = defineQuery(/* groq */ `
  *[_type == "parentLure" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const parentLureBySlugQuery = defineQuery(/* groq */ `
  *[_type == "parentLure" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    lParentURL,
    imageURL,
    websiteLink,
    description,
    ${TAGS},
    "variants": *[_type == "lureCatalog" && ^._id in parentLure[]._ref] | order(name asc)${LURE_CARD}
  }
`)

export const parentLuresIndexQuery = defineQuery(/* groq */ `
  *[_type == "parentLure" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
