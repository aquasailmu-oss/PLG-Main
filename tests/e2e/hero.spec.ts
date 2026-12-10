import { expect, test } from "@playwright/test";

test.describe("home hero slideshow", () => {
  test("has a labelled control group, pauses, and arrow keys change the photo", async ({ page }) => {
    await page.goto("/");
    const group = page.getByRole("group", { name: "Background photos" });
    await expect(group).toBeVisible();
    const dots = group.getByRole("button", { name: /^Photo \d+ of \d+:/ });
    expect(await dots.count()).toBeGreaterThanOrEqual(2);
    await expect(dots.first()).toHaveAttribute("aria-pressed", "true");

    const pause = group.getByRole("button", { name: "Pause slideshow" });
    await pause.click();
    await expect(group.getByRole("button", { name: "Play slideshow" })).toHaveAttribute("aria-pressed", "true");
    await group.getByRole("button", { name: "Play slideshow" }).click();
    await expect(group.getByRole("button", { name: "Pause slideshow" })).toHaveAttribute("aria-pressed", "false");

    await dots.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(dots.nth(1)).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("ArrowLeft");
    await expect(dots.first()).toHaveAttribute("aria-pressed", "true");
  });

  test("advances by itself, and keeps advancing after a dot is clicked", async ({ page }) => {
    await page.goto("/");
    const group = page.getByRole("group", { name: "Background photos" });
    const dots = group.getByRole("button", { name: /^Photo \d+ of/ });
    await expect(dots.nth(1)).toHaveAttribute("aria-pressed", "true", { timeout: 12000 });
    await dots.nth(4).click();
    await page.mouse.move(2, 2); // pointer off the hero; focus stays on the dot
    await expect(dots.nth(5)).toHaveAttribute("aria-pressed", "true", { timeout: 14000 });
  });

  test("only the photo on screen is exposed to assistive technology, and every photo has alt text", async ({ page }) => {
    await page.goto("/");
    const slides = page.locator(".dz-show .slide");
    const total = await slides.count();
    await expect(page.locator(".dz-show .slide[aria-hidden=true]")).toHaveCount(total - 1);
    for (const img of await page.locator(".dz-show .slide img").all()) {
      expect(((await img.getAttribute("alt")) ?? "").length).toBeGreaterThan(10);
    }
  });

  test("loads only the first photo (and the next once running), not the whole set", async ({ page }) => {
    const requested: string[] = [];
    page.on("request", (r) => /\/hero\/hero-\d+/.test(r.url()) && requested.push(r.url()));
    await page.goto("/");
    await page.waitForTimeout(800);
    const photos = new Set(requested.map((u) => u.match(/hero-\d+-[a-z-]+/)?.[0]));
    expect(photos.size).toBeLessThanOrEqual(2);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("shows the first photo and does not autoplay, but offers a Play button", async ({ page }) => {
      await page.goto("/");
      const group = page.getByRole("group", { name: "Background photos" });
      await expect(group.getByRole("button", { name: "Play slideshow" })).toHaveAttribute("aria-pressed", "true");
      await expect(group.getByRole("button", { name: /^Photo 1 of/ })).toHaveAttribute("aria-pressed", "true");
      await page.waitForTimeout(8000);
      await expect(group.getByRole("button", { name: /^Photo 1 of/ })).toHaveAttribute("aria-pressed", "true");
      await group.getByRole("button", { name: /^Photo 3 of/ }).click();
      await expect(group.getByRole("button", { name: /^Photo 3 of/ })).toHaveAttribute("aria-pressed", "true");
    });
  });
});
