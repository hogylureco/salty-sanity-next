import { defineQuery } from 'next-sanity'

import { LIST_CARD, ROUTABLE, TAXON_DETAIL } from './fragments'

export const seasonSlugsQuery = defineQuery(/* groq */ `
  *[_type == "season" && ${ROUTABLE}].slug.current
`)

export const seasonMetaQuery = defineQuery(/* groq */ `
  *[_type == "season" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const seasonBySlugQuery = defineQuery(/* groq */ `
  *[_type == "season" && slug.current == $slug && ${ROUTABLE}][0]{
    ${TAXON_DETAIL}
  }
`)

export const seasonIndexQuery = defineQuery(/* groq */ `
  *[_type == "season" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
