import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { futureDate, service } from "../support/local";

const PAGES = [
  "/",
  "/activities",
  "/activities?category=ocean",
  "/activities?category=island&sub=taste-of-mauritius",
  "/activities?category=sky",
  "/activities/private-catamaran-5-island-tour",
  "/activities/parasailing",
  "/activities/guided-city-tour-port-louis",
  "/services",
  "/services/concierge",
  "/stays",
  "/transport",
  "/services/airport-transfers",
  "/offers",
  "/about",
  "/contact",
  "/legal/terms",
  "/legal/privacy",
  "/legal/cancellation",
  `/cart?item=private-catamaran-5-island-tour&package=parasailing&date=${futureDate()}&guests=2`,
  "/booking/requested",
  "/admin/login",
];

for (const path of PAGES) {
  test(`accessible and fits a phone: ${path.startsWith("/cart") ? "/cart" : path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.setViewportSize({ width: 390, height: 844 });
    const response = await page.goto(path);
    expect(response!.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("every published item has a details page, a card and a working link", async ({ page, request }) => {
  const { data } = await service().from("items").select("slug, type").eq("is_published", true).not("slug", "like", "fx-%");
  const base = { activity: "/activities", service: "/services" } as const;
  expect(data!.length).toBe(14); // 11 activities and 3 services; no stays or vehicles
  for (const [type, listing] of Object.entries(base)) {
    await page.goto(listing);
    for (const item of data!.filter((i) => i.type === type)) {
      await expect(page.locator(`a[href="${listing}/${item.slug}"]`).first()).toBeAttached();
      expect((await request.get(`${listing}/${item.slug}`)).status()).toBe(200);
    }
  }
});

test("every gallery picture on Home links to a page that exists", async ({ page, request }) => {
  await page.goto("/");
  const tiles = page.getByTestId("gallery").locator("li");
  expect(await tiles.count()).toBeGreaterThanOrEqual(9);
  for (const tile of await tiles.all()) {
    const href = await tile.locator("a").getAttribute("href");
    expect(href).toMatch(/^\/(activities|stays)\//);
    expect((await request.get(href!)).status()).toBe(200);
  }
});

test("old plan addresses and the card button", async ({ page }) => {
  await page.goto("/sky");
  await expect(page).toHaveURL("/activities?category=sky");
  await page.goto("/activities");
  await page.getByRole("link", { name: "Request to book: Pieter Both Hiking" }).click();
  await expect(page.locator('#reserve input[name="date"]')).toBeFocused();
});

test("SEO: structured data, robots, sitemap, noindex on unfinished and private pages", async ({ page, request }) => {
  const jsonLd = async () => JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  await page.goto("/activities/pieter-both-hiking");
  const data = await jsonLd();
  expect(data).toMatchObject({ "@type": "TouristTrip", name: "Pieter Both Hiking" });
  expect(data.offers).toBeUndefined(); // no price yet
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.goto("/services/airport-transfers");
  expect((await jsonLd())["@type"]).toBe("Product");

  const robots = await (await request.get("/robots.txt")).text();
  for (const path of ["/admin", "/checkout", "/pay", "/api"]) expect(robots).toContain(`Disallow: ${path}`);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/activities</loc>");
  expect(sitemap).not.toContain("pieter-both-hiking");
  expect((await request.get("/pay/not-a-token")).status()).toBe(404);
});

test("Stays is coming soon: in the menu, with no listings or forms", async ({ page, request }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Stays" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Coming soon");
  const main = page.getByRole("main");
  await expect(main.locator("article, form")).toHaveCount(0);
  await expect(main).not.toContainText(/resort|villa|hotel|apartment/i);
  await expect(main.getByRole("link", { name: "Speak to a Planner" })).toBeVisible();
  await page.goto("/stays/sample-resort-north");
  await expect(page).toHaveURL("/stays");
  expect((await request.get("/services/chauffeur-transfers")).status()).toBe(404);
});

test("no vehicle types or unconfirmed airport promises are stated", async ({ page }) => {
  for (const path of ["/transport", "/services/airport-transfers", "/services"]) {
    await page.goto(path);
    await expect(page.getByRole("main")).not.toContainText(/saloon|suv|minivan|meet[ -]and[ -]greet|waiting time|flight tracking|chauffeur/i);
  }
});

test("the menu works from the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Main, mobile" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Main, mobile" })).toBeHidden();
});
