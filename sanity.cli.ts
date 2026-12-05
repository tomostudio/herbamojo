import { defineCliConfig } from "sanity/cli"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET

export default defineCliConfig({
  api: { projectId, dataset },
  // `npm run typegen`: schema → sanity/schema.json, then every `defineQuery`
  // in app/, utils/ and sanity/ → typed results in sanity.types.ts.
  typegen: {
    path: "./{app,utils,sanity}/**/*.{ts,tsx}",
    schema: "./sanity/schema.json",
    generates: "./sanity.types.ts",
    overloadClientMethods: true,
  },
})
