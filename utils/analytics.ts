/**
 * Google Analytics 4 measurement ID (e.g. G-XXXXXXX), loaded through
 * `@next/third-parties` (TOMO starter). Optional and empty by default: this
 * site already loads Tag Manager, gtag and the Meta Pixel from the IDs in
 * CMS → Settings → Analytics (components/atoms/analytics.tsx). Only set it if
 * GA4 moves out of the CMS — setting both counts every visit twice.
 */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || ""

/** Staging and preview deploys (NEXT_PUBLIC_NOINDEX=true) load no analytics. */
export const NO_CRAWL = process.env.NEXT_PUBLIC_NOINDEX === "true"
