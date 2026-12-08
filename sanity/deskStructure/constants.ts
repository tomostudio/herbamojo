// One document each, opened by fixed id from the desk structure. Studio can't
// create, duplicate or delete them (see `sanity.config.tsx`).
export const singletonTypes = new Set(["generalSettings", "footer", "home"])

// Types placed by hand in a section below. Listed here so the automatic
// document type list doesn't show them a second time.
export const hiddenDocumentTypes = [...singletonTypes, "post"]
