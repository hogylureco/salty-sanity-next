import { defineQuery } from 'next-sanity'

import { LIST_CARD, ROUTABLE, TAXON_DETAIL } from './fragments'

export const baitfishSlugsQuery = defineQuery(/* groq */ `
  *[_type == "baitfish" && ${ROUTABLE}].slug.current
`)

export const baitfishMetaQuery = defineQuery(/* groq */ `
  *[_type == "baitfish" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const baitfishBySlugQuery = defineQuery(/* groq */ `
  *[_type == "baitfish" && slug.current == $slug && ${ROUTABLE}][0]{
    ${TAXON_DETAIL}
  }
`)

export const baitfishIndexQuery = defineQuery(/* groq */ `
  *[_type == "baitfish" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
