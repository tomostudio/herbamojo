import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, test } from "@playwright/test"

// Axe rules that can only be fixed by changing the visual design (text colours,
// underlined links). The design is the client's call, so these are not checked.
const DESIGN_RULES = ["color-contrast", "link-in-text-block"]

/**
 * Every page loads behind an overlay and fades its content in once its loader
 * puts `loaded` on the body; the home and authentication pages stage further
 * reveals over the next few seconds. Wait until that has finished (no CSS
 * animation or transition running for a second) so axe audits the page people
 * actually see, not a frame halfway through a fade, where colours are blended
 * and only some of the content counts as visible.
 */
async function waitForReveal(page: Page) {
  await page.waitForFunction(() => document.body.classList.contains("loaded"))
  await page.waitForFunction(() => {
    const w = window as Window & { __quietSince?: number }
    const moving = document
      .getAnimations()
      .some(
        (a) =>
          a.playState === "running" &&
          a.effect?.getComputedTiming().iterations !== Number.POSITIVE_INFINITY,
      )
    if (moving) {
      w.__quietSince = undefined
      return false
    }
    w.__quietSince ??= performance.now()
    return performance.now() - w.__quietSince >= 1000
  })
}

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
    await waitForReveal(page)

    const { violations } = await new AxeBuilder({ page })
      .disableRules(DESIGN_RULES)
      .analyze()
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
