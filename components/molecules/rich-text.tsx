import {
  PortableText,
  type PortableTextComponents,
  type PortableTextMarkComponentProps,
} from "@portabletext/react"
import { stegaClean } from "next-sanity"

import Link from "@/components/atoms/link"
import SanityImage from "@/components/atoms/sanity-image"
import type { PortableRichText, SanityImage as SanityImageType } from "@/types"

type LinkMark = { _type: "link"; href?: string; blank?: boolean }
type EmailMark = { _type: "email"; email?: string }
type PhoneMark = { _type: "phone"; number?: string }

/**
 * The defaults every rich text field shares: annotations become real links
 * through `Link` (external → new tab, mailto:/tel: → plain <a>, internal →
 * next/link) and images render through `SanityImage`.
 */
const baseComponents: PortableTextComponents = {
  types: {
    image: ({ value }: { value: SanityImageType }) =>
      value?.asset ? (
        <SanityImage image={value} alt={value.alt ?? ""} sizes="100vw" />
      ) : null,
  },
  marks: {
    link: ({ value, children }: PortableTextMarkComponentProps<LinkMark>) => {
      // Hrefs drive navigation, so keep draft-mode edit markers out of them.
      const href = stegaClean(value?.href)?.trim()
      if (!href) return <>{children}</>
      return (
        <Link href={href} newTab={stegaClean(value?.blank) === true}>
          {children}
        </Link>
      )
    },
    email: ({ value, children }: PortableTextMarkComponentProps<EmailMark>) => {
      const email = stegaClean(value?.email)?.trim()
      if (!email) return <>{children}</>
      return <Link href={`mailto:${email}`}>{children}</Link>
    },
    phone: ({ value, children }: PortableTextMarkComponentProps<PhoneMark>) => {
      const number = stegaClean(value?.number)?.replace(/[^\d+]/g, "")
      if (!number) return <>{children}</>
      return <Link href={`tel:${number}`}>{children}</Link>
    },
  },
}

/**
 * A field's own renderers win per type/mark; everything else (block, list,
 * hardBreak, …) passes straight through to PortableText.
 */
function withOverrides(
  overrides: PortableTextComponents | undefined,
): PortableTextComponents {
  if (!overrides) return baseComponents
  return {
    ...overrides,
    types: { ...baseComponents.types, ...overrides.types },
    marks: { ...baseComponents.marks, ...overrides.marks },
  }
}

type RichTextProps = {
  value: PortableRichText | null | undefined
  /** Per-field renderers (layout of images, lists, …) on top of the defaults. */
  components?: PortableTextComponents
}

/** Every Sanity rich text field renders through this component. */
const RichText = ({ value, components }: RichTextProps) => {
  if (!value?.length) return null
  return <PortableText value={value} components={withOverrides(components)} />
}

export default RichText
