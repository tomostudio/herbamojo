"use client"
// Kept out of the React Compiler: it keeps the last live router context in a
// ref during render.
"use no memo"

import { useIsPresent } from "motion/react"
import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import { type ReactNode, useContext, useRef } from "react"

/**
 * While a page plays its EXIT animation it keeps rendering its own content
 * (the router context it had while present) instead of the next route's.
 * While the page is present the context stays live, so `router.refresh()` —
 * the Sanity Presentation preview, Server Actions — updates the page; the old
 * version froze it forever, so a refresh never reached the page.
 */
const FrozenRoute = ({ children }: { children: ReactNode }) => {
  const context = useContext(LayoutRouterContext)
  const isPresent = useIsPresent()
  const lastPresent = useRef(context)
  if (isPresent) lastPresent.current = context
  const value = isPresent ? context : lastPresent.current

  if (!value) return <>{children}</>

  return (
    <LayoutRouterContext.Provider value={value}>
      {children}
    </LayoutRouterContext.Provider>
  )
}

export default FrozenRoute
