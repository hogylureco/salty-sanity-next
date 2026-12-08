import { defineQuery } from 'next-sanity'

import { IDENTITY, LIST_CARD, ROUTABLE, TAGS } from './fragments'

export const blogPostSlugsQuery = defineQuery(/* groq */ `
  *[_type == "blogPost" && ${ROUTABLE}].slug.current
`)

export const blogPostMetaQuery = defineQuery(/* groq */ `
  *[_type == "blogPost" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const blogPostBySlugQuery = defineQuery(/* groq */ `
  *[_type == "blogPost" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    description,
    ${TAGS}
  }
`)

export const blogPostsIndexQuery = defineQuery(/* groq */ `
  *[_type == "blogPost" && ${ROUTABLE}] | order(pageType asc, name asc)${LIST_CARD}
`)
