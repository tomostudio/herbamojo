import type { MetadataRoute } from "next"

import { sanityFetch } from "@/sanity/lib/fetch"
import { METADATA_SETTINGS_QUERY } from "@/utils/fetchMetadata/constants"
import type { GeneralSettingsDoc } from "@/utils/fetchMetadata/types"

export const revalidate = 3600

/**
 * Web app manifest (served at /manifest.webmanifest and linked by Next on
 * every page), named after General Settings → Website Title. Colours and
 * icons are the ones the old public/manifest.json carried.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await sanityFetch<GeneralSettingsDoc>({
    query: METADATA_SETTINGS_QUERY,
    failSoft: true,
    stega: false,
  })
  return {
    name: settings?.webTitle || "Herbamojo",
    // The label under the home-screen icon, kept short.
    short_name: "Herbamojo",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#15C87F",
    icons: [
      { src: "/android-icon-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/android-icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
