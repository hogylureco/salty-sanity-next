/**
* This configuration file lets you run `$ sanity [command]` in this folder
* Go to https://www.sanity.io/docs/cli to learn more.
**/
import { defineCliConfig } from 'sanity/cli'

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET

// Two TypeGen targets. `npm run typegen` keeps the production setup (production
// schema.json → sanity.types.ts). `npm run typegen:v2` sets SANITY_TYPEGEN_TARGET=v2:
// the v2 query modules, typed against the schema extracted from the deployed v2
// workspace (scripts/v2/extract-schema.ts), into sanity/v2/sanity.types.ts.
const typegen =
  process.env.SANITY_TYPEGEN_TARGET === 'v2'
    ? {
        path: './lib/sanity/v2/**/*.{ts,tsx}',
        schema: './sanity/v2/schema.json',
        generates: './sanity/v2/sanity.types.ts',
      }
    : {
        // Frontend queries live at the repo root (`app/`, `lib/`), not under `src/`,
        // so point TypeGen at them explicitly instead of the default `./src` glob.
        // The v2 query modules are typed by the v2 target, not against production.
        path: ['./{app,lib}/**/*.{ts,tsx,js,jsx}', '!./lib/sanity/v2/**'],
      }

export default defineCliConfig({
  api: { projectId, dataset },
  typegen,
})
