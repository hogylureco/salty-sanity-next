import { defineQuery } from 'next-sanity'

import { HREF, IDENTITY, LIST_CARD, REF, ROD_CARD, ROUTABLE, TAGS } from './fragments'

export const approachSlugsQuery = defineQuery(/* groq */ `
  *[_type == "approach" && ${ROUTABLE}].slug.current
`)

export const approachMetaQuery = defineQuery(/* groq */ `
  *[_type == "approach" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const approachBySlugQuery = defineQuery(/* groq */ `
  *[_type == "approach" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    featuredDiagramUrl,
    featuredDiagramCaption,
    progressBarUrl,
    partGraphics,
    p4Post,
    description,
    hostAnchor,
    "host": hostPost->{
      _type,
      name,
      "href": ${HREF} + select(defined(^.hostAnchor) && ^.hostAnchor != "" => "#" + ^.hostAnchor, "")
    },
    "parent": parentCode->${REF},
    "children": *[_type == "approach" && parentCode._ref == ^._id] | order(code asc)${REF},
    "rods": approachRod[]->${ROD_CARD},
    ${TAGS}
  }
`)

export const approachesIndexQuery = defineQuery(/* groq */ `
  *[_type == "approach" && ${ROUTABLE}] | order(code asc)${LIST_CARD}
`)
