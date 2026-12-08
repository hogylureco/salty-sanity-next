import { defineQuery } from 'next-sanity'

import { HOSTED_APPROACHES, HREF, IDENTITY, LIST_FIELDS, ROUTABLE, SECTIONS, TAGS } from './fragments'

export const systemArticleSlugsQuery = defineQuery(/* groq */ `
  *[_type == "systemArticle" && ${ROUTABLE}].slug.current
`)

export const systemArticleMetaQuery = defineQuery(/* groq */ `
  *[_type == "systemArticle" && slug.current == $slug && ${ROUTABLE}][0]{ name, "excerpt": pt::text(description) }
`)

export const systemArticleBySlugQuery = defineQuery(/* groq */ `
  *[_type == "systemArticle" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    part,
    postNumber,
    progressBarUrl,
    partGraphics,
    description,
    ${SECTIONS},
    ${HOSTED_APPROACHES},
    ${TAGS},
    "siblings": *[_type == "systemArticle" && part == ^.part && _id != ^._id && ${ROUTABLE}] | order(postNumber asc, name asc){
      _id,
      name,
      pageType,
      "href": ${HREF}
    }
  }
`)

/** /system: every article, grouped by part in the page. */
export const systemArticlesIndexQuery = defineQuery(/* groq */ `
  *[_type == "systemArticle" && ${ROUTABLE}] | order(part asc, postNumber asc, name asc){
    ${LIST_FIELDS},
    part,
    postNumber,
    progressBarUrl,
    "sectionCount": count(sections)
  }
`)
