export type QueryParams = Record<string, unknown>

export type QueryEntry =
  | string
  | {
      query: string
      params?: QueryParams
      failSoft?: boolean
      /**
       * Visual-editing markers in draft mode (default true). Turn off for
       * values that never render as visible text, e.g. metadata.
       */
      stega?: boolean
    }

export type OptionalQueryEntry = QueryEntry | null | undefined

export type QueryConfig = {
  query: string
  params: QueryParams
  failSoft: boolean
  stega: boolean
}

export type QueriesMap = Record<string, QueryEntry>
