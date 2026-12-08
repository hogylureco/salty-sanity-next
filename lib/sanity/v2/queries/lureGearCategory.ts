import { defineQuery } from 'next-sanity'

import { IDENTITY, LIST_CARD, LURE_CARD, ROUTABLE, TAGS } from './fragments'

export const lureGearCategorySlugsQuery = defineQuery(/* groq */ `
  *[_type == "lureGearCategory" && ${ROUTABLE}].slug.current
`)

export const lureGearCategoryBySlugQuery = defineQuery(/* groq */ `
  *[_type == "lureGearCategory" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    imageURL,
    websiteLink,
    description,
    ${TAGS},
    "products": *[_type == "lureCatalog" && references(^._id)] | order(name asc)[0...60]${LURE_CARD}
  }
`)

export const lureGearCategoriesIndexQuery = defineQuery(/* groq */ `
  *[_type == "lureGearCategory" && ${ROUTABLE}] | order(code asc)${LIST_CARD}
`)
