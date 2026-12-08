# Herbamojo

The Herbamojo site, rebuilt on Next.js App Router + Sanity + Tailwind CSS. It replaces
a Gatsby build whose content lived in markdown files edited through Decap CMS;
that project is the reference for how every page should look and behave.

- **Public site** — home, product authentication, and a bilingual journal
  (English and Indonesian), each with its own paginated list.
- **Content editing** — Sanity Studio, mounted at `/admin`.

## Requirements

Node 24 is pinned in `.nvmrc` (Amplify and CI install that version):

```bash
nvm use
npm install
```

## Environment

Copy `.env.example` to `.env.local` and fill it in:

| Variable                         | Notes                                                                                                                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID`  | Public.                                                                                                                                                                 |
| `NEXT_PUBLIC_SANITY_DATASET`     | Public, normally `production`.                                                                                                                                          |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Public.                                                                                                                                                                 |
| `SANITY_API_READ_TOKEN`          | **Server only**, Viewer role. Never give it a `NEXT_PUBLIC_` prefix — that inlines it into the client bundle and ships it to every visitor. Required by Visual Editing. |
| `SANITY_REVALIDATE_SECRET`       | Shared with the Sanity webhook below. `openssl rand -hex 32`.                                                                                                           |
| `NEXT_PUBLIC_SITE_URL`           | The deploy's own origin; defaults to `https://herbamojo.id`.                                                                                                            |
| `NEXT_PUBLIC_NOINDEX`            | `true` on staging/preview deploys: no indexing, no `/llms.txt`, no GA4.                                                                                                 |
| `NEXT_PUBLIC_GA_ID`              | Optional GA4 ID. **Leave empty** — see [Template features](#template-features).                                                                                         |
| `ERROR_WEBHOOK_URL`              | **Server only**, optional. Discord webhook that receives production server errors (`instrumentation.ts`), secrets masked. Empty turns reporting off.                    |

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
npm run typecheck    # next typegen (route types) + tsc --noEmit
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
- **React Compiler** — on for every component (`reactCompiler: true`). Files
  whose scroll, GSAP, lottie or Glide interactions rely on refs, effect timing
  or DOM changes made outside React opt out with a module-level
  `"use no memo"` directive, so they behave exactly as before. Check
  animations in a preview before removing an opt-out.
- **Skip link and focus outline** — "Skip to content" (`app/wrapper.tsx`) is
  the first focusable element and moves focus to `#main`, the content
  container inside each page's `<main>` (whose own id the page loaders look
  up). Keyboard focus gets a `:focus-visible` outline; controls drawn with
  `focus:outline-none` keep it.
- **`/llms.txt`** — a plain summary of the site for AI assistants (title,
  description, every sitemap page). 404 when `NEXT_PUBLIC_NOINDEX=true`.
- **Playwright + axe** — `e2e/smoke.spec.ts`: every page loads with no console
  errors and no serious or critical accessibility issues. Add new routes to
  `PAGES` there, and to `presentationTool` and the sitemap.
- **CI** — `.github/workflows/ci.yml`: Biome, the TypeGen check and the
  typecheck on every push and pull request; then a production build and the
  e2e tests once the build secrets below are set.

- **Dependencies** — on the starter's versions (December 2026): Next.js
  16.4.6, React 19.3.1, GSAP 3.15.1, Motion 15, Sass 1.108, Sanity 6.27,
  next-sanity 13.5, Biome 2.6, lint-staged 17 and Node 24.
- **`typedRoutes`** — internal `href`s are type-checked against the app's
  routes (`npm run typecheck` runs `next typegen` first). Hrefs built at run
  time (CMS slugs, CMS links) are cast with `as Route`.
- **Security headers** (`next.config.ts`) — the old site's headers plus HSTS,
  `Permissions-Policy` and no `X-Powered-By`. The Content-Security-Policy
  (site only, not `/admin`) is sent as **`Content-Security-Policy-Report-Only`**:
  it reports violations in the browser console but blocks nothing, because
  the Tag Manager container can load tags from hosts not listed there. See
  step 5 under [Manual setup](#manual-setup-secrets-and-access).
- **`Link`** (`components/atoms/link.tsx`) — for new links: external URLs
  open in a new tab with `rel="noopener noreferrer"`, `mailto:`/`tel:` stay
  plain, internal links get `aria-current="page"`. Existing links are left as
  they are so their markup does not change.
- **`SanityImage`** (`components/atoms/sanity-image.tsx`) — the site keeps its
  own version, whose wrapper markup the layouts are built around (the
  starter's renders a bare `<img>`, which would change the look). From the
  starter it takes `stegaClean` on the alt text and the LQIP blur placeholder:
  project every image in a query with `IMAGE_FIELDS`
  (`sanity/lib/projections.ts`) so it carries `lqip`.
- **Error pages** — `app/(en)/error.tsx` / `app/(id)/error.tsx` when a page
  fails, `app/global-error.tsx` (the same "Oops" view in its own
  `<html>`/`<body>`) when the root layout itself fails.
- **Web app manifest** — `app/manifest.ts` (served at `/manifest.webmanifest`),
  named after General Settings → Website Title, with the colours and icons of
  the old `public/manifest.json`.
- **Google Analytics 4** (optional) — `@next/third-parties`, only when
  `NEXT_PUBLIC_GA_ID` is set, never with `NEXT_PUBLIC_NOINDEX=true` or in
  draft mode. **Leave it empty**: the site already loads Tag Manager, gtag and
  the Meta Pixel from CMS → Settings → Analytics
  (`components/atoms/analytics.tsx`), and setting both counts every visit
  twice. Only use it if GA4 moves out of the CMS.
- **`RichText`** (`components/molecules/rich-text.tsx`) — every Sanity rich
  text field renders through it: link / email / phone annotations become
  real links through `Link` (the link's "Open in new tab" is honoured) and
  images go through `SanityImage`. A field passes its own renderers (the
  journal body's image block and numbered lists) on top of these.
- **Server error reports** — `instrumentation.ts` (`onRequestError`) posts a
  short summary of each production server error (route, method, path,
  digest, message, top of the stack; tokens and secrets masked, no headers)
  to the Discord webhook in `ERROR_WEBHOOK_URL`. Off when it is empty.
- **Media library in the Studio** — `sanity-plugin-media` (the **Media** tab
  in `/admin`): browse, tag, search and replace assets, including unused ones.

Not taken from the starter, to keep the site exactly as it is:

- **Lenis smooth scroll** and `@gsap/react` — the home and authentication
  pages run their own scroll-snap and scroll-driven scripts
  (`utils/interactions`), which a second scroll layer would change.
- **Biome's Tailwind class sorting** (`useTailwindSortedClasses`) — Biome 2.6
  sorts differently from 2.5 and would reorder classes in 129 places; inside
  `cn()` the order decides which conflicting class tailwind-merge keeps.
- The starter's `.agents/` skills folder, its `examples/` route and the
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
5. **Enforcing the Content-Security-Policy** — after the deploy, browse the
   live site (home, journal, a post, authentication) with the browser
   console open and with the trackers running. Every
   `[Report Only] Refused to …` message names a host the GTM container or a
   page needs: add it to the right directive in `CSP` (`next.config.ts`).
   Once nothing is reported, change `CSP_HEADER` to
   `"Content-Security-Policy"`.
6. **Google Analytics 4** — nothing to do while GA4 runs from the CMS. If it
   ever moves out, clear the gtag ID in CMS → Settings → Analytics and set
   `NEXT_PUBLIC_GA_ID` in Amplify (production only).

## Structure

Follows the TOMO Studio conventions.

| Path                    | Holds                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/<page>/page.tsx`   | Route entry: fetches data, exports `generateMetadata` and `revalidate`. No UI.                                                                                                                                                                                                                                                                                |
| `app/<page>/index.tsx`  | The page's UI, receiving data as props.                                                                                                                                                                                                                                                                                                                       |
| `app/<page>/queries.ts` | That page's GROQ queries.                                                                                                                                                                                                                                                                                                                                     |
| `components/`           | Reusable UI as atoms / molecules / organisms / templates. Never fetches.                                                                                                                                                                                                                                                                                      |
| `utils/fetchPageData/`  | The only door to the CMS for a page. Always includes the site settings and footer.                                                                                                                                                                                                                                                                            |
| `sanity/schemas/`       | Document and field definitions; new schemas must be registered in `index.tsx`.                                                                                                                                                                                                                                                                                |
| `styles/`               | `tailwind.css` holds the design tokens (`@theme`), the custom variants for body state (`hover`, `loaded`, `revealed`, `snapon`, `menu-open`, `h-mid`, `h-less`) and the keyframes; `fonts.ts` the `next/font/local` fonts (files in `fonts/`); `_utils.scss` the body classes the scroll scripts toggle. Components are styled with utilities through `cn()`. |

## Content updates

Pages are on a 60 second ISR timer, with a webhook for immediate updates.
Without the webhook an edit can sit unseen for up to a minute.

To wire it up, in **sanity.io/manage → API → Webhooks**:

| Field       | Value                                   |
| ----------- | --------------------------------------- |
| URL         | `https://<domain>/api/revalidate/`      |
| Dataset     | `production`                            |
| Trigger on  | Create, Update, Delete                  |
| HTTP method | `POST`                                  |
| Secret      | the value of `SANITY_REVALIDATE_SECRET` |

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
- Fonts load through `next/font/local` (`styles/fonts.ts`) with
  `font-display: swap`, so text can show in a fallback face for a moment
  before the webfonts land.
- `robots.txt` is new — the old site had none — and keeps crawlers out of
  `/admin` and `/api`.
- `hreflang` links for the two languages are new.
- The 404 page's logo link is labelled "Herbamojo"; the original labels it
  "Shop Slider", which looks like a copy-paste slip.
- Setting the stockist's slider option to "Disable Slider" gives the plain,
  arrow-only layout its help text describes. The original sets an internal
  layout value its own switch has no branch for, so choosing it there renders
  an empty stockist section.

The original security headers (except `X-Frame-Options`, now `SAMEORIGIN`
rather than `DENY` so the Studio's Presentation tool can frame the site; the
starter's additions are listed under [Template features](#template-features)),
the `/journal/1` redirect, the sitemap's original paths
(`/sitemap-index.xml` and `/sitemap-0.xml`) and the year-long caching of
`/assets/*` all match the old site's Netlify configuration.
