import { defineQuery } from "next-sanity"

import type { QueriesMap } from "@/utils/queryEntry"

export const SETTINGS_QUERY = defineQuery(`*[_type == "generalSettings"][0]`)
export const FOOTER_QUERY = defineQuery(`*[_type == "footer"][0]`)

/**
 * Fetched for every page: the site settings and the footer. The settings
 * feed metadata, JSON-LD and the analytics IDs, so they never carry the
 * draft-mode edit markers.
 */
export const BASE_QUERIES: QueriesMap = {
  settingAPI: { query: SETTINGS_QUERY, stega: false },
  footerAPI: FOOTER_QUERY,
}
