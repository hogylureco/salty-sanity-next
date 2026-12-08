import { defineQuery } from 'next-sanity'

import { HOSTED_APPROACHES, HREF, IDENTITY, LIST_CARD, REF, ROUTABLE, SECTIONS, TAGS } from './fragments'

export const structureSlugsQuery = defineQuery(/* groq */ `
  *[_type == "structure" && ${ROUTABLE}].slug.current
`)

export const structureMetaQuery = defineQuery(/* groq */ `
  *[_type == "structure" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const structureBySlugQuery = defineQuery(/* groq */ `
  *[_type == "structure" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    featuredDiagramUrl,
    featuredDiagramCaption,
    progressBarUrl,
    partGraphics,
    p4Post,
    description,
    ${SECTIONS},
    "parent": parentCode->${REF},
    "children": *[_type == "structure" && parentCode._ref == ^._id] | order(code asc)${REF},
    ${HOSTED_APPROACHES},
    ${TAGS}
  }
`)

export const structuresIndexQuery = defineQuery(/* groq */ `
  *[_type == "structure" && ${ROUTABLE}] | order(code asc)${LIST_CARD}
`)
