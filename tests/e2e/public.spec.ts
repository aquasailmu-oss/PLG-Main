import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { futureDate, service } from "../support/local";
import { WITHDRAWN_ITEMS } from "../../lib/withdrawn";

const PAGES = [
  "/",
  "/activities",
  "/activities?category=ocean",
  "/activities?category=island&sub=taste-of-mauritius",
  "/activities/private-catamaran-5-island-tour",
  "/activities/parasailing",
  "/activities/le-pouce-mountain-hiking",
  "/stays",
  "/transport",
  "/offers",
  "/about",
  "/contact",
  "/faq",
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
    // Scroll reveals fade in; let running transitions finish so contrast is measured at rest.
    await page.waitForTimeout(150);
    await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))));
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("every activity has a details page and a card; the only other item is the airport transfer", async ({ page, request }) => {
  const { data } = await service().from("items").select("slug, type").eq("is_published", true).not("slug", "like", "fx-%")
    .not("slug", "in", `(${WITHDRAWN_ITEMS.join(",")})`);
  const activities = data!.filter((i) => i.type === "activity");
  expect(activities).toHaveLength(12);
  expect(data!.filter((i) => i.type !== "activity").map((i) => i.slug)).toEqual(["airport-transfers"]);
  await page.goto("/activities");
  for (const item of activities) {
    await expect(page.locator(`a[href="/activities/${item.slug}"]`).first()).toBeAttached();
    expect((await request.get(`/activities/${item.slug}`)).status()).toBe(200);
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
  await page.goto("/ocean");
  await expect(page).toHaveURL("/activities?category=ocean");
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

  const robots = await (await request.get("/robots.txt")).text();
  for (const path of ["/admin", "/checkout", "/pay", "/api"]) expect(robots).toContain(`Disallow: ${path}`);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/activities</loc>");
  expect(sitemap).not.toContain("pieter-both-hiking");
  expect((await request.get("/pay/not-a-token")).status()).toBe(404);
});

test("Stays is coming soon: in the menu, with no listings, prices, filters or booking", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Stays" }).click();
  await expect(page).toHaveURL("/stays");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Coming soon");
  const main = page.getByRole("main");
  await expect(main.locator("article")).toHaveCount(0);
  await expect(main.locator("select")).toHaveCount(0); // no filters
  await expect(main.getByRole("button")).toHaveText(["Tell me when stays launch"]);
  await expect(main).not.toContainText(/€|from \d|per night|resort|villa|hotel|apartment|reserve|book now|enquire/i);
  await expect(main.locator('a[href*="/stays/"], a[href*="book"]')).toHaveCount(0);
  await expect(main.getByRole("link", { name: "Speak to a Planner" })).toBeVisible();
});

test("launch news for Stays: one address, one entry, kept for the planner", async ({ page }) => {
  const email = `launch-${Date.now()}@example.test`;
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.goto("/stays");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Tell me when stays launch" }).click();
    await expect(page.getByRole("status")).toContainText("We will email you once, when stays launch", { timeout: 10_000 });
  }
  const { data } = await service().from("launch_signups").select("*").eq("email", email);
  expect(data).toHaveLength(1);
  await page.goto("/stays");
  await page.getByLabel("Email").fill("not an address");
  await page.getByRole("button", { name: "Tell me when stays launch" }).click();
  await expect(page.getByLabel("Email")).toBeFocused(); // the browser stops it
});

test("old addresses of removed pages go where they should", async ({ request }) => {
  const go = async (path: string) => {
    const res = await request.get(path, { maxRedirects: 0 });
    return [res.status(), new URL(res.headers().location ?? "/none", "http://x").pathname];
  };
  expect(await go("/services")).toEqual([308, "/"]);
  expect(await go("/services/concierge")).toEqual([308, "/"]);
  expect(await go("/services/airport-transfers")).toEqual([308, "/transport"]);
  expect(await go("/stays/sample-resort-north")).toEqual([308, "/stays"]);
  expect(await go("/transport/chauffeur-suv")).toEqual([308, "/transport"]);
});

test("Services is gone from the menu, footer, sitemap and home page", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/services"], a[href^="/services/"]')).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /services/i })).toHaveCount(0);
  await expect(page.getByRole("main")).not.toContainText(/services?\b|chauffeur|concierge|private guides/i);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toMatch(/services/);
  expect(sitemap).toMatch(/\/transport</);
  expect(sitemap).toMatch(/\/stays</);
});

test("the Transport page offers only the Voxy and the Hiace, and the airport transfer", async ({ page }) => {
  await page.goto("/transport");
  const fleet = page.getByRole("region", { name: "Our vehicles" });
  await expect(fleet.getByRole("heading", { level: 3 })).toHaveText(["Toyota Voxy", "Toyota Hiace 15-seater van"]);
  await expect(fleet).toContainText("4 to 5 passengers");
  await expect(fleet).toContainText("15 passengers");
  await expect(page.getByRole("heading", { name: "Airport transfer" })).toBeVisible();
  await expect(page.getByRole("main")).toContainText("Sir Seewoosagur Ramgoolam International Airport");
});

test("no other vehicle types or unconfirmed airport promises are stated anywhere", async ({ page }) => {
  const banned = /saloon|\bsuv\b|minivan|mini-van|sedan|limousine|coach|minibus|\bbus\b|chauffeur|meet[ -]and[ -]greet|waiting time|flight tracking/i;
  for (const path of ["/", "/transport", "/activities", "/activities/parasailing", "/stays", "/about", "/contact"]) {
    await page.goto(path);
    const transport = page.locator("#reserve").getByRole("checkbox", { name: "Add private transport" });
    if (await transport.count()) await transport.check(); // the open vehicle and airport options count too
    await expect(page.locator("body")).not.toContainText(banned);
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

test("the FAQ page is linked from the footer and not from the header", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner").getByRole("link", { name: "FAQ" })).toHaveCount(0);
  await page.getByRole("contentinfo").getByRole("link", { name: "FAQ" }).click();
  await expect(page).toHaveURL("/faq");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Frequently asked questions");
  await page.getByText("Do I pay a deposit?").click();
  await expect(page.getByText("you pay a 30% deposit with your request", { exact: false })).toBeVisible();
});
