import type { NextConfig } from "next"

const isDev = process.env.NODE_ENV !== "production"

/**
 * Content-Security-Policy for the site (not the Studio at /admin, which needs
 * its own rules), from the TOMO starter plus the trackers this site loads
 * (Tag Manager, gtag, Meta Pixel). Static pages can't carry per-request
 * nonces, so inline scripts are allowed.
 *
 * Sent as Content-Security-Policy-Report-Only: browsers report violations in
 * the console but block nothing. The Tag Manager container can inject tags
 * from hosts that are not known here, so enforcing it straight away could
 * silently break tracking. Once the console on the live site shows no CSP
 * reports, switch CSP_HEADER to "Content-Security-Policy".
 * ADD THE HOST HERE when the site embeds a third-party script, iframe, font
 * or API.
 */
const CSP_HEADER = "Content-Security-Policy-Report-Only"

const CSP = {
  "default-src": ["'self'"],
  "script-src": [
    "'self'",
    "'unsafe-inline'",
    ...(isDev ? ["'unsafe-eval'"] : []),
    "https://www.googletagmanager.com",
    "https://connect.facebook.net",
  ],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": [
    "'self'",
    "data:",
    "blob:",
    "https://cdn.sanity.io",
    "https://*.google-analytics.com",
    "https://*.googletagmanager.com",
    "https://www.facebook.com",
  ],
  "font-src": ["'self'", "data:"],
  "media-src": ["'self'", "https://cdn.sanity.io"],
  "connect-src": [
    "'self'",
    "https://*.sanity.io",
    "wss://*.sanity.io",
    "https://*.google-analytics.com",
    "https://*.analytics.google.com",
    "https://*.googletagmanager.com",
    "https://www.facebook.com",
    "https://connect.facebook.net",
  ],
  "frame-src": ["'self'", "https://www.googletagmanager.com"],
  // The Studio's Presentation tool previews the site in an iframe on the same origin.
  "frame-ancestors": ["'self'"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
}

/**
 * What the original's Netlify _headers file applies to every response, except
 * X-Frame-Options: SAMEORIGIN instead of DENY, because the Studio's
 * Presentation tool (/admin) previews the site in a same-origin iframe. Other
 * sites still cannot frame it. Referrer-Policy stays at the original's
 * "same-origin".
 *
 * Added from the TOMO starter: HSTS (without includeSubDomains/preload, which
 * would also force HTTPS on every herbamojo.id subdomain and are hard to take
 * back) and a Permissions-Policy for features the site never uses.
 */
const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
]

const nextConfig: NextConfig = {
  // Internal hrefs are type-checked against the app's routes
  // (`npm run typecheck` runs `next typegen` first).
  typedRoutes: true,
  poweredByHeader: false,
  // React Compiler (needs `babel-plugin-react-compiler`) in opt-in mode: only
  // components or hooks that start with the "use memo" directive are
  // compiled. The site's scroll/GSAP interactions lean on refs and effects
  // whose timing must not change, so nothing is compiled until a component is
  // opted in and checked on its own.
  reactCompiler: { compilationMode: "annotation" },
  // The original Gatsby build emits trailing slashes on every page URL.
  trailingSlash: true,
  // Its "development" export points at raw TypeScript source, which
  // Turbopack's dev server otherwise refuses to load — taking the Studio,
  // and every route compiled after it, down with a 500.
  transpilePackages: ["@sanity/workbench"],
  experimental: {
    // There is a root layout per language (app/(en), app/(id)), so URLs that
    // match no route are rendered by app/global-not-found.tsx instead.
    globalNotFound: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/images/**",
      },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        source: "/((?!admin).*)",
        headers: [
          {
            key: CSP_HEADER,
            value: Object.entries(CSP)
              .map(([k, v]) => `${k} ${v.join(" ")}`)
              .join("; "),
          },
        ],
      },
      {
        // The original caches these for a year. Next already does that for
        // its own build output; these are the files served straight from
        // public/, which were being re-fetched on every visit.
        source: "/assets/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ]
  },
  async redirects() {
    // Page one of the journal lives at the bare path; the original redirects
    // the numbered form to it rather than serving or 404ing it.
    return [
      { source: "/journal/1", destination: "/journal", permanent: true },
      { source: "/id/journal/1", destination: "/id/journal", permanent: true },
    ]
  },
}

export default nextConfig
