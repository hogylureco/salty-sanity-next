import { defineQuery } from 'next-sanity'

import { IDENTITY, LIST_CARD, ROD_CARD, ROUTABLE, TAGS } from './fragments'

export const lureSlugsQuery = defineQuery(/* groq */ `
  *[_type == "lureCatalog" && ${ROUTABLE}].slug.current
`)

export const lureMetaQuery = defineQuery(/* groq */ `
  *[_type == "lureCatalog" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": coalesce(pt::text(description), catalogField) }
`)

export const lureBySlugQuery = defineQuery(/* groq */ `
  *[_type == "lureCatalog" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    mpn,
    upc,
    weight,
    minDepth,
    maxDepth,
    imageURL,
    websiteLink,
    catalogField,
    catalogFieldAlso,
    catalogStatus,
    description,
    "rods": pairedRod[]->${ROD_CARD},
    ${TAGS}
  }
`)

export const luresIndexQuery = defineQuery(/* groq */ `
  *[_type == "lureCatalog" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
