# Herbamojo

This project follows the **TOMO stack** (Next.js App Router + Sanity + Tailwind v4 + Biome), brought in line
with the `tomostudio/next-interactive-starter` template. The full conventions live in the studio's global
`tomo-stack.md` rules; this file records the template rules, the **deviations** from them and what is
specific to this project. `AGENTS.md` holds the same rules for other agents.

## Template rules (required)

- GROQ queries always use `defineQuery(...)` in `queries.ts`, written so TypeGen can resolve them statically
  (one constant per language, values passed as `$params`). After changing a schema or query, run
  `npm run typegen` and commit `sanity.types.ts` + `sanity/schema.json` (CI fails when they are out of sync).
- CMS data only goes through `fetchPageData` / `sanityFetch` (`sanity/lib/fetch.ts`), which handles cache tags
  and draft mode. Never call `client.fetch` directly.
- Draft mode embeds invisible markers (stega) in CMS strings. Strings used for LOGIC (class names, URLs,
  colours, comparisons, keys) must be excluded in `stegaFilter` (`sanity/lib/fetch.ts`) or go through
  `stegaClean(...)` from `next-sanity`; metadata already uses `stega: false`.
- New page or document type → add it to `presentationTool` (`sanity.config.tsx`: `mainDocuments` +
  `locations`), the sitemap (`app/sitemap-urls.ts`), `pathsFor` in `app/api/revalidate/route.ts` and `PAGES`
  in `e2e/smoke.spec.ts`.
- `typedRoutes` is on: internal `href`s are type-checked. Hrefs built at run time (CMS slugs/links) are cast
  with `as Route` (`import type { Route } from "next"`).
- CMS images render through `SanityImage` (`@/components/atoms/sanity-image`) with a real `sizes` value and
  `preload` only on the page's LCP image.
- Sanity rich text renders through `RichText` (`@/components/molecules/rich-text`), never `PortableText`
  directly: its annotations become `Link`s and its images `SanityImage`s.
- New links go through `Link` (`@/components/atoms/link`), which handles external/new-tab, `mailto:`/`tel:`
  and `aria-current`.
- Security headers live in `next.config.ts`. When the site embeds a third-party script, iframe, font or API,
  add its host to the right `CSP` directive.

## Deviations from the TOMO stack

- **Never change markup, classes, styles or animations as part of tooling work** — the site must look and
  move exactly as it does (it reproduces the original Gatsby build).
- **npm**, not yarn.
- **React Compiler is on (`reactCompiler: true`) with per-file opt-outs**: files whose scroll/GSAP/lottie/Glide
  interactions rely on refs, effect timing or DOM changes made outside React start with a module-level
  `"use no memo"` directive (home and authentication pages, popup, ingredient selector, shop/stockist sliders,
  `usePageLoader`, the page-transition HOCs). New code like that opts out the same way; check animations in a
  preview before removing an opt-out. `useMemo`/`useCallback` in existing code stay.
- **CSP is Report-Only** (`CSP_HEADER` in `next.config.ts`) until the live console shows no reports — the GTM
  container can inject tags from hosts not listed. HSTS has no `includeSubDomains`/`preload`, and
  `Referrer-Policy` stays at the original's `same-origin`.
- **No Lenis, no `@gsap/react`**: the pages run their own scroll-snap/scroll scripts (`utils/interactions`).
  GSAP is imported straight from `gsap` where it is used.
- **Skip link targets `#main` inside `<main>`, not `<main id="main">`**: each page's `<main>` keeps its own id,
  which its page loader and scroll snap look up, so `id="main"` sits on the layout's content container
  (`components/templates/layout.tsx`). The link (`app/wrapper.tsx`) moves focus without changing the URL hash.
  The global `:focus-visible` outline lives in the base layer, so controls with `focus:outline-none` keep it.
- **`SanityImage` keeps the site's own wrapper markup** (spacer + `fill` image), not the starter's bare
  `<img>`; its `alt` is a required prop rather than read from the CMS. The blur placeholder comes from
  `image.lqip`, so every image in a query is projected with `IMAGE_FIELDS` (`sanity/lib/projections.ts`).
- **Existing links stay on `next/link` / `<a>`**; `Link` is for new code.
- **Analytics** come from CMS → Settings → Analytics (Tag Manager, gtag, Meta Pixel —
  `components/atoms/analytics.tsx`). The starter's GA4 (`NEXT_PUBLIC_GA_ID`) is wired but must stay empty
  while gtag runs from the CMS, or visits are counted twice.
- **Biome's `useTailwindSortedClasses` is off**: Biome 2.6 sorts differently and reordering classes inside
  `cn()` can change which conflicting class tailwind-merge keeps.
- **Two root layouts** (`app/(en)`, `app/(id)`) sharing `app/root-document.tsx`, so each language serves its
  own `<html lang>`; URLs matching no route render `app/global-not-found.tsx`.
- **`trailingSlash: true`**, like the original; the Sanity webhook URL must end in `/api/revalidate/`.

## Project notes

- Bilingual (English at `/`, Indonesian at `/id`); journal posts hold both languages in one document.
- Manual setup that needs access outside the repo: "Manual setup (secrets and access)" in `README.md`.
