import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { futureDate, service } from "../support/local";

const PAGES = [
  "/",
  "/activities",
  "/activities/private-catamaran-day",
  "/activities/le-morne-sunrise-hike",
  "/services",
  "/services/concierge",
  "/stays",
  "/stays/sample-resort-north",
  "/transport",
  "/transport/chauffeur-suv",
  "/offers",
  "/about",
  "/contact",
  "/legal/terms",
  "/legal/privacy",
  "/legal/cancellation",
  `/cart?item=le-morne-sunrise-hike&date=${futureDate()}&guests=2`,
  "/booking/requested",
  "/admin/login",
];

for (const path of PAGES) {
  test(`accessible and fits a phone: ${path.split("?")[0]}`, async ({ page }) => {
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
  const { data } = await service().from("items").select("slug, type").eq("is_published", true).eq("is_placeholder", true);
  const base = { activity: "/activities", service: "/services", stay: "/stays", vehicle: "/transport" } as const;
  expect(data!.length).toBeGreaterThanOrEqual(17);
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

test("filters, old plan addresses and Book now", async ({ page }) => {
  await page.goto("/sky");
  await expect(page).toHaveURL("/activities?category=sky");
  await expect(page.getByRole("heading", { level: 2, name: "Helicopter Scenic Flight" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Le Morne Sunrise Hike" })).toHaveCount(0);
  await page.goto("/activities?moment=romance");
  await expect(page.getByRole("status")).toHaveText("3 activities");
  await page.goto("/activities");
  await page.getByRole("link", { name: "Book now: Le Morne Sunrise Hike" }).click();
  await expect(page.locator('#reserve input[name="date"]')).toBeFocused();
});

test("SEO: structured data, robots, sitemap, noindex on samples and private pages", async ({ page, request }) => {
  const jsonLd = async () => JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  await page.goto("/activities/le-morne-sunrise-hike");
  const data = await jsonLd();
  expect(data).toMatchObject({ "@type": "TouristTrip", name: "Le Morne Sunrise Hike" });
  expect(data.offers).toBeUndefined(); // sample prices are never published as offers
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.goto("/transport/chauffeur-suv");
  expect((await jsonLd())["@type"]).toBe("Product");

  const robots = await (await request.get("/robots.txt")).text();
  for (const path of ["/admin", "/checkout", "/pay", "/api"]) expect(robots).toContain(`Disallow: ${path}`);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/activities</loc>");
  expect(sitemap).not.toContain("le-morne-sunrise-hike");
  expect((await request.get("/pay/not-a-token")).status()).toBe(404);
});

test("the menu and the vehicle pop-up work from the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Main, mobile" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Main, mobile" })).toBeHidden();

  await page.goto("/activities/le-morne-sunrise-hike");
  const open = page.getByRole("button", { name: "Add a private vehicle" });
  await open.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const results = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});
