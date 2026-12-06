import { defineQuery } from "next-sanity"

import { IMAGE_FIELDS } from "@/sanity/lib/projections"
import type { Locale } from "@/types"

/*
 * One journal document holds both languages (title.en, title.id, …). Its
 * showOn switches decide which sites it is on, so these pick that language's
 * half and flatten it back into the single-language shape the pages read.
 *
 * Sanity TypeGen only reads queries it can resolve statically, so every query
 * is written out once per language (built from the constants below) and
 * picked by locale through the `*_QUERIES` maps.
 */

/** Journals that may be opened on a language's site. */
const SHOWN_ON_EN = `_type == "post" && showOn.en == true && defined(slug.en.current)`
const SHOWN_ON_ID = `_type == "post" && showOn.id == true && defined(slug.id.current)`

/** Journals listed on a language's site: shown there, and active. */
export const IN_LANGUAGE_EN = `${SHOWN_ON_EN} && active == true`
export const IN_LANGUAGE_ID = `${SHOWN_ON_ID} && active == true`

export const JOURNAL_CARD_PROJECTION_EN = `
  _id, "thumbImage": thumbImage{ ${IMAGE_FIELDS} },
  "date": date.en,
  "title": title.en,
  "slug": slug.en,
  "listColorBlack": coalesce(listColorBlack.en, false)`

export const JOURNAL_CARD_PROJECTION_ID = `
  _id, "thumbImage": thumbImage{ ${IMAGE_FIELDS} },
  "date": date.id,
  "title": title.id,
  "slug": slug.id,
  "listColorBlack": coalesce(listColorBlack.id, false)`

/** One page of the list; `$start` and `$end` slice it (end exclusive). */
export const JOURNAL_LIST_QUERY_EN = defineQuery(`
{
  "items": *[${IN_LANGUAGE_EN}] | order(date.en desc, listOrder.en asc) [$start...$end]{
    ${JOURNAL_CARD_PROJECTION_EN}
  },
  "total": count(*[${IN_LANGUAGE_EN}])
}`)

export const JOURNAL_LIST_QUERY_ID = defineQuery(`
{
  "items": *[${IN_LANGUAGE_ID}] | order(date.id desc, listOrder.id asc) [$start...$end]{
    ${JOURNAL_CARD_PROJECTION_ID}
  },
  "total": count(*[${IN_LANGUAGE_ID}])
}`)

export const JOURNAL_LIST_QUERIES: Record<Locale, string> = {
  en: JOURNAL_LIST_QUERY_EN,
  id: JOURNAL_LIST_QUERY_ID,
}

/**
 * `altSlug` is the same journal's slug in the other language, for the EN/ID
 * toggle — null when it is not shown there, so the toggle goes to that list.
 */
export const JOURNAL_DETAIL_QUERY_EN = defineQuery(`
*[${SHOWN_ON_EN} && slug.en.current == $slug][0]{
  _id, "coverImage": coverImage{ ${IMAGE_FIELDS} },
  "date": date.en,
  "title": title.en,
  "slug": slug.en,
  "headerColorBlack": coalesce(headerColorBlack.en, false),
  "body": body.en[]{ ..., _type == "image" => { ${IMAGE_FIELDS} } },
  "excerpt": excerpt.en,
  "altSlug": select(showOn.id == true => slug.id.current),
  "related": coalesce(related[@->showOn.en == true && defined(@->slug.en.current)]->{ ${JOURNAL_CARD_PROJECTION_EN} }, [])
}`)

export const JOURNAL_DETAIL_QUERY_ID = defineQuery(`
*[${SHOWN_ON_ID} && slug.id.current == $slug][0]{
  _id, "coverImage": coverImage{ ${IMAGE_FIELDS} },
  "date": date.id,
  "title": title.id,
  "slug": slug.id,
  "headerColorBlack": coalesce(headerColorBlack.id, false),
  "body": body.id[]{ ..., _type == "image" => { ${IMAGE_FIELDS} } },
  "excerpt": excerpt.id,
  "altSlug": select(showOn.en == true => slug.en.current),
  "related": coalesce(related[@->showOn.id == true && defined(@->slug.id.current)]->{ ${JOURNAL_CARD_PROJECTION_ID} }, [])
}`)

export const JOURNAL_DETAIL_QUERIES: Record<Locale, string> = {
  en: JOURNAL_DETAIL_QUERY_EN,
  id: JOURNAL_DETAIL_QUERY_ID,
}

/**
 * A post's SEO in the shape fetchMetadata reads. Its title becomes the page
 * title ("{title} | HERBAMOJO"). A description written in the
 * SEO group wins, then the excerpt. It is filed under "en" because the
 * original falls back to the English site description on both languages.
 */
export const JOURNAL_SEO_QUERY_EN = defineQuery(`
*[${SHOWN_ON_EN} && slug.en.current == $slug][0]{
  "title": title.en,
  "seo_description": { "en": coalesce(seo.seo_description.en, excerpt.en) },
  "seo_keywords": seo.seo_keywords.en,
  "seo_image": seo.seo_image
}`)

export const JOURNAL_SEO_QUERY_ID = defineQuery(`
*[${SHOWN_ON_ID} && slug.id.current == $slug][0]{
  "title": title.id,
  "seo_description": { "en": coalesce(seo.seo_description.id, excerpt.id) },
  "seo_keywords": seo.seo_keywords.id,
  "seo_image": seo.seo_image
}`)

/** fetchMetadata's query entry for a post's SEO. */
export const JOURNAL_SEO_QUERY = (language: Locale, slug: string) => ({
  query: language === "id" ? JOURNAL_SEO_QUERY_ID : JOURNAL_SEO_QUERY_EN,
  params: { slug },
})

/**
 * The neighbour links go by position in the list, not by date: two posts can
 * share a date, and comparing dates skips straight past them. Ordered newest
 * first, so the post before this one is the newer one — which the original
 * labels "previous journal" — and the one after is older. `listOrder` breaks
 * ties, since the order two same-day posts appear in does not follow from
 * their content.
 */
export const JOURNAL_SLUGS_QUERY_EN = defineQuery(`
*[${IN_LANGUAGE_EN}]
  | order(date.en desc, listOrder.en asc){ "slug": slug.en.current }`)

export const JOURNAL_SLUGS_QUERY_ID = defineQuery(`
*[${IN_LANGUAGE_ID}]
  | order(date.id desc, listOrder.id asc){ "slug": slug.id.current }`)

export const JOURNAL_SLUGS_QUERIES: Record<Locale, string> = {
  en: JOURNAL_SLUGS_QUERY_EN,
  id: JOURNAL_SLUGS_QUERY_ID,
}
