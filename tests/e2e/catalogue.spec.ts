import { expect, test, type Page } from "@playwright/test";
import { ensureFixtures, futureDate, hideFixtures, service } from "../support/local";
import { bookingFor, choose, fillDetails, signIn, uniqueEmail } from "./helpers";

const OCEAN = [
  "Private Catamaran 5 Island Tour",
  "Private Cataspeed 5 Island Tour",
  "Private Speedboat 5 Island Tour",
  "Tube Riding",
  "Parasailing",
  "Undersea Walk",
  "Dolphin Watching",
];
const ISLAND = [
  "Guided City Tour, Port Louis",
  "Horse Racing Experience at Champ de Mars",
  "Le Pouce Mountain Hiking",
  "Pieter Both Hiking",
  "Minissy Waterfall",
  "Alexander Waterfall",
  "Le Morne Brabant Mountain Climbing",
];

/** Card titles, leaving out the test fixtures. */
async function cards(page: Page) {
  const titles = await page.locator("article.card h2").allTextContents();
  return titles.filter((t) => !t.startsWith("Fixture"));
}

const tabs = (page: Page, collection: string) =>
  page.getByRole("navigation", { name: `${collection} sub-categories` }).getByRole("link").allTextContents();

test("only the supplied catalogue is listed, under the right sub-categories", async ({ page, request }) => {
  await page.goto("/activities");
  expect((await cards(page)).sort()).toEqual([...OCEAN, ...ISLAND].sort());

  await page.goto("/activities?category=ocean");
  expect(await tabs(page, "Ocean")).toEqual(["All Ocean", "Cruises & Charters", "Thrills on the Water", "Beneath the Surface"]);
  expect(await cards(page)).toEqual(OCEAN);

  await page.goto("/activities?category=island");
  expect(await tabs(page, "Island")).toEqual(["All Island", "Private Journeys", "Nature & Adventure", "Taste of Mauritius"]);
  expect(await cards(page)).toEqual(ISLAND);

  for (const gone of ["private-catamaran-day", "helicopter-scenic-flight", "couples-spa-ritual", "mauritian-street-food"]) {
    expect((await request.get(`/activities/${gone}`)).status()).toBe(404);
  }
});

test("street food is part of the city tour, not an activity", async ({ page }) => {
  await page.goto("/activities?category=island&sub=taste-of-mauritius");
  await expect(page.locator("article.card")).toHaveCount(0);
  await expect(page.getByText("Part of the Guided City Tour, Port Louis")).toBeVisible();
  await page.getByRole("link", { name: "See the tour" }).click();
  await expect(page).toHaveURL(/guided-city-tour-port-louis#mauritian-street-food$/);
  const part = page.getByRole("region", { name: "Mauritian Street Food Experience" });
  await expect(part).toContainText("whether it is included: TBC");
});

test("Sky is coming soon: sub-categories, no experiences, no prices", async ({ page }) => {
  await page.goto("/activities?category=sky");
  const main = page.getByRole("main");
  for (const name of ["Helicopter", "Adrenaline", "Also from the air"]) {
    await expect(main.getByRole("heading", { name })).toBeVisible();
  }
  await expect(main.locator("article.card")).toHaveCount(0);
  await expect(main).not.toContainText("€");
  await expect(main.getByRole("link", { name: "Speak to a Planner" })).toBeVisible();
});

const COMING_SOON = "dolphin-watching";

test("every bookable activity shows TBC values and asks for a request", async ({ page }) => {
  const { data } = await service()
    .from("items")
    .select("slug")
    .eq("type", "activity")
    .eq("is_published", true)
    .eq("status", "live")
    .not("slug", "like", "fx-%");
  expect(data).toHaveLength(13); // all but Dolphin Watching
  for (const { slug } of data!) {
    await page.goto(`/activities/${slug}`);
    const facts = page.locator("dl");
    await expect(facts).toContainText("Price TBC");
    await expect(facts).toContainText("DurationTBC");
    await expect(facts).toContainText("Maximum guestsTBC");
    await expect(facts).toContainText("Request to book, confirmed by a planner");
    await expect(page.locator("#reserve").getByRole("button", { name: "Request to book" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reserve now" })).toHaveCount(0);
    await expect(page.locator("#reserve").getByRole("checkbox", { name: "Add private transport" })).toBeVisible();
  }
});

test("every activity has a Questions section, answered from its own data", async ({ page }) => {
  const { data } = await service().from("items").select("slug, status").eq("type", "activity").eq("is_published", true).not("slug", "like", "fx-%");
  expect(data).toHaveLength(14);
  for (const { slug, status } of data!) {
    await page.goto(`/activities/${slug}`);
    const faq = page.getByRole("region", { name: "Questions" });
    const questions = faq.locator("summary");
    expect(await questions.count(), slug).toBeGreaterThanOrEqual(status === "live" ? 10 : 4);
    for (const summary of await questions.all()) {
      await summary.click();
      await expect(summary.locator("xpath=following-sibling::p")).not.toBeEmpty();
    }
    // Nothing is promised for values that were never supplied.
    const text = await faq.innerText();
    expect(text, slug).not.toMatch(/€/);
    if (status === "live") {
      expect(text, slug).toContain("The price is still to be confirmed");
      expect(text, slug).toContain("The duration is still to be confirmed");
      expect(text, slug).toContain("Toyota Voxy (4 to 5 passengers)");
      expect(text, slug).toContain("Toyota Hiace 15-seater van (15 passengers)");
    }
  }
});

test("the FAQs follow the data: a priced activity answers with its price, and extra questions are kept", async ({ page }) => {
  await page.goto("/activities/fx-hike");
  const faq = page.getByRole("region", { name: "Questions" });
  await expect(faq).toContainText("From €90 per person. Prices are in euros.");
  await expect(faq).toContainText("You pay a 30% deposit when you book and the balance 7 days before the date.");
  await expect(faq).toContainText("Up to 8 guests.");
  await expect(faq).not.toContainText("The price is still to be confirmed");
});

test("package and street-food questions appear where they apply", async ({ page }) => {
  await page.goto("/activities/private-speedboat-5-island-tour");
  await expect(page.getByRole("region", { name: "Questions" })).toContainText("Tube Riding, Parasailing, Undersea Walk");
  await expect(page.getByRole("region", { name: "Questions" })).not.toContainText(/saves/);
  await page.goto("/activities/tube-riding");
  await expect(page.getByRole("region", { name: "Questions" })).toContainText("pair it with a cruise (Private Catamaran 5 Island Tour");
  await page.goto("/activities/guided-city-tour-port-louis");
  await expect(page.getByRole("region", { name: "Questions" })).toContainText(
    "The Mauritian Street Food Experience is available within this experience. Its price, and whether it is included, are still to be confirmed.",
  );
  await page.goto("/activities/le-pouce-mountain-hiking");
  await expect(page.getByRole("region", { name: "Questions" })).not.toContainText(/combine|Street Food/);
});

test("Dolphin Watching is listed as coming soon: no price, no booking", async ({ page, request }) => {
  await page.goto("/activities?category=ocean");
  const card = page.locator("article.card", { hasText: "Dolphin Watching" });
  await expect(card).toContainText("Coming soon");
  await expect(card).not.toContainText(/TBC|€/); // no price
  await expect(card.getByRole("link", { name: /Request to book|Reserve now/ })).toHaveCount(0);
  await expect(card.getByRole("link", { name: "Discover Dolphin Watching" })).toBeVisible();
  expect(await tabs(page, "Ocean")).toContain("Beneath the Surface"); // still reachable

  await page.goto(`/activities/${COMING_SOON}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dolphin Watching");
  const panel = page.locator("#reserve");
  await expect(panel).toContainText("coming soon and cannot be booked yet");
  await expect(panel.locator("form")).toHaveCount(0);
  await expect(page.locator("dl")).toContainText("BookingComing soon");
  // Nothing to confirm yet, so the page itself marks nothing TBC (the related cards below are other activities).
  for (const own of [page.locator("dl"), page.locator("#reserve"), page.locator("main header")]) {
    await expect(own).not.toContainText(/TBC|€/);
  }
  await expect(page.getByRole("main")).not.toContainText("Details marked TBC");
  await expect(page.getByRole("heading", { name: /^(Not included|Included)$/ })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Questions" })).toContainText("Can I book Dolphin Watching yet?");

  // Not even a hand-made booking link works.
  await page.goto(`/cart?item=${COMING_SOON}&date=${futureDate()}&guests=2`);
  await expect(page.getByText("This is coming soon.")).toBeVisible();
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(COMING_SOON);
});


test("a thrill can be added to a cruise; no saving is claimed while the discount is TBC", async ({ page }) => {
  await page.goto("/activities/parasailing");
  const pair = page.getByRole("region", { name: "Pair it with a cruise" });
  await expect(pair).not.toContainText(/save/i);
  await pair.getByRole("link", { name: "Private Speedboat 5 Island Tour" }).click();
  const panel = page.locator("#reserve");
  await expect(panel.getByRole("radio", { name: /Parasailing/ })).toBeChecked();
  await expect(panel.getByRole("radio")).toHaveCount(4); // none + the three thrills
  await expect(panel).not.toContainText(/sav(e|ing)/i);
  await expect(panel).toContainText("Package price TBC");

  const email = uniqueEmail();
  await panel.locator('input[name="date"]').fill(futureDate());
  await panel.getByRole("button", { name: "Request to book" }).click();
  await expect(page.getByText("Add-on activity: Parasailing")).toBeVisible();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page).toHaveURL(/\/booking\/requested/);
  const [booking] = await bookingFor(email);
  const parasailing = await service().from("items").select("id").eq("slug", "parasailing").single();
  expect(booking).toMatchObject({ status: "requested", total: null, package_item_id: parasailing.data!.id });
});

test.describe("once prices and the discount are set", () => {
  test.beforeAll(() => ensureFixtures(["fx-cruise", "fx-thrill"]));
  test.afterAll(async () => {
    await service().from("package_rules").update({ discount_type: null, discount_value: null }).eq("id", true);
    await hideFixtures(["fx-cruise", "fx-thrill"]);
  });

  test("the saving shows and is what the guest pays", async ({ page }) => {
    await signIn(page);
    await page.goto("/admin/add-ons");
    await page.getByLabel("Discount type").selectOption("percent");
    await page.getByLabel("Discount value").fill("10");
    await page.getByRole("button", { name: "Save package discount" }).click();
    await expect(page.getByRole("status").filter({ hasText: "saving now shows" })).toBeVisible();

    await page.goto("/activities/fx-thrill");
    await expect(page.getByRole("region", { name: "Pair it with a cruise" })).toContainText("save 10%");

    const email = uniqueEmail();
    const panel = await choose(page, "/activities/fx-cruise", futureDate(), 2);
    await expect(panel).toContainText("save 10%");
    await panel.getByRole("radio", { name: /Fixture Thrill/ }).check();
    await expect(panel).toContainText("Package saving−€70");
    await expect(panel).toContainText("Package total€630");
    await panel.getByRole("button", { name: "Reserve now" }).click();
    await expect(page.getByText("Package saving")).toBeVisible();
    await fillDetails(page, email);
    await page.getByRole("button", { name: "Continue to payment" }).click();
    await page.getByRole("button", { name: "Pay €189" }).click();
    await expect(page).toHaveURL(/\/booking\/confirmation\//);
    await expect(page.getByRole("main")).toContainText("Add-on activity: Fixture Thrill€100");
    const [booking] = await bookingFor(email);
    expect(booking).toMatchObject({ status: "deposit_paid", total: 630, deposit: 189 });
  });
});
