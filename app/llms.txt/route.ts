import { sanityFetch } from "@/sanity/lib/fetch"
import { METADATA_SETTINGS_QUERY } from "@/utils/fetchMetadata/constants"
import type { GeneralSettingsDoc } from "@/utils/fetchMetadata/types"

import { sitemapPaths, sitemapUrls } from "../sitemap-urls"

export const revalidate = 3600

/**
 * /llms.txt (https://llmstxt.org) — a plain summary of the site for AI
 * assistants and answer engines: title, description, and every page from the
 * sitemap. Hidden on staging/preview deploys, like robots.txt.
 */
export async function GET() {
  if (process.env.NEXT_PUBLIC_NOINDEX === "true") {
    return new Response("Not found", { status: 404 })
  }

  const [settings, paths] = await Promise.all([
    sanityFetch<GeneralSettingsDoc>({
      query: METADATA_SETTINGS_QUERY,
      failSoft: true,
      stega: false,
    }),
    sitemapPaths(),
  ])

  const title = settings?.webTitle || "Herbamojo"
  const description = settings?.seo?.seo_description?.en
  const pages = sitemapUrls(paths).map((url) => `- [${url}](${url})`)

  const body = [
    `# ${title}`,
    description ? `\n> ${description}` : "",
    "\n## Pages\n",
    ...pages,
  ]
    .filter(Boolean)
    .join("\n")

  return new Response(`${body}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
