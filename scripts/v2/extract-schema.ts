/**
 * Extract the v2 schema for TypeGen.
 *
 * The v2 Studio is a separately deployed workspace (`v2`); its source does not
 * live in this repo, so `sanity schema extract` (which needs a local Studio
 * config) cannot produce it. This script reads the schema that Studio deployed
 * to the dataset (the `_.schemas.v2` document; read-only), compiles it with the
 * Studio's own `createSchema` (which adds the built-in types), and writes the
 * same `groq-type-nodes` JSON that `sanity schema extract` would.
 *
 * Outputs (both committed):
 *   sanity/v2/deployed-schema.json  — snapshot of the deployed type definitions
 *   sanity/v2/schema.json           — extracted schema consumed by TypeGen
 *
 * Run: npm run typegen:v2   (extract + typegen)
 * Offline (reuse the committed snapshot): tsx scripts/v2/extract-schema.ts --offline
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { createClient } from '@sanity/client'
import { extractSchema } from '@sanity/schema/_internal'
import { createSchema } from 'sanity'

const OUT_DIR = path.resolve(process.cwd(), 'sanity/v2')
const SNAPSHOT = path.join(OUT_DIR, 'deployed-schema.json')
const SCHEMA_OUT = path.join(OUT_DIR, 'schema.json')

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'y83nf1qy'
const dataset = process.env.SANITY_DATASET || 'v2'
const workspace = process.env.SANITY_V2_WORKSPACE || 'v2'

type TypeDef = Record<string, unknown> & { name: string; type: string }

/** Drop serialized validation (functions can't round-trip) recursively. */
function stripValidation(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripValidation)
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      if (k === 'validation') continue
      out[k] = stripValidation(v)
    }
    return out
  }
  return value
}

async function loadDeployed(): Promise<TypeDef[]> {
  if (process.argv.includes('--offline')) {
    return JSON.parse(readFileSync(SNAPSHOT, 'utf8')) as TypeDef[]
  }
  const client = createClient({
    projectId,
    dataset,
    apiVersion: '2025-06-01',
    useCdn: false,
    perspective: 'raw',
    token: process.env.SANITY_API_READ_TOKEN,
  })
  const doc = await client.fetch<{ schema: string | TypeDef[] } | null>(
    `*[_id == $id][0]{schema}`,
    { id: `_.schemas.${workspace}` },
  )
  if (!doc) throw new Error(`No deployed schema document _.schemas.${workspace} in ${dataset}`)
  const types = typeof doc.schema === 'string' ? JSON.parse(doc.schema) : doc.schema
  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(SNAPSHOT, JSON.stringify(types, null, 2) + '\n')
  return types as TypeDef[]
}

async function main() {
  const deployed = await loadDeployed()
  // Media Library aspect types are Studio-internal; they are not content types.
  const types = deployed
    .filter((t) => !t.name.startsWith('media.'))
    .map((t) => stripValidation(t) as TypeDef)

  const schema = createSchema({ name: workspace, types })
  const problems = (schema as unknown as { _validation?: Array<{ problems: Array<{ severity: string; message: string }> }> })._validation ?? []
  const errors = problems.flatMap((g) => g.problems).filter((p) => p.severity === 'error')
  if (errors.length) {
    for (const e of errors) console.error('schema error:', e.message)
    throw new Error(`${errors.length} schema error(s)`)
  }

  const extracted = extractSchema(schema)
  writeFileSync(SCHEMA_OUT, JSON.stringify(extracted, null, 2) + '\n')
  const docTypes = extracted.filter((t) => t.type === 'document').map((t) => t.name)
  console.log(`Extracted ${extracted.length} schema types (${docTypes.length} documents) → ${path.relative(process.cwd(), SCHEMA_OUT)}`)
  console.log(`Documents: ${docTypes.sort().join(', ')}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
