import { defineQuery } from 'next-sanity'

import { IDENTITY, LIST_FIELDS, ROUTABLE, TAGS } from './fragments'

export const reportSlugsQuery = defineQuery(/* groq */ `
  *[_type == "report" && ${ROUTABLE}].slug.current
`)

export const reportMetaQuery = defineQuery(/* groq */ `
  *[_type == "report" && slug.current == $slug && ${ROUTABLE}][0]{ name, displayName, "excerpt": pt::text(description) }
`)

export const reportBySlugQuery = defineQuery(/* groq */ `
  *[_type == "report" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    displayName,
    imageURL,
    reportDate,
    forecastEndDate,
    description,
    ${TAGS}
  }
`)

export const reportsIndexQuery = defineQuery(/* groq */ `
  *[_type == "report" && ${ROUTABLE}] | order(reportDate desc, name asc){
    ${LIST_FIELDS},
    displayName,
    reportDate,
    forecastEndDate
  }
`)
