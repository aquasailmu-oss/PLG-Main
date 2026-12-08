import { readdir, readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { service } from "../support/local";

export const ADMIN = { email: "admin@example.test", password: "local-test-password-only" };

export type Mail = { to: string; subject: string; text: string };

export async function mailTo(address: string): Promise<Mail[]> {
  const files = await readdir("test-results-outbox").catch(() => [] as string[]);
  const all = await Promise.all(files.map(async (f) => JSON.parse(await readFile(`test-results-outbox/${f}`, "utf8")) as Mail));
  return all.filter((m) => m.to === address);
}

export const uniqueEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;

export async function bookingFor(email: string) {
  const { data, error } = await service()
    .from("bookings")
    .select("*, item:items!bookings_item_id_fkey (slug, type), payments (*)")
    .eq("contact->>email", email)
    .order("created_at");
  if (error) throw error;
  return data;
}

/** Opens a details page and fills the booking panel. */
export async function choose(page: Page, path: string, date: string, guests = 2) {
  await page.goto(path);
  const panel = page.locator("#reserve");
  await panel.locator('input[name="date"]').fill(date);
  await panel.locator('input[name="guests"]').fill(String(guests));
  return panel;
}

export async function fillDetails(page: Page, email: string) {
  await page.getByLabel("Full name").fill("Test Guest");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Country code").selectOption("MU");
  await page.getByLabel("Contact number").fill("5251 2345");
  await page.getByLabel("NIC or passport number").fill("p1234567");
  await page.getByLabel("Age").fill("34");
  await page.getByLabel("Gender").selectOption("female");
  await page.getByRole("checkbox", { name: /I accept/ }).check();
}

export async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
}
