import { defineQuery } from 'next-sanity'

import { LIST_CARD, ROUTABLE, TAXON_DETAIL } from './fragments'

export const targetSpeciesSlugsQuery = defineQuery(/* groq */ `
  *[_type == "targetSpecies" && ${ROUTABLE}].slug.current
`)

export const targetSpeciesMetaQuery = defineQuery(/* groq */ `
  *[_type == "targetSpecies" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const targetSpeciesBySlugQuery = defineQuery(/* groq */ `
  *[_type == "targetSpecies" && slug.current == $slug && ${ROUTABLE}][0]{
    ${TAXON_DETAIL}
  }
`)

export const targetSpeciesIndexQuery = defineQuery(/* groq */ `
  *[_type == "targetSpecies" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
