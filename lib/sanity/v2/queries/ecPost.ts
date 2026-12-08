import { defineQuery } from 'next-sanity'

import { IDENTITY, LIST_CARD, ROUTABLE, TAGS } from './fragments'

export const ecPostSlugsQuery = defineQuery(/* groq */ `
  *[_type == "ecPost" && ${ROUTABLE}].slug.current
`)

export const ecPostMetaQuery = defineQuery(/* groq */ `
  *[_type == "ecPost" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const ecPostBySlugQuery = defineQuery(/* groq */ `
  *[_type == "ecPost" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    description,
    ${TAGS}
  }
`)

export const ecPostsIndexQuery = defineQuery(/* groq */ `
  *[_type == "ecPost" && ${ROUTABLE}] | order(name asc)${LIST_CARD}
`)
