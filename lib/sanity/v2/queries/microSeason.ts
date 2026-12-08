import { defineQuery } from 'next-sanity'

import { HREF, IDENTITY, LIST_FIELDS, REF, ROUTABLE, SPOT_CARD, TAGS } from './fragments'

/** Slugs contain "/" (e.g. "spring-tog/buzzards-bay"); the route is a catch-all. */
export const microSeasonSlugsQuery = defineQuery(/* groq */ `
  *[_type == "microSeason" && ${ROUTABLE}].slug.current
`)

export const microSeasonMetaQuery = defineQuery(/* groq */ `
  *[_type == "microSeason" && slug.current == $slug && ${ROUTABLE}][0]{
    name,
    subtitle,
    "excerpt": pt::text(description)
  }
`)

const MONTH_DAY = /* groq */ `{ month, day }`

export const microSeasonBySlugQuery = defineQuery(/* groq */ `
  *[_type == "microSeason" && slug.current == $slug && ${ROUTABLE}][0]{
    ${IDENTITY},
    subtitle,
    "startDate": startDate${MONTH_DAY},
    "endDate": endDate${MONTH_DAY},
    "peakStartDate": peakStartDate${MONTH_DAY},
    "peakEndDate": peakEndDate${MONTH_DAY},
    triggerType,
    triggerDetail,
    skillScore,
    imageURL,
    relatedSubSpots,
    description,
    "parent": parentMicroSeason->${REF},
    "children": *[_type == "microSeason" && parentMicroSeason._ref == ^._id && ${ROUTABLE}] | order(name asc){
      _id,
      "code": coalesce(code, _id),
      name,
      subtitle,
      imageURL,
      "href": ${HREF}
    },
    "loops": relatedLoops[]->${SPOT_CARD},
    ${TAGS}
  }
`)

/** The /micro-seasons index: top-level seasons (no parent) with their children. */
export const microSeasonsIndexQuery = defineQuery(/* groq */ `
  *[_type == "microSeason" && ${ROUTABLE} && !defined(parentMicroSeason)] | order(code asc){
    ${LIST_FIELDS},
    subtitle,
    triggerType,
    "children": *[_type == "microSeason" && parentMicroSeason._ref == ^._id && ${ROUTABLE}] | order(name asc){
      _id,
      name,
      "href": ${HREF}
    }
  }
`)
