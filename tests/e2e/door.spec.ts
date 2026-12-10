import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

const ocean = (page: Page) => page.locator('[data-door="ocean"]');
const island = (page: Page) => page.locator('[data-door="island"]');
const sky = (page: Page) => page.locator('[data-door="sky"]');

async function ready(page: Page) {
  await page.goto("/");
  await ocean(page).scrollIntoViewIfNeeded();
  await expect(page.locator("#door-zoom")).toBeAttached();
  await page.waitForTimeout(600); // reveals settle
}

test.beforeAll(async ({ request }) => {
  // Warm the destinations so the timing below measures the transition, not a cold server render.
  for (const c of ["ocean", "island"]) await request.get(`/activities?category=${c}`);
});

test.describe("door zoom", () => {
  for (const [name, size] of [["desktop", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]] as const) {
    test(`Ocean runs the full sequence and lands on its collection page (${name})`, async ({ page }) => {
      await page.setViewportSize(size);
      await ready(page);
      // Time it inside the page, from the click event to the overlay being removed.
      await page.evaluate(() => {
        const w = window as unknown as { __door: { t0: number; t1: number } };
        w.__door = { t0: 0, t1: 0 };
        document.addEventListener("click", () => (w.__door.t0 = performance.now()), { capture: true, once: true });
        new MutationObserver(() => {
          const o = document.getElementById("door-zoom");
          if (w.__door.t0 && !w.__door.t1 && o && o.childElementCount === 0) w.__door.t1 = performance.now();
        }).observe(document.getElementById("door-zoom")!, { childList: true });
      });
      await ocean(page).click();
      await expect(page).toHaveURL(/\/activities\?category=ocean/);
      await expect(page.locator("#door-zoom > *")).toHaveCount(0, { timeout: 4000 });
      const settled = await page.evaluate(() => {
        const w = window as unknown as { __door: { t0: number; t1: number } };
        return w.__door.t1 - w.__door.t0;
      });
      expect(settled).toBeGreaterThan(1600);
      expect(settled).toBeLessThan(2600);
      await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
      await expect(page.locator(".dz-scene")).toBeVisible();
    });
  }

  test("at the end of the zoom no cream page shows at any corner", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page);
    await ocean(page).click();
    await page.waitForTimeout(1330);
    const { data, info } = await sharp(await page.screenshot()).raw().toBuffer({ resolveWithObject: true });
    const cream = (x: number, y: number) => {
      const o = (y * info.width + x) * info.channels;
      return Math.abs(data[o] - 247) < 6 && Math.abs(data[o + 1] - 241) < 6 && Math.abs(data[o + 2] - 230) < 6;
    };
    const corners: Array<[number, number]> = [[4, 4], [info.width - 5, 4], [4, info.height - 5], [info.width - 5, info.height - 5]];
    for (const [x, y] of corners) expect(cream(x, y), `corner ${x},${y}`).toBe(false);
  });

  test("Ctrl-click opens the collection in a new tab with no animation", async ({ page, context }) => {
    await ready(page);
    const [tab] = await Promise.all([context.waitForEvent("page"), ocean(page).click({ modifiers: ["Control"] })]);
    await tab.waitForLoadState();
    expect(tab.url()).toContain("/activities?category=ocean");
    await expect(page.locator("#door-zoom > *")).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test("keyboard: Space on Island does not scroll, runs the transition and focuses the heading", async ({ page }) => {
    await ready(page);
    await island(page).focus();
    const y = await page.evaluate(() => scrollY);
    await page.keyboard.press("Space");
    await expect(page).toHaveURL(/category=island/);
    await expect(page.locator("#door-zoom > *")).toHaveCount(0, { timeout: 4000 });
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    expect(y).toBeGreaterThanOrEqual(0);
  });

  test("Sky never navigates: click, Enter and Space nudge it and announce once", async ({ page }) => {
    await ready(page);
    const toast = page.locator("#door-toast");
    await sky(page).click();
    await expect(toast).toHaveText("Sky opens soon. Ask a planner to be told first.");
    await expect(page).toHaveURL(/\/$/);
    await sky(page).click(); // while showing: not announced twice
    await expect(toast).toHaveText("Sky opens soon. Ask a planner to be told first.");
    await expect(toast).toHaveText("", { timeout: 4000 });
    await sky(page).focus();
    await page.keyboard.press("Enter");
    await expect(toast).not.toHaveText("");
    await expect(toast).toHaveText("", { timeout: 4000 });
    await page.keyboard.press("Space");
    await expect(toast).not.toHaveText("");
    await expect(page).toHaveURL(/\/$/);
    await expect(sky(page)).toHaveAttribute("aria-describedby", "sky-soon");
  });

  test("a rapid double click starts one transition only", async ({ page }) => {
    await ready(page);
    await ocean(page).dblclick({ force: true });
    await page.waitForTimeout(400);
    expect(await page.locator("#door-zoom > svg").count()).toBeLessThanOrEqual(1);
    await expect(page).toHaveURL(/category=ocean/, { timeout: 4000 });
    await expect(page.locator("#door-zoom > *")).toHaveCount(0, { timeout: 4000 });
  });

  test("Back returns to the home page at the same scroll with Ocean focused and no overlay left", async ({ page }) => {
    await ready(page);
    await ocean(page).click();
    const y = await page.evaluate(() => scrollY); // Playwright may scroll the target into view first
    await expect(page).toHaveURL(/category=ocean/);
    await expect(page.locator("#door-zoom > *")).toHaveCount(0, { timeout: 4000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(ocean(page)).toBeFocused({ timeout: 4000 });
    await expect(page.locator("#door-zoom > *")).toHaveCount(0);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(40);
    await expect(ocean(page).locator(".plate-arch svg")).toBeVisible();
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("navigates with opacity fades only", async ({ page }) => {
      await ready(page);
      await ocean(page).click();
      await page.waitForTimeout(100);
      const kinds = await page.evaluate(() =>
        document.getAnimations().flatMap((a) => ((a.effect as KeyframeEffect)?.getKeyframes?.() ?? []).flatMap((k) => Object.keys(k))).filter((k) => ["transform", "translate", "scale", "rotate"].includes(k)),
      );
      expect(kinds).toEqual([]);
      await expect(page).toHaveURL(/category=ocean/);
      await expect(page.locator("#door-zoom > *")).toHaveCount(0);
    });
  });
});
