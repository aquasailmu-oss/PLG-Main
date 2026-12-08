import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createBooking, futureDate, itemBySlug, service } from "../support/local";
import { signIn } from "./helpers";

const VIDEO = "dQw4w9WgXcQ";
// 1x1 PNG
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const slug = `e2e-sail-${randomUUID().slice(0, 8)}`;

test.afterAll(async () => {
  const db = service();
  const { data } = await db.from("items").select("id, item_images (path)").eq("slug", slug).maybeSingle();
  if (!data) return;
  const paths = (data.item_images as { path: string }[]).map((i) => i.path);
  if (paths.length) await db.storage.from("item-images").remove(paths);
  await db.from("items").delete().eq("id", data.id);
});

test("admin pages are closed to visitors and to accounts not on the allow-list", async ({ page }) => {
  for (const path of ["/admin", "/admin/bookings", "/admin/items", "/admin/enquiries"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
  const email = `staff-${randomUUID().slice(0, 8)}@example.test`;
  const password = randomUUID();
  const db = service();
  const user = await db.auth.admin.createUser({ email, password, email_confirm: true });
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Sign-in failed" })).toBeVisible();
  await db.auth.admin.deleteUser(user.data.user!.id);
});

test("create an item, add a picture, video, question and blackout date, and publish it", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/items/new");
  await page.getByLabel("Title").fill("E2E Test Sail");
  await page.getByLabel("Web address (slug)").fill(slug);
  await page.getByLabel("Class (must match the type)").selectOption({ label: "Ocean" });
  await page.getByLabel("Sub-category (activities)").selectOption({ label: "Ocean › Beneath the Surface" });
  await page.getByLabel("Price in EUR").fill("40");
  await page.getByLabel("Price unit").selectOption("per_person");
  await page.getByLabel("Booking mode").selectOption({ label: "Instant book: pay online" });
  await page.getByLabel("YouTube link").fill("https://example.com/video");
  await page.getByRole("button", { name: "Create item" }).click();
  await expect(page.getByText("This is not a valid YouTube link")).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("E2E Test Sail"); // nothing typed is lost
  await page.getByLabel("YouTube link").fill("");
  await page.getByRole("button", { name: "Create item" }).click();
  await expect(page).toHaveURL(/\/admin\/items\/[0-9a-f-]{36}$/);

  // Draft: not public.
  expect((await page.request.get(`/activities/${slug}`)).status()).toBe(404);

  const editUrl = page.url();
  await page.getByLabel(/^Published/).check();
  await page.getByRole("button", { name: "Save item" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

  // Published without a video: no Watch section.
  await page.goto(`/activities/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("E2E Test Sail");
  await expect(page.getByRole("heading", { name: "Watch", exact: true })).toHaveCount(0);

  await page.goto(editUrl);
  await page.getByLabel("YouTube link").fill(`https://youtu.be/${VIDEO}`);
  await page.getByRole("button", { name: "Save item" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

  await page.getByLabel(/^Picture \(/).setInputFiles({ name: "sail.png", mimeType: "image/png", buffer: PIXEL });
  await page.getByLabel("Description for screen readers").fill("A sail on the lagoon");
  await page.getByRole("button", { name: "Upload picture" }).click();
  await expect(page.getByRole("img", { name: "A sail on the lagoon" })).toBeVisible();

  await page.getByLabel("New question").fill("Is lunch served?");
  await page.getByLabel("Answer", { exact: true }).last().fill("Ask your planner.");
  await page.getByRole("button", { name: "Add question" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Question saved." })).toBeVisible();

  const blackout = futureDate();
  await page.getByLabel("From", { exact: true }).fill(blackout);
  await page.getByRole("button", { name: "Set dates" }).click();
  await expect(page.getByRole("cell", { name: "Blacked out" })).toBeVisible();

  // The public page shows all of it at once.
  const outside: string[] = [];
  page.on("request", (r) => {
    if (/youtube|youtu\.be|ytimg|googlevideo|doubleclick/.test(new URL(r.url()).hostname)) outside.push(r.url());
  });
  await page.goto(`/activities/${slug}`);
  await expect(page.getByRole("img", { name: "A sail on the lagoon" })).toBeVisible();
  await expect(page.getByText("Is lunch served?")).toBeVisible();
  const facade = page.getByRole("button", { name: "Play video: E2E Test Sail: film" });
  await facade.scrollIntoViewIfNeeded();
  await expect(facade.locator("img")).toHaveAttribute("src", /\/_next\/image\?url=https%3A%2F%2Fi\.ytimg\.com/);
  await expect(facade.locator("img")).toHaveJSProperty("complete", true);
  // Give any stray third-party request time to appear. (Not "networkidle": link prefetches keep that waiting.)
  await page.waitForTimeout(1500);
  await expect(page.locator("iframe")).toHaveCount(0);
  expect(outside, "no request to YouTube before the click").toEqual([]);

  await facade.click();
  const frame = page.locator('iframe[title="E2E Test Sail: film"]');
  const src = new URL((await frame.getAttribute("src"))!);
  expect(src.hostname).toBe("www.youtube-nocookie.com");
  expect(src.pathname).toBe(`/embed/${VIDEO}`);

  await page.locator('#reserve input[name="date"]').fill(blackout);
  await expect(page.locator("#reserve").getByRole("alert")).toContainText("not available");
  await expect(page.locator("#reserve").getByRole("button", { name: "Reserve now" })).toBeDisabled();
  await page.goto(`/cart?item=${slug}&date=${blackout}&guests=1`);
  await expect(page.getByText("That date is not available.", { exact: false })).toBeVisible();

  // Delete (no bookings).
  await page.goto(editUrl);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete item" }).click();
  await expect(page).toHaveURL(/\/admin\/items$/);
  expect((await page.request.get(`/activities/${slug}`)).status()).toBe(404);
});

test("admin lists open, a booking status can be changed, and sign out works", async ({ page }) => {
  await signIn(page);
  for (const [path, heading] of [
    ["/admin/bookings", "Bookings"],
    ["/admin/enquiries", "Enquiries"],
    ["/admin/offers", "Offers"],
    ["/admin/add-ons", "Add-ons"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
  const item = await itemBySlug("fx-hike");
  const booking = await createBooking({ itemId: item.id, date: futureDate(), status: "requested" });
  await page.goto("/admin/bookings?status=requested");
  await page.locator(`a[href="/admin/bookings/${booking.id}"]`).click();
  await expect(page).toHaveURL(new RegExp(`/admin/bookings/${booking.id}$`));
  page.once("dialog", (d) => d.accept());
  await page.getByRole("combobox", { name: "Status" }).selectOption("cancelled");
  await page.getByRole("button", { name: "Save status" }).click();
  await expect(page.getByRole("status").filter({ hasText: "does not move money" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
});
