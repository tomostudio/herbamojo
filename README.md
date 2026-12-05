# Herbamojo

The Herbamojo site, rebuilt on Next.js App Router + Sanity + Tailwind CSS. It replaces
a Gatsby build whose content lived in markdown files edited through Decap CMS;
that project is the reference for how every page should look and behave.

- **Public site** — home, product authentication, and a bilingual journal
  (English and Indonesian), each with its own paginated list.
- **Content editing** — Sanity Studio, mounted at `/admin`.

## Requirements

Node is pinned in `.nvmrc`:

```bash
nvm use
npm install
```

## Environment

Copy `.env.example` to `.env.local` and fill it in:

| Variable | Notes |
| --- | --- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Public. |
| `NEXT_PUBLIC_SANITY_DATASET` | Public, normally `production`. |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Public. |
| `SANITY_API_READ_TOKEN` | **Server only**, Viewer role. Never give it a `NEXT_PUBLIC_` prefix — that inlines it into the client bundle and ships it to every visitor. Required by Visual Editing. |
| `SANITY_REVALIDATE_SECRET` | Shared with the Sanity webhook below. `openssl rand -hex 32`. |

`.env.local` is git-ignored. Set the same variables in the hosting provider.

On AWS Amplify the console's variables reach the build but not the SSR runtime.
`amplify.yml` writes them into `.env.production` during the build so the token
and the webhook secret are readable per request — without it revalidation
fails and `/api/revalidate/` answers `SANITY_REVALIDATE_SECRET is not set`,
even though the variable is set in the console.

## Commands

```bash
npm run dev          # development server
npm run build        # production build (prerenders every page)
npm run start        # serve the production build
npm run lint         # biome: format, lint and import sorting
npm run typecheck    # tsc --noEmit
npm run typegen      # schema + GROQ queries → sanity/schema.json + sanity.types.ts
npm run test:e2e     # Playwright + axe smoke tests (E2E_BASE_URL, default localhost:3000)
```

Biome is the only tool for formatting and linting — there is no ESLint or
Prettier. A pre-commit hook runs it on staged files.

The first time Playwright runs on a machine: `npx playwright install chromium`.

## Template features

Brought in line with `tomostudio/next-interactive-starter`:

- **Sanity TypeGen** — every GROQ query is written with `defineQuery` (in the
  page's `queries.ts`). Sanity TypeGen only reads queries it can resolve
  statically, so the per-language journal queries are written out once per
  language (`*_EN` / `*_ID`) and picked through the `*_QUERIES` maps. After
  changing a schema or a query run `npm run typegen` and commit
  `sanity.types.ts` and `sanity/schema.json`; CI fails when they are out of
  date. The `<QUERY_NAME>_RESULT` types can then replace the hand-written
  shapes in `types.ts` files.
- **Visual Editing** — the **Presentation** tab in `/admin` shows drafts on the
  site with click-to-edit (`app/api/draft-mode/*`,
  `components/atoms/visual-editing.tsx`, `presentationTool` in
  `sanity.config.tsx`). Visitors only ever see published content. In draft
  mode CMS strings carry invisible edit markers; the fields that drive logic
  (links, colours, slider options, analytics IDs) are excluded in
  `sanity/lib/fetch.ts` — add new ones there, or wrap the value in
  `stegaClean()` from `next-sanity`.
- **Tag-based revalidation** — see [Content updates](#content-updates).
- **React Compiler** — on in opt-in (`annotation`) mode: only components or
  hooks starting with the `"use memo"` directive are compiled, so the scroll
  and GSAP interactions behave exactly as before. Opt components in one at a
  time and check them in a preview.
- **`/llms.txt`** — a plain summary of the site for AI assistants (title,
  description, every sitemap page). 404 when `NEXT_PUBLIC_NOINDEX=true`.
- **Playwright + axe** — `e2e/smoke.spec.ts`: every page loads with no console
  errors and no serious or critical accessibility issues. Add new routes to
  `PAGES` there, and to `presentationTool` and the sitemap.
- **CI** — `.github/workflows/ci.yml`: Biome, the TypeGen check and the
  typecheck on every push and pull request; then a production build and the
  e2e tests once the build secrets below are set.

Not taken from the starter, to keep the site exactly as it is: its
Content-Security-Policy and other extra security headers, `typedRoutes`,
Lenis smooth scroll, the media library plugin, Google Analytics via
`@next/third-parties` (this site has its own analytics component) and the
package manager (this repo stays on npm).

## Manual setup (secrets and access)

These need access outside the repo and are not done by the code:

1. **Visual Editing**
   - Create a **Viewer** token in sanity.io/manage → API → Tokens and set it
     as `SANITY_API_READ_TOKEN` in Amplify (every branch that serves the
     Studio, including `preview`) and in `.env.local`. `amplify.yml` already
     carries it into the SSR runtime.
   - In sanity.io/manage → API → CORS origins, add the production domain,
     the preview domain and `http://localhost:3000`, each **with credentials**.
   - Open `/admin` → **Presentation** on the deploy to check it.
2. **Revalidation webhook** — unchanged: the existing webhook (URL
   `https://<domain>/api/revalidate/`, secret `SANITY_REVALIDATE_SECRET`)
   keeps working. If one is set up from scratch, add the projection `{_type}`.
3. **GitHub Actions** — in the repo's Settings → Secrets and variables →
   Actions, add `NEXT_PUBLIC_SANITY_PROJECT_ID` (and
   `NEXT_PUBLIC_SANITY_DATASET` if it is not `production`;
   `SANITY_API_READ_TOKEN` only if the dataset is private). Until then the
   build-and-test job is skipped with a warning.
4. **TypeGen output** — run `npm run typegen` once and commit
   `sanity.types.ts` and `sanity/schema.json` (CI also attaches them to each
   run as the `sanity-types` artifact).

## Structure

Follows the TOMO Studio conventions.

| Path | Holds |
| --- | --- |
| `app/<page>/page.tsx` | Route entry: fetches data, exports `generateMetadata` and `revalidate`. No UI. |
| `app/<page>/index.tsx` | The page's UI, receiving data as props. |
| `app/<page>/queries.ts` | That page's GROQ queries. |
| `components/` | Reusable UI as atoms / molecules / organisms / templates. Never fetches. |
| `utils/fetchPageData/` | The only door to the CMS for a page. Always includes the site settings and footer. |
| `sanity/schemas/` | Document and field definitions; new schemas must be registered in `index.tsx`. |
| `styles/` | `tailwind.css` holds the design tokens (`@theme`), the custom variants for body state (`hover`, `loaded`, `revealed`, `snapon`, `menu-open`, `h-mid`, `h-less`) and the keyframes; `_fonts.scss` the `@font-face` rules; `_utils.scss` the body classes the scroll scripts toggle. Components are styled with utilities through `cn()`. |

## Content updates

Pages are on a 60 second ISR timer, with a webhook for immediate updates.
Without the webhook an edit can sit unseen for up to a minute.

To wire it up, in **sanity.io/manage → API → Webhooks**:

| Field | Value |
| --- | --- |
| URL | `https://<domain>/api/revalidate/` |
| Dataset | `production` |
| Trigger on | Create, Update, Delete |
| HTTP method | `POST` |
| Secret | the value of `SANITY_REVALIDATE_SECRET` |

The trailing slash matters. `trailingSlash` is on, so `/api/revalidate`
answers with a 308 and many webhook senders do not follow redirects.

Each delivery is signed, and the signature is checked before anything is
revalidated. Every query is tagged by the `_type`s it filters on
(`queryTags` in `sanity/lib/fetch.ts`), and a publish refreshes
`sanity:type:<_type>` plus `sanity:refs` (queries that follow references), so
only the pages that read the changed type are rebuilt. The route map in
`app/api/revalidate/route.ts` is refreshed as well — a build serves the
queries every page repeats from one shared answer, so pages prerendered at
build time may not carry those tags until their first regeneration. Publishing
a post refreshes that post, the list it belongs to and its pagination, the
journal strip on the home page, the sitemap and `/llms.txt`; the site settings
and footer refresh every page.

## Notes for anyone comparing against the old site

A few differences from the Gatsby build are deliberate:

- Images go through `next/image` against Sanity's CDN, so the markup is a
  single `<img>` with a `srcset` rather than Gatsby's `<picture>` pairs.
- Fonts are declared in `styles/_fonts.scss` with `font-display: swap`, so
  text can show in a fallback face for a moment before the webfonts land.
- `robots.txt` is new — the old site had none — and keeps crawlers out of
  `/admin` and `/api`.
- `hreflang` links for the two languages are new.
- The 404 page's logo link is labelled "Herbamojo"; the original labels it
  "Shop Slider", which looks like a copy-paste slip.
- Setting the stockist's slider option to "Disable Slider" gives the plain,
  arrow-only layout its help text describes. The original sets an internal
  layout value its own switch has no branch for, so choosing it there renders
  an empty stockist section.

The security headers (except `X-Frame-Options`, now `SAMEORIGIN` rather than
`DENY` so the Studio's Presentation tool can frame the site), the `/journal/1` redirect, the sitemap's original paths
(`/sitemap-index.xml` and `/sitemap-0.xml`) and the year-long caching of
`/assets/*` all match the old site's Netlify configuration.
