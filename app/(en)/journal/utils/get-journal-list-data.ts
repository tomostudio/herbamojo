import type { FooterSettings, GeneralSettings, Locale } from "@/types"
import { fetchPageData } from "@/utils/fetchPageData"

import { JOURNAL_LIST_QUERIES } from "../queries"
import type { JournalListItem } from "../types"

/** Shared by /journal (page 1) and /journal/[n], which the original paginates by path. */
export async function getJournalListData(locale: Locale, page: number) {
  const { settingAPI, footerAPI } = await fetchPageData<{
    settingAPI: GeneralSettings
    footerAPI: FooterSettings
  }>()

  const perPage = settingAPI.journalPerList || 6
  const otherLocale: Locale = locale === "id" ? "en" : "id"
  const start = (page - 1) * perPage
  const { journalData, altData } = await fetchPageData<{
    journalData: { items: JournalListItem[]; total: number }
    altData: { items: JournalListItem[]; total: number }
  }>({
    journalData: {
      query: JOURNAL_LIST_QUERIES[locale],
      params: { start, end: start + perPage },
    },
    altData: {
      query: JOURNAL_LIST_QUERIES[otherLocale],
      params: { start: 0, end: 1 },
    },
  })

  return {
    settingAPI,
    footerAPI,
    items: journalData.items,
    totalPages: Math.max(1, Math.ceil(journalData.total / perPage)),
    altTotalPages: Math.max(1, Math.ceil(altData.total / perPage)),
  }
}
