import type { Instrumentation } from "next"

/** Discord rejects messages over 2000 characters. */
const DISCORD_LIMIT = 2000

/** Server-only values that must never leave the server in a report. */
const SECRET_ENV = [
  "SANITY_API_READ_TOKEN",
  "SANITY_REVALIDATE_SECRET",
  "ERROR_WEBHOOK_URL",
]

/**
 * Masks anything that looks like a credential: the known secret values,
 * `secret=`/`token=`-style parameters, bearer tokens, credentials inside URLs,
 * webhook URLs and long opaque strings (API keys, JWTs, hex secrets).
 */
function redact(text: string): string {
  let out = text
  for (const name of SECRET_ENV) {
    const value = process.env[name]
    if (value && value.length >= 6) out = out.split(value).join("[redacted]")
  }
  return out
    .replace(
      /([?&;\s"']?(?:secret|token|key|password|passwd|pwd|auth|signature|sig|session|cookie)[\w-]*["']?\s*[=:]\s*["']?)[^&\s"',;]+/gi,
      "$1[redacted]",
    )
    .replace(/\b(Bearer|Basic)\s+[\w\-.~+/=]+/gi, "$1 [redacted]")
    .replace(/(\w+:\/\/)[^\s/@:]+:[^\s/@]+@/g, "$1[redacted]@")
    .replace(
      /https:\/\/[\w.-]*discord(?:app)?\.com\/api\/webhooks\/\S+/gi,
      "[redacted]",
    )
    .replace(/\b(?:sk|pk|rk)[A-Za-z0-9_-]{16,}\b/g, "[redacted]")
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[redacted]")
    .replace(/\b[A-Za-z0-9_-]{40,}\b/g, "[redacted]")
}

const truncate = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text

/**
 * Sends a short summary of every server error to a Discord channel through
 * the webhook in ERROR_WEBHOOK_URL. Production only, and silently off when
 * the variable is not set. Headers (cookies, auth) are never sent.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  const webhook = process.env.ERROR_WEBHOOK_URL
  if (!webhook || process.env.NODE_ENV !== "production") return

  try {
    const err = error instanceof Error ? error : null
    const message = err ? `${err.name}: ${err.message}` : String(error)
    const digest =
      typeof error === "object" && error !== null && "digest" in error
        ? String(error.digest)
        : undefined
    const stack = err?.stack?.split("\n").slice(1, 6).join("\n")
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "herbamojo"

    const lines = [
      `**Server error** on ${site}`,
      `\`${request.method} ${request.path}\``,
      `Route: \`${context.routePath}\` (${context.routeType}${
        context.renderSource ? `, ${context.renderSource}` : ""
      }${context.revalidateReason ? `, revalidate: ${context.revalidateReason}` : ""})`,
      digest ? `Digest: \`${digest}\`` : null,
      `\`\`\`\n${truncate(message, 600)}\n\`\`\``,
      stack ? `\`\`\`\n${truncate(stack, 800)}\n\`\`\`` : null,
    ].filter(Boolean)

    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: truncate(redact(lines.join("\n")), DISCORD_LIMIT),
        // Never ping @everyone/@here or users from an error message.
        allowed_mentions: { parse: [] },
      }),
      signal: AbortSignal.timeout(5000),
    })
  } catch {
    // Reporting must never break or slow the response it is reporting on.
  }
}
