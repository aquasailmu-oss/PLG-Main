import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { futureDate } from "../support/local";

const SAMPLE: Record<string, string> = { "[slug]": "parasailing", "[occasion]": "romance", "[token]": "not-a-real-token" };
const fill = (path: string) => path.replace(/\[[a-z]+\]/g, (m) => SAMPLE[m]);

type Row = { route: string; status: string };

/** The route table of section 10 of the build plan: the sitemap document. */
function planRoutes(): Row[] {
  const plan = readFileSync("PRIMALUXGO_BUILD_PLAN (1).md", "utf8");
  const section = plan.slice(plan.indexOf("## 10. Routes"), plan.indexOf("## 11. Global layout"));
  return [...section.matchAll(/^\| `([^`]+)` \| .*? \| (.*?) \|$/gm)].map(([, route, status]) => ({ route, status }));
}

test.describe("the build plan's route table matches the site", () => {
  const rows = planRoutes();

  test("the table is read, and uses only known statuses", () => {
    expect(rows.length).toBeGreaterThan(25);
    for (const { status } of rows) expect(status).toMatch(/^(Built|Built \(private\)|Redirect → .+|Later)$/);
  });

  for (const { route, status } of planRoutes()) {
    test(`${route}: ${status}`, async ({ request }) => {
      const path = fill(route);
      if (status === "Built") {
        expect((await request.get(path)).status()).toBe(200);
      } else if (status === "Built (private)") {
        const res = await request.get(path);
        // A page behind a private link answers "not found" to a made-up link; the rest load or send the visitor to sign in.
        expect(res.status()).toBe(route.includes("[token]") ? 404 : 200);
      } else if (status.startsWith("Redirect")) {
        const target = fill(status.replace("Redirect → ", "").replaceAll("`", ""));
        const res = await request.get(path, { maxRedirects: 0 });
        expect([307, 308]).toContain(res.status());
        const location = new URL(res.headers().location, "http://x");
        expect(location.pathname + location.search).toBe(target);
        expect((await request.get(path)).status()).toBe(200); // and the target itself loads
      } else {
        expect((await request.get(path)).status()).toBe(404); // planned for later, not built
      }
    });
  }
});

test("the sitemap lists what the plan says, and every entry loads", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
  for (const page of ["/", "/activities", "/stays", "/transport", "/offers", "/about", "/contact"]) expect(paths).toContain(page);
  for (const path of paths) {
    expect(path, "only plan pages and activities").toMatch(/^\/(activities\/[a-z0-9-]+|activities|stays|transport|offers|about|contact)?$/);
    expect((await request.get(path)).status()).toBe(200);
  }
  expect(paths.join(" ")).not.toMatch(/services|vehicle/);
  const plan = readFileSync("PRIMALUXGO_BUILD_PLAN (1).md", "utf8");
  expect(plan).toContain("`/`, `/activities`, `/stays`, `/transport`, `/offers`, `/about`, `/contact` and each finished activity");
});

/** The same page with a different ?book=1 or ?with= is not a different page. */
const pageKey = (url: URL) => {
  const query = new URLSearchParams(url.search);
  query.delete("book");
  query.delete("with");
  return url.pathname + (query.size ? `?${query}` : "");
};

test("every internal link on the site leads somewhere, and every #anchor exists", async ({ page, request }) => {
  test.setTimeout(240_000);
  const origin = "http://localhost:3100";
  const start = [
    "/",
    "/activities",
    "/activities?category=sky",
    "/stays",
    "/transport",
    "/legal/terms",
    "/booking/requested",
    `/cart?item=parasailing&date=${futureDate()}&guests=2`,
  ];
  const queue = [...start];
  const seen = new Set<string>();
  const ids = new Map<string, Set<string>>();
  const anchors = new Map<string, { from: string; key: string; id: string }>();
  const broken: string[] = [];

  while (queue.length && seen.size < 120) {
    const target = queue.shift()!;
    const key = pageKey(new URL(target, origin));
    if (seen.has(key)) continue;
    seen.add(key);

    if ((await request.get(target)).status() !== 200) {
      broken.push(`${target} does not load`);
      continue;
    }
    await page.goto(target);
    ids.set(key, new Set(await page.locator("[id]").evaluateAll((els) => els.map((e) => e.id))));
    const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));

    for (const href of hrefs) {
      if (/^(mailto:|tel:|javascript:)/.test(href)) continue;
      const url = new URL(href, `${origin}${target}`);
      if (url.origin !== origin) continue; // external links (WhatsApp, OpenStreetMap) are not ours to check
      if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api")) continue;
      expect(url.pathname, `${target} links to a removed page`).not.toMatch(/^\/services/);
      if (url.hash.length > 1) anchors.set(`${pageKey(url)}#${url.hash}`, { from: target, key: pageKey(url), id: url.hash.slice(1) });
      queue.push(url.pathname + url.search);
    }
  }

  // Each #anchor must exist on the page it points to.
  for (const [link, { from, key, id }] of anchors) {
    if (!ids.get(key)?.has(id)) broken.push(`${from} -> ${link}: no element with that id`);
  }
  expect(broken).toEqual([]);
  expect(seen.size).toBeGreaterThan(20);
  expect(anchors.size).toBeGreaterThan(0);
});
