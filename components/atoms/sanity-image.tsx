"use client"

import Image, { type ImageLoader } from "next/image"
import { stegaClean } from "next-sanity"
import type { CSSProperties } from "react"

import { urlForImage } from "@/sanity/lib/image"
import type { SanityImage as SanityImageType } from "@/types"
import { cn } from "@/utils/cn"

/**
 * Sanity resizes on its own CDN, so Next hands the requested width straight to
 * it rather than proxying through /_next/image.
 */
const sanityLoader: ImageLoader = ({ src, width, quality }) => {
  const url = new URL(src)
  url.searchParams.set("w", String(width))
  url.searchParams.set("q", String(quality ?? 75))
  return url.toString()
}

/** Asset ids carry their dimensions: image-<hash>-<width>x<height>-<ext>. */
function dimensionsFromRef(ref: string | undefined) {
  const match = ref?.match(/-(\d+)x(\d+)-[a-z]+$/)
  if (!match) return null
  return { width: Number(match[1]), height: Number(match[2]) }
}

type SanityImageProps = {
  image: SanityImageType | undefined
  /** Empty for decorative images — the journal cards label themselves. */
  alt: string
  className?: string
  sizes?: string
  /**
   * Lazy by default. The page loader still waits on a lazy image that is on
   * the first screen, so only images that must load wherever they sit need
   * "eager".
   */
  loading?: "eager" | "lazy"
  /** "high" for first-screen images that are not preloaded. */
  fetchPriority?: "high" | "low" | "auto"
  /** Only for a page's single LCP image, such as a journal cover. */
  preload?: boolean
  style?: CSSProperties
}

/**
 * Keeps the GatsbyImage shape the layouts were designed around: a wrapper
 * that takes the caller's classes (size and position), a spacer holding the
 * aspect ratio, and next/image filling it.
 */
const SanityImage = ({
  image,
  alt,
  className,
  sizes = "100vw",
  loading,
  fetchPriority,
  preload = false,
  style,
}: SanityImageProps) => {
  if (!image?.asset) return null

  const dimensions = dimensionsFromRef(image.asset._ref)
  if (!dimensions) return null

  // The blurred low-quality version shows until the image has loaded; the
  // query has to ask for it (IMAGE_FIELDS in sanity/lib/projections.ts).
  const lqip = stegaClean(image.lqip) || undefined

  return (
    <div className={cn("relative block overflow-hidden", className)}>
      <div
        aria-hidden="true"
        style={{
          paddingTop: `${(dimensions.height / dimensions.width) * 100}%`,
        }}
      />
      <Image
        loader={sanityLoader}
        src={urlForImage(image).url()}
        // Draft mode adds invisible edit markers to CMS strings; keep them
        // out of the alt text screen readers announce.
        alt={stegaClean(alt)}
        fill
        placeholder={lqip ? "blur" : "empty"}
        blurDataURL={lqip}
        sizes={sizes}
        loading={loading}
        fetchPriority={fetchPriority}
        preload={preload}
        style={style}
      />
    </div>
  )
}

export default SanityImage
