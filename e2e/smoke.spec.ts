import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

/**
 * Add every route here (and one example per dynamic route). Journal posts
 * come from the CMS, so the first post on each list is picked up at run time.
 */
const PAGES = [
  "/",
  "/id/",
  "/journal/",
  "/id/journal/",
  "/authentication/",
  "/id/autentikasi/",
]

for (const path of PAGES) {
  test(`${path} loads without errors or serious a11y issues`, async ({
    page,
  }) => {
    const errors: string[] = []
    page.on("pageerror", (e) => errors.push(e.message))
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text())
    })

    const response = await page.goto(path)
    expect(response?.status()).toBeLessThan(400)

    const { violations } = await new AxeBuilder({ page }).analyze()
    const serious = violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.help} (${v.nodes.length}×)`)
    expect(serious).toEqual([])
    expect(errors).toEqual([])
  })
}

for (const list of ["/journal/", "/id/journal/"]) {
  test(`first post on ${list} loads`, async ({ page }) => {
    await page.goto(list)
    // Post links end in a slug; numbered links are the pagination.
    const href = await page
      .locator(`a[href^="${list}"]`)
      .evaluateAll(
        (links, base) =>
          links
            .map((a) => a.getAttribute("href") ?? "")
            .find((h) => h !== base && !/\/\d+\/?$/.test(h)) ?? null,
        list,
      )
    test.skip(!href, `No journal posts listed on ${list}`)

    const response = await page.goto(href as string)
    expect(response?.status()).toBeLessThan(400)
  })
}

test("/llms.txt and /robots.txt respond", async ({ request }) => {
  const robots = await request.get("/robots.txt")
  expect(robots.status()).toBe(200)

  const llms = await request.get("/llms.txt")
  // 404 on staging/preview deploys (NEXT_PUBLIC_NOINDEX=true), like robots.
  expect([200, 404]).toContain(llms.status())
  if (llms.status() === 200) {
    expect(llms.headers()["content-type"]).toContain("text/plain")
    expect(await llms.text()).toContain("## Pages")
  }
})

test("/manifest.webmanifest responds", async ({ request }) => {
  const manifest = await request.get("/manifest.webmanifest")
  expect(manifest.status()).toBe(200)
  expect((await manifest.json()).short_name).toBe("Herbamojo")
})
