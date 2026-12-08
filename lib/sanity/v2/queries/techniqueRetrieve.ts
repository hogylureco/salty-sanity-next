import { defineQuery } from 'next-sanity'

import { IDENTITY, LIST_CARD, REF, ROUTABLE, TAGS } from './fragments'

export const techniqueSlugsQuery = defineQuery(/* groq */ `
  *[_type == "techniqueRetrieve" && ${ROUTABLE}].slug.current
`)

export const techniqueMetaQuery = defineQuery(/* groq */ `
  *[_type == "techniqueRetrieve" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const techniqueBySlugQuery = defineQuery(/* groq */ `
  *[_type == "techniqueRetrieve" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    featuredDiagramUrl,
    featuredDiagramCaption,
    description,
    "parent": parentCode->${REF},
    "children": *[_type == "techniqueRetrieve" && parentCode._ref == ^._id] | order(code asc)${REF},
    ${TAGS}
  }
`)

export const techniquesIndexQuery = defineQuery(/* groq */ `
  *[_type == "techniqueRetrieve" && ${ROUTABLE}] | order(code asc)${LIST_CARD}
`)
