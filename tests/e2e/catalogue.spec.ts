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

test("every activity shows TBC values and asks for a request", async ({ page }) => {
  const { data } = await service().from("items").select("slug").eq("type", "activity").eq("is_published", true).not("slug", "like", "fx-%");
  expect(data).toHaveLength(14);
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
