/**
 * Fields for an image object: the image itself plus its low-quality
 * placeholder, which SanityImage shows blurred while the image loads. Use it
 * as `"field": field{ ${IMAGE_FIELDS} }`.
 */
export const IMAGE_FIELDS = `..., "lqip": asset->metadata.lqip`
