import { defineQuery } from "next-sanity"

import type { Locale } from "@/types"

import {
  IN_LANGUAGE_EN,
  IN_LANGUAGE_ID,
  JOURNAL_CARD_PROJECTION_EN,
  JOURNAL_CARD_PROJECTION_ID,
} from "./journal/queries"

/** The lists default to empty so a home document without them renders. */
export const HOME_QUERY = defineQuery(`*[_type == "home"][0]{
  ...,
  "ingredients": ingredients{ ..., "items": coalesce(items, []) },
  "shop": shop{
    ...,
    "onlineShop": coalesce(onlineShop, []),
    "offlineShop": coalesce(offlineShop, []),
    "stockist": coalesce(stockist, [])
  }
}`)

/** Metadata only needs the seo object, and must be null when unset so
 * fetchMetadata can fall back to the general settings. */
export const HOME_SEO_QUERY = defineQuery(`*[_type == "home"][0].seo`)

/** The newest four journals for the home page strip, per language. */
export const HOME_JOURNALS_QUERY_EN = defineQuery(`
*[${IN_LANGUAGE_EN}] | order(date.en desc) [0...4]{
  ${JOURNAL_CARD_PROJECTION_EN}
}`)

export const HOME_JOURNALS_QUERY_ID = defineQuery(`
*[${IN_LANGUAGE_ID}] | order(date.id desc) [0...4]{
  ${JOURNAL_CARD_PROJECTION_ID}
}`)

export const HOME_JOURNALS_QUERIES: Record<Locale, string> = {
  en: HOME_JOURNALS_QUERY_EN,
  id: HOME_JOURNALS_QUERY_ID,
}
