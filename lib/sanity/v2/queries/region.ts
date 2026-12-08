import { defineQuery } from 'next-sanity'

import { LIST_CARD, ROUTABLE, TAXON_DETAIL, REF } from './fragments'

export const regionSlugsQuery = defineQuery(/* groq */ `
  *[_type == "region" && ${ROUTABLE}].slug.current
`)

export const regionMetaQuery = defineQuery(/* groq */ `
  *[_type == "region" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const regionBySlugQuery = defineQuery(/* groq */ `
  *[_type == "region" && slug.current == $slug && ${ROUTABLE}][0]{
    ${TAXON_DETAIL},
    level,
    status,
    "regionType": type,
    "zones": zone[]->${REF},
    "macroRegions": macroRegion[]->${REF},
    "states": state[]->${REF},
    "microSeasons": microSeason[]->${REF}
  }
`)

export const regionIndexQuery = defineQuery(/* groq */ `
  *[_type == "region" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
