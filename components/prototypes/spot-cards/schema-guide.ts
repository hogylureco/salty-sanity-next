/**
 * What each block of the card layout needs from Sanity.
 *
 * "Today" is the deployed v2 schema (sanity/v2/deployed-schema.json) and the
 * West End documents in the v2 dataset, drafts perspective, read 2026-12-29.
 * Everything marked `new` or `change` is a proposal; nothing here is deployed.
 */

export type Status = 'ready' | 'change' | 'new' | 'none'

export const STATUS: Record<Status, { label: string; help: string }> = {
  new: { label: 'New', help: 'No field holds this today. Add one.' },
  change: { label: 'Change', help: 'A field exists, but its shape or content does not fit this design.' },
  ready: { label: 'Ready', help: 'An existing field covers it as is.' },
  none: { label: 'No schema', help: 'Computed, live data, or the same copy on every spot. Keep it in code.' },
}

export type GuidePart = { what: string; status: Status; field: string; note?: string }

export type GuideEntry = {
  id: string
  title: string
  status: Status
  /** Short text on the page tag. */
  field: string
  summary: string
  parts: GuidePart[]
  code?: string
  migrate?: string
  decide?: string
}

export const GUIDE: GuideEntry[] = [
  {
    id: 'hero',
    title: 'Page header',
    status: 'change',
    field: '+ lede',
    summary: 'Almost everything here already exists. The intro sentence does not.',
    parts: [
      { what: 'Name, region, spot type', status: 'ready', field: 'spot.name, region[], pageType' },
      { what: 'Intro sentence', status: 'new', field: 'spot.lede (text)', note: 'spotCard is the closest field, but it is rich text and empty on all 488 spots. Repurposing it is the alternative.' },
      { what: 'Sub-spot line', status: 'change', field: 'subSpot.shortName (string)', note: 'The names come from the subSpot documents, but the full names are too long for this line.' },
      { what: 'Species and platform chips', status: 'ready', field: 'spot.targetSpecies[], platform[]' },
      { what: '"May to Oct" chip', status: 'none', field: 'first and last month in opportunityIndex' },
    ],
    code: `defineField({
  name: 'lede',
  type: 'text',
  rows: 3,
  validation: (r) => r.max(280),
})`,
  },
  {
    id: 'deck',
    title: 'Map slider',
    status: 'new',
    field: 'mapSlides[]',
    summary: 'Four captioned maps in a set order. Today a spot has room for one chart URL.',
    parts: [
      { what: 'Map images, titles, captions', status: 'new', field: 'spot.mapSlides[]' },
      { what: '"1 of 4" counter', status: 'none', field: 'position in the array' },
      { what: 'Fallback when there are no slides', status: 'ready', field: 'spot.spotChartUrl, latitude, longitude', note: '81 of 488 spots have a chart URL. The rest can use the interactive map from the current page.' },
    ],
    code: `defineField({
  name: 'mapSlides',
  type: 'array',
  of: [{
    type: 'object',
    name: 'mapSlide',
    fields: [
      defineField({name: 'image', type: 'image'}),
      defineField({name: 'title', type: 'string'}),
      defineField({name: 'caption', type: 'text', rows: 2}),
    ],
  }],
})`,
    decide: 'Upload the maps to Sanity, or keep storing ImageKit URLs like the other image fields? Pick one before anyone loads 488 spots.',
  },
  {
    id: 'parts',
    title: 'Part headings',
    status: 'none',
    field: 'template copy',
    summary: 'The Salty System headings and the "What this part is" note read the same on every spot, so they belong in the template.',
    parts: [
      { what: 'Part number and title', status: 'none', field: 'constant in code' },
      { what: '"What this part is"', status: 'none', field: 'constant in code', note: 'If editors need to change it, use one shared settings document. Do not add it to each spot.' },
      { what: 'Hiding an empty part', status: 'none', field: 'show the heading only if one of its cards has content' },
    ],
  },
  {
    id: 'notes',
    title: 'Capt. Mike’s Notes',
    status: 'change',
    field: 'captMikeNotes + cardImages[]',
    summary: 'The field exists. On West End it also holds the Meta Block, Nearby Spots and Boat Ramps, which are separate cards here.',
    parts: [
      { what: 'Notes text', status: 'change', field: 'spot.captMikeNotes', note: 'Same field, but only the notes should stay in it.' },
      { what: 'Photo strip on this and most other cards', status: 'new', field: 'spot.cardImages[]', note: 'One optional list covers every card. Cards without an entry use a default photo from the template.' },
      { what: 'Green line under the title', status: 'none', field: 'constant per card type', note: 'These lines read the same way for any spot.' },
      { what: 'Closed-card preview', status: 'none', field: 'first paragraphs, cut by height' },
    ],
    code: `defineField({
  name: 'cardImages',
  description: 'Optional. Cards not listed use the default photo.',
  type: 'array',
  of: [{
    type: 'object',
    name: 'cardImage',
    fields: [
      defineField({
        name: 'card',
        type: 'string',
        options: {list: ['notes', 'location', 'fishy', 'subSpots',
          'tide', 'wind', 'weather', 'pressure', 'base',
          'tells', 'tidePlan', 'gear', 'qa', 'meta']},
      }),
      defineField({name: 'image', type: 'image', options: {hotspot: true}}),
    ],
  }],
})`,
    migrate: 'Move the three extra blocks out of captMikeNotes as their own fields are filled.',
  },
  {
    id: 'location',
    title: 'Location & Overview',
    status: 'new',
    field: 'locationOverview',
    summary: 'The text exists, but only as a heading inside Part 1 (historicalAnalysis). A card needs its own field.',
    parts: [
      { what: 'Body text', status: 'new', field: 'spot.locationOverview (rich text)' },
      { what: 'Today', status: 'change', field: 'spot.historicalAnalysis, under an h3', note: 'Splitting on heading text would break: spots word and level their headings differently. Monomoy Flats uses h3 where West End uses h4, and East End Jetty has other sections entirely.' },
    ],
    code: `// Same block config as captMikeNotes
defineField({name: 'locationOverview', type: 'array', of: bodyBlocks}),
defineField({name: 'whatMakesItFishy', type: 'array', of: bodyBlocks}),
defineField({name: 'weatherConsiderations', type: 'array', of: bodyBlocks}),
defineField({name: 'boatPressure', type: 'array', of: bodyBlocks}),`,
    migrate: 'Only 7 of 488 spots have Part 1 text, so splitting now is a small job. It grows with every spot written the old way.',
  },
  {
    id: 'fishy',
    title: 'What Makes This Spot Fishy',
    status: 'new',
    field: 'whatMakesItFishy',
    summary: 'Its own rich-text field. The tiles and the closed-card list both come from the headings.',
    parts: [
      { what: 'Reasons (heading and paragraph)', status: 'new', field: 'spot.whatMakesItFishy (rich text)', note: 'Rule for editors: one h4 per reason. Today this sits inside historicalAnalysis.' },
      { what: 'Closed-card list', status: 'none', field: 'the h4 headings' },
    ],
    migrate: 'Copy the matching blocks out of historicalAnalysis.',
  },
  {
    id: 'subs',
    title: 'Key Sub-Spots',
    status: 'change',
    field: 'subSpot + approachRole',
    summary: 'These are already documents with coordinates and depth. They lack the paragraph that makes the card useful.',
    parts: [
      { what: 'Name, code, coordinates, depth', status: 'ready', field: 'subSpot.name, code, latitude, longitude, depthRange' },
      { what: 'Structure', status: 'change', field: 'subSpot.structure[]', note: 'The field fits, the data does not: all six West End sub-spots list the same ten structures. The design shows one each.' },
      { what: 'Approach role', status: 'new', field: 'subSpot.approachRole (text)' },
      { what: 'Order and number', status: 'none', field: 'number at the end of the code (BB.WE.5)' },
      { what: 'Intro paragraph', status: 'new', field: 'spot.subSpotsIntro (text)' },
    ],
    code: `// on subSpot
defineField({name: 'shortName', type: 'string'}),
defineField({name: 'approachRole', type: 'text', rows: 4}),`,
    migrate: 'Only 21 sub-spot documents exist, and some belong to approach pages rather than parent spots. Most spots will need sub-spots created before this card shows.',
  },
  {
    id: 'opp',
    title: 'Seasonal Opportunity Index',
    status: 'new',
    field: 'opportunityIndex[]',
    summary: 'The heat map needs numbers it can color. Today the scores are text in a rich-text table.',
    parts: [
      { what: 'Species and method', status: 'new', field: 'opportunityIndex[].species[], method', note: 'References to targetSpecies and method.' },
      { what: 'Scores, 0 to 5 by month', status: 'new', field: 'opportunityIndex[].scores' },
      { what: 'Approach link', status: 'new', field: 'opportunityIndex[].approachSpot', note: 'Reference to the fx Approach spot.' },
      { what: 'Peak notes', status: 'new', field: 'opportunityIndex[].note' },
      { what: 'Color scale and key', status: 'none', field: 'constant in code' },
    ],
    code: `defineType({
  name: 'opportunityRow',
  type: 'object',
  fields: [
    defineField({name: 'species', type: 'array',
      of: [{type: 'reference', to: [{type: 'targetSpecies'}]}]}),
    defineField({name: 'method', type: 'reference', to: [{type: 'method'}]}),
    defineField({name: 'methodDetail', type: 'string'}),
    defineField({name: 'approachSpot', type: 'reference', to: [{type: 'spot'}]}),
    defineField({name: 'scores', type: 'object',
      fields: MONTHS.map((m) => defineField({
        name: m, // jan … dec
        type: 'number',
        validation: (r) => r.integer().min(0).max(5),
      }))}),
    defineField({name: 'note', type: 'text', rows: 3}),
  ],
})`,
    migrate: 'The table can be read by script on spots that already have one.',
  },
  {
    id: 'timing',
    title: 'Seasonal Timing & Bait Presence',
    status: 'new',
    field: 'monthlyTiming[]',
    summary: 'The dots were read out of prose by hand. To draw them for every spot, someone has to store the levels.',
    parts: [
      { what: 'Target and bait dots', status: 'new', field: 'monthlyTiming[].targets[], bait[]', note: 'Each is a reference plus a level: in, or arriving/thinning.' },
      { what: 'Bait, target and tactics notes', status: 'new', field: 'monthlyTiming[].baitNote, targetNote, tactics', note: 'Today these are month headings inside historicalAnalysis.' },
      { what: 'Species and bait lists', status: 'ready', field: 'spot.targetSpecies[], baitfish[]', note: 'They say what is here, not when.' },
    ],
    code: `defineType({
  name: 'monthTiming',
  type: 'object',
  fields: [
    defineField({name: 'month', type: 'number',
      validation: (r) => r.required().integer().min(1).max(12)}),
    defineField({name: 'targets', type: 'array', of: [{type: 'speciesLevel'}]}),
    defineField({name: 'bait', type: 'array', of: [{type: 'baitLevel'}]}),
    defineField({name: 'baitNote', type: 'text', rows: 2}),
    defineField({name: 'targetNote', type: 'text', rows: 2}),
    defineField({name: 'tactics', type: 'text', rows: 2}),
  ],
})
// speciesLevel: {species: ref targetSpecies, level: 'in' | 'edge'}
// baitLevel:    {bait: ref baitfish,        level: 'in' | 'edge'}`,
    decide: 'Is the dot chart worth a level per species per month on every spot? Without it, this card can still ship as month notes only.',
  },
  {
    id: 'live',
    title: 'Right now (live conditions)',
    status: 'change',
    field: '+ marine zone, stations',
    summary: 'The readings are live and never go in Sanity. Sanity only says which stations to ask. This page shows sample data.',
    parts: [
      { what: 'Tide and current station', status: 'ready', field: 'spot.tideStationId, currentStationId', note: 'Filled on 421 and 441 of 488 spots. The West End tide station differs from this mock; see the overview.' },
      { what: 'Marine forecast and alerts', status: 'new', field: 'spot.marineZoneId (e.g. ANZ234)', note: 'Could sit on region instead, if every spot in a region shares a zone.' },
      { what: 'Observed wind and pressure', status: 'new', field: 'spot.observationStations[]', note: 'In order of preference, e.g. BUZM3, KFMH, KHYA.' },
      { what: 'Wave and sea-temperature point', status: 'new', field: 'spot.marinePoint (geopoint)', note: 'Only for spots whose own pin is too close to land for marine data.' },
      { what: 'Notes under each chart', status: 'none', field: 'shared copy in code', note: 'Generic advice from Capt. Mike, not about one spot.' },
      { what: 'Map images', status: 'none', field: 'live map service' },
    ],
    code: `defineField({name: 'marineZoneId', type: 'string',
  validation: (r) => r.regex(/^[A-Z]{3}\\d{3}$/)}),
defineField({name: 'observationStations', type: 'array',
  of: [{type: 'string'}]}),
defineField({name: 'marinePoint', type: 'geopoint'}),`,
  },
  {
    id: 'matrix',
    title: 'Where to fish now',
    status: 'new',
    field: 'windTideMatrix[]',
    summary: 'The biggest change. The picker ranks sub-spots by rating, so each of the 90 cells must store a rating and a note.',
    parts: [
      { what: '90 cells: 3 tides × 6 sub-spots × 5 winds', status: 'new', field: 'windTideMatrix[]', note: 'One entry per tide and sub-spot, with five wind cells in it. That is 18 entries for West End.' },
      { what: 'Sub-spot names', status: 'change', field: 'reference to subSpot', note: 'The doc matrix shortens names, so text would not match. References do.' },
      { what: 'Tide intro line', status: 'new', field: 'tideStages[].matrixIntro' },
      { what: 'Sea and drift line', status: 'new', field: 'seaAndDrift[]', note: 'Wind, ebb text, flood text.' },
      { what: 'Ranking', status: 'none', field: 'sorted by rating in code' },
      { what: 'Wind and tide filter tables', status: 'none', field: 'reuse windCalls[] and tideStages[]', note: 'The doc repeats those two tables word for word here.' },
      { what: 'Older wind text', status: 'change', field: 'spot.onshoreWind, offshoreWind', note: 'Filled on 349 spots. Show these when a spot has no matrix.' },
    ],
    code: `const cell = (name) => defineField({
  name,
  type: 'object',
  fields: [
    defineField({name: 'rating', type: 'string', options: {list: [
      'prime', 'workable', 'caution', 'poor', 'toRate']}}),
    defineField({name: 'note', type: 'text', rows: 2}),
  ],
})

defineType({
  name: 'windTideRow',
  type: 'object',
  fields: [
    defineField({name: 'tide', type: 'string',
      options: {list: ['outgoing', 'incoming', 'slack']}}),
    defineField({name: 'subSpot', type: 'reference', to: [{type: 'subSpot'}]}),
    cell('nw'), cell('sw'), cell('ne'), cell('se'), cell('calm'),
  ],
})`,
    migrate: 'Load by script from the source doc. Typing 90 cells per spot in Studio is not realistic, and a grid input would help with later edits.',
    decide: 'Which spots get a matrix? It depends on sub-spots, and only a few parents have them.',
  },
  {
    id: 'tide',
    title: 'Tide Strategy',
    status: 'new',
    field: 'tideStages[]',
    summary: 'The rating bars need a number per tide stage. Today this is a table and headings inside environmentalFactors.',
    parts: [
      { what: 'Rating bars', status: 'new', field: 'tideStages[].rating, ratingLabel' },
      { what: 'Table columns', status: 'new', field: 'tideStages[].current, why, primeWindow' },
      { what: 'Long text per stage', status: 'new', field: 'tideStages[].body (rich text)' },
    ],
    code: `defineType({
  name: 'tideStage',
  type: 'object',
  fields: [
    defineField({name: 'stage', type: 'string',
      options: {list: ['outgoing', 'incoming', 'slack']}}),
    defineField({name: 'rating', type: 'number',
      validation: (r) => r.integer().min(0).max(5)}),
    defineField({name: 'ratingLabel', type: 'string'}),
    defineField({name: 'current', type: 'text', rows: 2}),
    defineField({name: 'why', type: 'text', rows: 3}),
    defineField({name: 'primeWindow', type: 'text', rows: 2}),
    defineField({name: 'matrixIntro', type: 'text', rows: 3}),
    defineField({name: 'body', type: 'array', of: bodyBlocks}),
  ],
})`,
    decide: 'Shore spots use other stages: Monomoy Flats is written as High Water, Falling and Low Water. Widen the stage list before building.',
  },
  {
    id: 'wind',
    title: 'Wind Strategy',
    status: 'new',
    field: 'windCalls[]',
    summary: 'GO, CAUTION and NA drive the badges, so they need to be a fixed choice rather than words at the start of a sentence.',
    parts: [
      { what: 'Badge', status: 'new', field: 'windCalls[].call' },
      { what: 'Condition', status: 'new', field: 'windCalls[].condition', note: 'With directions[], minKt and maxKt, the page could also highlight the row that matches the wind right now.' },
      { what: 'Headline and routing notes', status: 'new', field: 'windCalls[].headline, notes' },
      { what: 'Optimal and problematic wind text', status: 'new', field: 'spot.windStrategy (rich text)', note: 'Today inside environmentalFactors.' },
    ],
    code: `defineType({
  name: 'windCall',
  type: 'object',
  fields: [
    defineField({name: 'condition', type: 'string'}),
    defineField({name: 'directions', type: 'array', of: [{type: 'string'}],
      options: {list: ['N','NE','E','SE','S','SW','W','NW']}}),
    defineField({name: 'minKt', type: 'number'}),
    defineField({name: 'maxKt', type: 'number'}),
    defineField({name: 'call', type: 'string',
      options: {list: ['go', 'caution', 'na']}}),
    defineField({name: 'headline', type: 'string'}),
    defineField({name: 'notes', type: 'text', rows: 3}),
  ],
})`,
  },
  {
    id: 'weather',
    title: 'Weather Considerations',
    status: 'new',
    field: 'weatherConsiderations',
    summary: 'Its own rich-text field, one h4 per consideration. Same pattern as What Makes This Spot Fishy.',
    parts: [
      { what: 'Considerations', status: 'new', field: 'spot.weatherConsiderations (rich text)', note: 'Today under an h3 in environmentalFactors.' },
      { what: 'Closed-card list', status: 'none', field: 'the h4 headings' },
    ],
  },
  {
    id: 'pressure',
    title: 'Boat Pressure Notes',
    status: 'new',
    field: 'boatPressure',
    summary: 'Its own rich-text field. It also changes part: today it is stored in Part 1, and the design shows it in Part 2.',
    parts: [{ what: 'Notes', status: 'new', field: 'spot.boatPressure (rich text)', note: 'Today under an h3 in historicalAnalysis.' }],
  },
  {
    id: 'base',
    title: 'Observation Factors (B.A.S.E.)',
    status: 'change',
    field: 'observationalFactors',
    summary: 'The existing field works once the lookup table moves out of it.',
    parts: [
      { what: 'Birds, Activity, Structure, Echoes', status: 'change', field: 'spot.observationalFactors', note: 'Keep the field and its h4 headings. Move only the overrides table.' },
      { what: 'Closed-card list', status: 'none', field: 'the h4 headings' },
    ],
  },
  {
    id: 'overrides',
    title: 'B.A.S.E. Overrides',
    status: 'new',
    field: 'observationTells[]',
    summary: 'Ten rows of see, means, do. As data, the lures can link to their own pages.',
    parts: [
      { what: 'What you see / what it means / notes', status: 'new', field: 'observationTells[].see, means, action' },
      { what: 'Lures named in the notes', status: 'new', field: 'observationTells[].lures[]', note: 'The doc writes them as codes (EPOIL, CGDW, PT). lureCatalog has 451 documents to reference.' },
    ],
    code: `defineType({
  name: 'observationTell',
  type: 'object',
  fields: [
    defineField({name: 'see', type: 'string'}),
    defineField({name: 'means', type: 'text', rows: 2}),
    defineField({name: 'action', type: 'text', rows: 3}),
    defineField({name: 'lures', type: 'array',
      of: [{type: 'reference', to: [{type: 'lureCatalog'}]}]}),
  ],
})`,
  },
  {
    id: 'structure',
    title: 'Structure & Approach',
    status: 'change',
    field: 'relatedFXSpots + approachSummary',
    summary: 'The five cards are the related fx Approach spots. The links exist; the short facts on each card do not.',
    parts: [
      { what: 'Intro text', status: 'change', field: 'spot.structureApproach', note: 'Field exists. On West End this text sits in historicalAnalysis instead.' },
      { what: 'Which cards, and their links', status: 'ready', field: 'spot.relatedFXSpots[]', note: 'All five are linked on West End. 62 spots have this filled.' },
      { what: 'Card title', status: 'ready', field: 'fx spot name', note: 'The template would drop the "West End:" prefix.' },
      { what: 'Card chart', status: 'ready', field: 'fx spot featuredImage', note: 'The field exists but is empty on all 488 spots.' },
      { what: 'Tagline, When, Where, First pick', status: 'new', field: 'fx spot approachSummary' },
    ],
    code: `// on spot, shown only for fx Approach pages
defineField({
  name: 'approachSummary',
  type: 'object',
  hidden: ({document}) => document?.pageType !== 'fx Approach',
  fields: [
    defineField({name: 'tagline', type: 'string'}),
    defineField({name: 'season', type: 'string'}),
    defineField({name: 'target', type: 'string'}),
    defineField({name: 'zoneDepth', type: 'string'}),
    defineField({name: 'forage', type: 'string'}),
    defineField({name: 'firstPick', type: 'lurePick'}),
    defineField({name: 'backup', type: 'lurePick'}),
    defineField({name: 'finesse', type: 'lurePick'}),
  ],
})`,
    migrate: 'Fill it on the fx spot once. The parent page, the comparison table and the fx page can all read it. There are 209 fx spots.',
  },
  {
    id: 'plates',
    title: 'Cheat sheet',
    status: 'change',
    field: 'structure.diagrams[]',
    summary: 'The diagrams belong to the structure and approach documents, so one upload serves every spot.',
    parts: [
      { what: 'Structure diagrams (two views each)', status: 'new', field: 'structure.diagrams[]', note: 'Of the eight structures here, only S100 and S200 have a bird’s-eye diagram in Sanity, inside their body text. None has a cross-section.' },
      { what: 'Approach plates', status: 'ready', field: 'approach.featuredDiagramUrl', note: 'All five shown here are already filled.' },
      { what: 'Which structures and approaches', status: 'ready', field: 'spot.structure[], approach[]' },
    ],
    code: `// on structure
defineField({
  name: 'diagrams',
  type: 'array',
  of: [{
    type: 'object',
    name: 'structureDiagram',
    fields: [
      defineField({name: 'view', type: 'string',
        options: {list: ['birdsEye', 'crossSection']}}),
      defineField({name: 'url', type: 'url'}),
      defineField({name: 'alt', type: 'text', rows: 2}),
    ],
  }],
})`,
  },
  {
    id: 'compare',
    title: 'The approaches side by side',
    status: 'none',
    field: 'from approachSummary',
    summary: 'No field of its own. It is a second view of the same data as the approach cards.',
    parts: [
      { what: 'Season, target, zone, forage, picks', status: 'none', field: 'relatedFXSpots[]->approachSummary', note: 'See Structure & Approach.' },
    ],
  },
  {
    id: 'plan',
    title: 'By Tide Planning',
    status: 'new',
    field: 'tidePlan[]',
    summary: 'A table inside structureApproach today. As rows, zones and approaches can become links.',
    parts: [
      { what: 'Tide stage and notes', status: 'new', field: 'tidePlan[].stage, notes', note: 'Free text. This table has eight stages, finer than the three in Tide Strategy.' },
      { what: 'Primary zone', status: 'new', field: 'tidePlan[].zone, subSpots[]' },
      { what: 'Method', status: 'new', field: 'tidePlan[].method, approachSpots[]' },
    ],
    code: `defineType({
  name: 'tidePlanRow',
  type: 'object',
  fields: [
    defineField({name: 'stage', type: 'string'}),
    defineField({name: 'zone', type: 'string'}),
    defineField({name: 'subSpots', type: 'array',
      of: [{type: 'reference', to: [{type: 'subSpot'}]}]}),
    defineField({name: 'method', type: 'string'}),
    defineField({name: 'approachSpots', type: 'array',
      of: [{type: 'reference', to: [{type: 'spot'}]}]}),
    defineField({name: 'notes', type: 'text', rows: 3}),
  ],
})`,
    decide: 'This card has no chart. Leaving it as a rich-text table is a fair way to cut scope.',
  },
  {
    id: 'gear',
    title: 'Master Gear Picks',
    status: 'new',
    field: 'gearPicks[]',
    summary: 'The spot already lists its lures, but not which one is for what. The table adds that.',
    parts: [
      { what: 'Target, method, structure, timing', status: 'new', field: 'gearPicks[]' },
      { what: 'Top picks', status: 'new', field: 'gearPicks[].picks[] (lurePick)', note: 'A lureCatalog reference plus size, color and a note. Same object as the picks in approachSummary.' },
      { what: 'Full lure list', status: 'ready', field: 'spot.lureCatalog[]' },
      { what: 'Intro paragraph', status: 'ready', field: 'spot.gearTechnique', note: 'Keep the intro there and move the table out.' },
    ],
    code: `defineType({
  name: 'lurePick',
  type: 'object',
  fields: [
    defineField({name: 'lure', type: 'reference', to: [{type: 'lureCatalog'}]}),
    defineField({name: 'label', type: 'string',
      description: 'Used when there is no catalog entry.'}),
    defineField({name: 'sizeColor', type: 'string'}),
    defineField({name: 'note', type: 'string'}),
  ],
})

defineType({
  name: 'gearPick',
  type: 'object',
  fields: [
    defineField({name: 'target', type: 'string'}),
    defineField({name: 'method', type: 'string'}),
    defineField({name: 'structure', type: 'string'}),
    defineField({name: 'timing', type: 'string'}),
    defineField({name: 'picks', type: 'array', of: [{type: 'lurePick'}]}),
  ],
})`,
  },
  {
    id: 'videos',
    title: 'Videos',
    status: 'ready',
    field: 'relatedVideos[]',
    summary: 'No change. Ten videos already point at West End, which matches "See all 10".',
    parts: [
      { what: 'Four featured videos', status: 'ready', field: 'spot.relatedVideos[]', note: 'The array order decides which four show.' },
      { what: 'Everything else', status: 'ready', field: 'video documents that reference the spot' },
      { what: 'Thumbnail', status: 'none', field: 'from video.videoID' },
    ],
  },
  {
    id: 'qa',
    title: 'Q&A with Capt. Mike',
    status: 'change',
    field: 'QAcaptMike → faq[]',
    summary: 'The accordion could be built from h3 headings today. Question and answer pairs are safer, and can feed FAQ structured data.',
    parts: [
      { what: 'Questions and answers', status: 'change', field: 'spot.faq[].question, answer', note: 'West End already has all 12 questions as h3 headings in QAcaptMike.' },
    ],
    code: `defineField({
  name: 'faq',
  title: 'Q&A with Capt. Mike',
  type: 'array',
  of: [{
    type: 'object',
    name: 'faqItem',
    fields: [
      defineField({name: 'question', type: 'string'}),
      defineField({name: 'answer', type: 'array', of: [{type: 'block'}]}),
    ],
  }],
})`,
    migrate: 'Each h3 becomes a question and the blocks below it the answer. Six spots have Q&A text.',
  },
  {
    id: 'meta',
    title: 'Meta Block',
    status: 'ready',
    field: 'existing fields',
    summary: 'Every row maps to a field that exists. Delete the hand-written table from the text and build it from the fields.',
    parts: [
      { what: 'Spot ID, region, coordinates, platform', status: 'ready', field: 'code, region[], latitude, longitude, platform[]' },
      { what: 'Structure, species, micro seasons', status: 'ready', field: 'structure[], targetSpecies[], microSeason[]' },
      { what: 'Depth and hazards', status: 'ready', field: 'depthRange, hazards', note: 'West End depth reads "5 to 50" in Sanity and "4-65 ft" in the doc. Hazards is empty in Sanity.' },
    ],
  },
  {
    id: 'nearby',
    title: 'Nearby spots',
    status: 'change',
    field: 'nearbySpots → nearbyPicks[]',
    summary: 'Today this is display text on 409 spots, and the site ignores it and computes nearby spots by distance. The design adds a reason to go.',
    parts: [
      { what: 'Hand-picked spots', status: 'new', field: 'nearbyPicks[].spot' },
      { what: 'Why go there', status: 'new', field: 'nearbyPicks[].profile (text)' },
      { what: 'Distance and direction', status: 'none', field: 'computed from coordinates' },
      { what: 'Fallback', status: 'none', field: 'nearest spots, as the current page does' },
    ],
    code: `defineField({
  name: 'nearbyPicks',
  type: 'array',
  of: [{
    type: 'object',
    name: 'nearbyPick',
    fields: [
      defineField({name: 'spot', type: 'reference', to: [{type: 'spot'}]}),
      defineField({name: 'profile', type: 'text', rows: 2}),
    ],
  }],
})`,
  },
  {
    id: 'ramps',
    title: 'Boat ramps',
    status: 'change',
    field: 'boatRamps[] + context',
    summary: 'The field is right but empty on all 488 spots, and it has no place for the description.',
    parts: [
      { what: 'Ramp', status: 'ready', field: 'boatRamps[].ramp', note: 'Reference to a Boat Ramp spot. No spot has any yet.' },
      { what: 'Context', status: 'new', field: 'boatRamps[].context (text)' },
      { what: 'Distance and direction', status: 'none', field: 'computed from coordinates', note: 'The stored distance and unit then become an optional override.' },
    ],
    code: `// add to boatRampLink
defineField({name: 'context', type: 'text', rows: 2}),`,
  },
  {
    id: 'apps',
    title: 'App cards',
    status: 'none',
    field: 'shared promo copy',
    summary: 'In the mock these fill an empty half of a row. They are promotions, not spot content, so they stay off the spot document.',
    parts: [
      { what: 'Copy and links', status: 'none', field: 'constant in code', note: 'Use one shared settings document if marketing needs to edit them.' },
      { what: 'Where they appear', status: 'none', field: 'layout rule: fill an odd slot' },
    ],
  },
]

export const ROLLOUT: string[] = [
  'Add the new fields in the v2 Studio and leave every old field alone. The Studio source is not in this repo; only the deployed schema is. Then run npm run typegen:v2.',
  'Fill West End by script from the source doc and check it against this page.',
  'Have the template read a new field first and fall back to the old rich text, so the other 487 spots keep working.',
  'Move the other spots that have long text, then hide the old table blocks and nearbySpots.',
]

export const SCOPE: string[] = [
  'Highest value: opportunityIndex, tideStages and windCalls. They drive the visible charts and need no other documents.',
  'Largest effort: windTideMatrix. It needs sub-spots first, then 90 rated cells.',
  'Easy to drop: tidePlan and the monthlyTiming dots. Both cards still work as text.',
]

/** Places where Sanity and the doc disagree, or the doc disagrees with itself. */
export const MISMATCHES: string[] = [
  'Tide station: Sanity has 8447295, the mock uses 8447355.',
  'Sub-spots 5 and 6: coordinates differ between Sanity and the doc. Hog Island Channel depth is 30 to 65 ft in Sanity and 30 to 40 ft in the doc.',
  'Fishing the Swing at Mashnee Point: Sanity links approach B1100 (Stem the Tide), the doc says B2950 (Point Approach).',
  'Structures: the text says seven, the Meta Block lists eight, Sanity has ten.',
  'Species: the text says seven including tautog. The chips, the Meta Block and Sanity list six without it.',
  'Scup: the opportunity index scores sea bass and scup together from May to October, but the month chart shows scup in June only.',
  'Onset Pier Ramp and the Onset Bay nearby spot share the same coordinates but show different distances.',
  'One matrix cell is still marked "To rate": incoming tide, NE / E wind, Mass Maritime Point.',
  'Approach codes: the doc writes B.WE.B.C1, Sanity uses BB.WE.fx.B.C1.',
]
