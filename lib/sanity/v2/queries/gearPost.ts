import { defineQuery } from 'next-sanity'

import { IDENTITY, LIST_FIELDS, REF, ROD_CARD, ROUTABLE, TAGS } from './fragments'

export const gearPostSlugsQuery = defineQuery(/* groq */ `
  *[_type == "gearPost" && ${ROUTABLE}].slug.current
`)

/** /gear/[slug] serves gear posts and lure/gear categories (slugs do not collide). */
export const gearMetaQuery = defineQuery(/* groq */ `
  *[_type in ["gearPost", "lureGearCategory"] && slug.current == $slug][0]{
    _type,
    name,
    metaTitle,
    metaDescription,
    "excerpt": pt::text(description)
  }
`)

export const gearPostBySlugQuery = defineQuery(/* groq */ `
  *[_type == "gearPost" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    family,
    metaTitle,
    metaDescription,
    progressBarUrl,
    partGraphics,
    description,
    "parent": parentPost->${REF},
    "children": *[_type == "gearPost" && parentPost._ref == ^._id] | order(name asc)${REF},
    "rods": pairedRods[]->${ROD_CARD},
    ${TAGS}
  }
`)

/** /gear: gear posts (by family) and the lure/gear categories. */
export const gearIndexQuery = defineQuery(/* groq */ `{
  "posts": *[_type == "gearPost" && ${ROUTABLE}] | order(family asc, name asc){
    ${LIST_FIELDS},
    family,
    metaDescription,
    "hasParent": defined(parentPost)
  },
  "categories": *[_type == "lureGearCategory" && ${ROUTABLE}] | order(code asc){ ${LIST_FIELDS} },
  "rods": *[_type == "rod" && ${ROUTABLE}] | order(name asc){ ${LIST_FIELDS}, moniker }
}`)
