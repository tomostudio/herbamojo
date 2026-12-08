"use client"

import "@/styles/main.scss"
import "@/styles/tailwind.css"

import ErrorView from "@/components/organisms/error-view"
import { fontVariables } from "@/styles/fonts"

/**
 * Replaces the whole root layout when it crashes, so it renders its own
 * <html>/<body> and leans on nothing that might be what crashed (the root
 * document, the page loader, Sanity data). It shows the same "Oops" view as
 * the route error boundaries (app/(en)/error.tsx, app/(id)/error.tsx).
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en" className={fontVariables}>
      {/* No page loader runs here, so the body starts in the `loaded` state
          that unlocks scrolling (styles/_utils.scss). */}
      <body className="loaded">
        <main>
          <ErrorView title="Oops" text="Something went wrong.">
            <button type="button" onClick={reset}>
              Try again
            </button>
          </ErrorView>
        </main>
      </body>
    </html>
  )
}
