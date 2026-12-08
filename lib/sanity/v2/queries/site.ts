import { defineQuery } from 'next-sanity'

import { HREF, ROUTABLE, SPOT_FIELDS, VIDEO_FIELDS } from './fragments'

/** Route types with a page (mirrors the HREF select). */
const PAGE_TYPES = /* groq */ `[
  "spot", "microSeason", "systemArticle", "structure", "approach", "techniqueRetrieve",
  "gearPost", "lureGearCategory", "rod", "parentLure", "lureCatalog", "speciesPost",
  "targetSpecies", "baitfish", "blogPost", "ecPost", "video", "report", "region",
  "zone", "season"
]`

/** Home: the season's videos, spots and guides, matched on target-species slug. */
export const homeQuery = defineQuery(/* groq */ `{
  "videos": *[_type == "video" && ${ROUTABLE} && count((targetSpecies[]->slug.current)[@ in $speciesSlugs]) > 0]
    | order(videoFilmDate desc)[0...24]{
      ${VIDEO_FIELDS},
      "speciesSlugs": (targetSpecies[]->slug.current)[@ in $speciesSlugs]
    },
  "spots": *[_type == "spot" && ${ROUTABLE} && pageType == "fs - Featured Spot" && count((targetSpecies[]->slug.current)[@ in $speciesSlugs]) > 0]
    | order(name asc)[0...24]{
      ${SPOT_FIELDS},
      "speciesSlugs": (targetSpecies[]->slug.current)[@ in $speciesSlugs]
    },
  "howTos": *[_type == "speciesPost" && ${ROUTABLE} && count((targetSpecies[]->slug.current)[@ in $speciesSlugs]) > 0]
    | order(name asc)[0...24]{
      _id,
      name,
      "slug": slug.current,
      "excerpt": pt::text(description),
      "speciesSlugs": (targetSpecies[]->slug.current)[@ in $speciesSlugs]
    }
}`)

/** Every page the site serves, for the sitemap. */
export const sitemapQuery = defineQuery(/* groq */ `
  *[_type in ${PAGE_TYPES} && ${ROUTABLE}]{
    "href": ${HREF},
    _updatedAt
  }
`)

/** Search corpus: one row per page with its flattened text. */
export const searchIndexQuery = defineQuery(/* groq */ `
  *[_type in ${PAGE_TYPES} && ${ROUTABLE}]{
    _id,
    _type,
    name,
    "href": ${HREF},
    "regionName": region[0]->name,
    "body": array::join(array::compact([
      pt::text(description),
      pt::text(spotCard), pt::text(intro), pt::text(captMikeNotes),
      pt::text(historicalAnalysis), pt::text(environmentalFactors),
      pt::text(observationalFactors), pt::text(structureApproach),
      pt::text(gearTechnique), pt::text(QAcaptMike),
      structureNotes, approachNotes, gearTechniqueText,
      subtitle, triggerDetail, metaDescription, catalogField
    ]), " ")
  }
`)
