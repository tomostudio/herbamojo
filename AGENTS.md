<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project rules (TOMO stack, from `tomostudio/next-interactive-starter`)

- GROQ queries always use `defineQuery(...)` in the page's `queries.ts`, written so Sanity TypeGen can resolve them statically (no runtime-built strings: one constant per language, values passed as `$params`). After changing a schema or query run `npm run typegen` and commit `sanity.types.ts` + `sanity/schema.json` — CI fails when they are out of date.
- CMS data only goes through `fetchPageData` / `sanityFetch` (`sanity/lib/fetch.ts`), which adds the `_type` cache tags and handles draft mode. Never call `client.fetch` directly.
- In draft mode (Studio → Presentation) CMS strings carry invisible edit markers. Strings used for logic (class names, URLs, colours, comparisons) must be excluded in `stegaFilter` (`sanity/lib/fetch.ts`) or go through `stegaClean(...)`; metadata already fetches with `stega: false`.
- New page or document type → add it to `presentationTool` (`sanity.config.tsx`), the sitemap (`app/sitemap-urls.ts`), `pathsFor` in `app/api/revalidate/route.ts` and `PAGES` in `e2e/smoke.spec.ts`.
- The React Compiler is on for every component. Files whose scroll/GSAP/lottie/Glide interactions rely on refs, effect timing or DOM changes made outside React opt out with a module-level `"use no memo"` directive; check animations in a preview before removing one.
- CMS images in a query are projected with `IMAGE_FIELDS` (`sanity/lib/projections.ts`) so `SanityImage` gets its LQIP blur placeholder.
- `typedRoutes` is on: hrefs built at run time (CMS slugs and links) are cast with `as Route` (`import type { Route } from "next"`).
- CMS images render through `SanityImage` (`components/atoms/sanity-image.tsx`) with a real `sizes`; new links go through `Link` (`components/atoms/link.tsx`). Existing links stay as they are. Sanity rich text renders through `RichText` (`components/molecules/rich-text.tsx`), never `PortableText` directly.
- Security headers and the Content-Security-Policy live in `next.config.ts`. The CSP is Report-Only for now; a new third-party host (script, iframe, font, API) goes into the right `CSP` directive.
- Analytics come from the CMS (`components/atoms/analytics.tsx`); keep `NEXT_PUBLIC_GA_ID` empty while gtag runs from there.
- Never change markup, classes, styles or animations as part of tooling work — the site must look exactly as it does. Don't add Lenis or another scroll layer, and leave Biome's Tailwind class sorting off.
- Package manager: npm. Node: `.nvmrc` (24).
- `CLAUDE.md` lists the template rules and every deviation from the TOMO starter.

## Manual setup that needs access outside the repo

See "Manual setup (secrets and access)" in `README.md`: the Viewer token (`SANITY_API_READ_TOKEN`) in Amplify, Sanity CORS origins with credentials for each domain, the GitHub Actions secrets for the CI build, and committing the first `npm run typegen` output.
