import { visionTool } from "@sanity/vision"
import { defineConfig } from "sanity"
import {
  defineDocuments,
  defineLocations,
  presentationTool,
} from "sanity/presentation"
import { structureTool } from "sanity/structure"
import { media } from "sanity-plugin-media"

import StudioLogo from "./sanity/components/studio-logo"
import deskStructure from "./sanity/deskStructure"
import { singletonTypes } from "./sanity/deskStructure/constants"
import { apiVersion, dataset, projectId } from "./sanity/env"
import { schemaTypes } from "./sanity/schemas"

/** The only actions a singleton gets: no duplicate, delete or unpublish. */
const singletonActions = new Set(["publish", "discardChanges", "restore"])

/** Every page shows the settings and the footer; these are the main ones. */
const SITE_PAGES = [
  { title: "Home", href: "/" },
  { title: "Home (ID)", href: "/id/" },
  { title: "Journal", href: "/journal/" },
  { title: "Jurnal (ID)", href: "/id/journal/" },
]

export default defineConfig({
  title: "Herbamojo",
  icon: StudioLogo,
  basePath: "/admin",
  projectId,
  dataset,
  plugins: [
    structureTool({ structure: deskStructure }),
    // Live preview of drafts on the site with click-to-edit (Visual Editing).
    // Add a route here for every page/document type the client edits.
    presentationTool({
      previewUrl: {
        previewMode: { enable: "/api/draft-mode/enable/" },
      },
      resolve: {
        mainDocuments: defineDocuments([
          { route: "/", filter: `_type == "home"` },
          { route: "/id/", filter: `_type == "home"` },
          {
            route: "/journal/:slug/",
            filter: `_type == "post" && slug.en.current == $slug`,
          },
          {
            route: "/id/journal/:slug/",
            filter: `_type == "post" && slug.id.current == $slug`,
          },
        ]),
        locations: {
          home: defineLocations({
            locations: [
              { title: "Home", href: "/" },
              { title: "Home (ID)", href: "/id/" },
            ],
          }),
          post: defineLocations({
            select: {
              title: "title.en",
              slugEn: "slug.en.current",
              slugId: "slug.id.current",
              showEn: "showOn.en",
              showId: "showOn.id",
            },
            resolve: (doc) => ({
              locations: [
                ...(doc?.showEn && doc.slugEn
                  ? [
                      {
                        title: doc.title || "Journal",
                        href: `/journal/${doc.slugEn}/`,
                      },
                    ]
                  : []),
                ...(doc?.showId && doc.slugId
                  ? [
                      {
                        title: `${doc.title || "Jurnal"} (ID)`,
                        href: `/id/journal/${doc.slugId}/`,
                      },
                    ]
                  : []),
              ],
            }),
          }),
          generalSettings: defineLocations({ locations: SITE_PAGES }),
          footer: defineLocations({ locations: SITE_PAGES }),
        },
      },
    }),
    visionTool({ defaultApiVersion: apiVersion }),
    // Media library: browse, tag, search and replace assets (incl. unused ones).
    media(),
  ],
  schema: {
    types: schemaTypes,
    // Singletons can't be created from the "new document" menus.
    templates: (templates) =>
      templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },
  document: {
    actions: (input, context) =>
      singletonTypes.has(context.schemaType)
        ? input.filter(({ action }) => action && singletonActions.has(action))
        : input,
  },
})
