"use client"

import { usePathname } from "next/navigation"
import type { MouseEvent, ReactNode } from "react"
import { Suspense, useEffect } from "react"

import PageAnimatePresence from "@/components/organisms/HOC/page-animate-presence"
import PageLoader from "@/components/organisms/page-loader"
import { ContextWrapper } from "@/context/state"

const EXCLUDED_PREFIXES = ["/admin"]

/** Id of the page content inside <main> (components/templates/layout.tsx). */
const MAIN_CONTENT_ID = "main"

/**
 * Moves focus to the page content without touching the URL hash, so the skip
 * link neither adds a history entry (an extra page view for Tag Manager) nor
 * scrolls against the pages' own scroll-snap scripts. The href is the no-JS
 * fallback.
 */
const skipToContent = (event: MouseEvent<HTMLAnchorElement>) => {
  const target = document.getElementById(MAIN_CONTENT_ID)
  if (!target) return
  event.preventDefault()
  target.setAttribute("tabindex", "-1")
  target.focus({ preventScroll: true })
}

const Wrapper = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname()

  useEffect(() => {
    if (!("ontouchstart" in document.documentElement)) {
      document.body.classList.add("onhover")
    }
  }, [])

  if (EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return <>{children}</>
  }

  return (
    <ContextWrapper>
      {/* The first focusable element on every page. */}
      <a
        href={`#${MAIN_CONTENT_ID}`}
        className="skip-link"
        onClick={skipToContent}
      >
        {/^\/id(\/|$)/.test(pathname)
          ? "Langsung ke konten"
          : "Skip to content"}
      </a>
      <div id="MainLayout">
        {/* There is no site-wide header: each page brings its own, since
            they differ per page. The loading overlay takes its place here,
            outside the transition, so it never remounts between routes. */}
        <PageLoader />
        <Suspense fallback={null}>
          <PageAnimatePresence>{children}</PageAnimatePresence>
        </Suspense>
      </div>
    </ContextWrapper>
  )
}

export default Wrapper
