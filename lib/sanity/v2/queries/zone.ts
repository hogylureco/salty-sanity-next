import { defineQuery } from 'next-sanity'

import { LIST_CARD, ROUTABLE, TAXON_DETAIL } from './fragments'

export const zoneSlugsQuery = defineQuery(/* groq */ `
  *[_type == "zone" && ${ROUTABLE}].slug.current
`)

export const zoneMetaQuery = defineQuery(/* groq */ `
  *[_type == "zone" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const zoneBySlugQuery = defineQuery(/* groq */ `
  *[_type == "zone" && slug.current == $slug && ${ROUTABLE}][0]{
    ${TAXON_DETAIL}
  }
`)

export const zoneIndexQuery = defineQuery(/* groq */ `
  *[_type == "zone" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
