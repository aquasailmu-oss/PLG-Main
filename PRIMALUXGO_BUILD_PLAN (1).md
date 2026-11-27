# PrimaLuxGo: Website Build Plan

**Version 1.1 · 27 November 2026 · Owner: Sid, PrimaLuxGo Co ltd**
**Audience: Claude Code (and any developer) building the website from this one document.**

PrimaLuxGo is a luxury, private-experience tour operator in Mauritius. This document contains everything needed to build its website: brand, colours, fonts, logo, illustrations, animation, page layouts, functionality, data model, build phases and the full source of the illustration board.

**What changed in 1.1:** the website must display **every activity and every service**; each one has **its own details page with a YouTube video section**; everything is **classified** (section 1.2); and **payment happens inside the website** on our own checkout pages (section 13.3). New or changed: 1.1 and 1.2, 9.7 to 9.9, 10, 12.2, 12.4 (new chapter 5, Watch, so the page now has 14 chapters), 12.5 to 12.7, 13.1, 13.3 (rewritten), 13.13 (new), 14 to 18.

---

## 0. How to use this document

### 0.1 Instructions for Claude Code

1. Read the whole document once before writing code. Then build **phase by phase** (section 16). Finish Phase 0 and Phase 1 before touching anything later.
2. Order of authority when two things disagree: **this document's text > Appendix A (visual reference) > your own taste**. Where the document is silent, choose the simplest option that fits the brand and note it in `docs/decisions.md`.
3. Never invent business facts. Prices, licences, ratings, review counts, hotel names and phone numbers in this document are **placeholders**. Mark placeholder content in the CMS seed with `placeholder: true` and show nothing fake as real in production builds (a build check fails if a published document still has `placeholder: true`).
4. Use design tokens only. No hard-coded hex values in components (the tokens are in section 3). No stock icon sets, no emoji in the interface, no gradients except the sky-stage background (section 7.4).
5. Everything user-facing exists in **English and French** from day one (section 13.12).
6. Every animation has a reduced-motion fallback that shows the finished state (section 7.8).
7. Keep each pull request to one feature. Run lint, typecheck, unit tests, Playwright tests and the Lighthouse check (section 15) before opening it.
8. Decisions the owner has not made yet are listed in section 18 with the default to use until they answer. Do not block on them.

### 0.2 Definition of done for any page

- Matches the layout in section 12 on desktop (1440), tablet (834) and phone (390).
- Uses only tokens, fonts and components from this document.
- Works with keyboard only; visible focus; passes automated accessibility checks (axe) with no serious issues.
- Lighthouse on a mid-range phone profile: Performance 90 or higher, Accessibility 95 or higher, Best Practices 95 or higher, SEO 95 or higher.
- English and French text present; no layout break with French (about 20 percent longer).
- Reduced motion tested.
- If the page is a details page (activity, stay, vehicle or service) it has its **Watch** section whenever a video is set (section 13.13), and the video loads only after the guest presses play.

### 0.3 Files of record

| What | Where in the repository |
|---|---|
| This document | `docs/BUILD_PLAN.md` |
| Illustration board (visual reference, Appendix A) | `reference/illustration-board.html` |
| Master logo files (outlined, for print and email) | `public/brand/` (listed in section 5.6) |
| Mauritius outline | `public/art/mauritius-outline.svg` (path in section 6.3) |

---

## 1. Product summary

| | |
|---|---|
| Business | PrimaLuxGo Co ltd, luxury private experiences in Mauritius |
| Positioning | Private, unhurried, beautifully arranged days. Not a marketplace and not a mass-market tour desk |
| Guests | International couples, families and celebration groups, often booking before they travel, mostly on phones |
| Offer | Ocean, Island and Sky collections of activities, Signature Moments by occasion, Stays (accommodation), Transport (vehicles) and Services (private guides, concierge, chauffeur transfers). **Every activity, stay, vehicle and service has its own details page with a YouTube film** (section 1.2) |
| Booking modes | **Instant** for fixed products (transfers, hikes, spa). **Request to book** for weather-sensitive items (catamaran, helicopter, parasailing), confirmed by a human planner |
| Always offered | Two calls to action everywhere: **Reserve now** and **Speak to a Planner** (WhatsApp) |
| Languages | English and French at launch. Italian and German later |
| Currencies | Prices stored in MUR. Shown in MUR, EUR, GBP, USD, ZAR |

### 1.1 Mandatory features (set by the owner, must ship)

1. **Ocean, Island and Sky pages**, each listing its activities as **cards**.
2. Every card has a **Book now** button and opens an **immersive activity page** with full details and its own **Book now**.
3. Every picture in the **Home page gallery links to its own activity page** (or stay). No gallery picture may exist without a link.
4. A **Stays** page listing accommodation in Mauritius.
5. A **Transport** page showing vehicles to rent. It is mainly for display, because transport is sold as an add-on to each activity.
6. On every activity, a **vehicle add-on** opens a **pop-up** asking: which vehicle, which hotel the guest is staying at, and the dates.
7. The site **displays all activities and all services**. Nothing PrimaLuxGo sells is missing from a listing page.
8. **Every activity and every service has its own details page** with all the information a guest needs and a **YouTube video in its own section** (called **Watch**, section 13.13). Stays and vehicles follow the same rule, because they are listed too.
9. Everything is **classified** the way it was planned: the table in 1.2 is the master list. A new item is always added to exactly one class.
10. A **payment gateway lives inside the website**: the guest pays on our own checkout page and never has to start a payment anywhere else (section 13.3). Which vendor sits behind it (MIPS or MobiPaid) is still open (section 18).

### 1.2 Classification: what is listed, where, and how it is booked

| Class | Examples | Listing page | Details page | Watch video | How a guest acts and pays |
|---|---|---|---|---|---|
| **Ocean** activities | Private catamaran, parasailing, diving, fishing | `/ocean` | `/ocean/[slug]` | Yes | **Book now**, then pay a deposit or in full on our checkout (`instant`), or pay after a planner confirms (`request`) |
| **Island** activities | Hikes, chauffeur-guide days, rum tasting, spa | `/island` | `/island/[slug]` | Yes | Same as Ocean |
| **Sky** activities | Helicopter, skydive, paragliding | `/sky` | `/sky/[slug]` | Yes | Same as Ocean |
| **Signature Moments** | Romance, Family, Celebrations, Adventure | `/moments/[occasion]` | The page itself (a themed grouping). Each activity inside has its own details page | Not needed (the activities carry the films) | Cards inside it have **Book now** |
| **Stays** | Resorts, boutique hotels, villas, apartments | `/stays` | `/stays/[slug]` | Yes | **Enquire** (no online payment at launch; a deposit can be switched on later through the same checkout) |
| **Transport** | Chauffeur saloon, SUV, minivan | `/transport` | `/transport/[slug]` | Yes | **Choose vehicle** opens the pop-up (13.4). Inside an activity it is an add-on; on its own it is a request. A planner confirms, then the guest pays through an on-site payment link |
| **Services** | Private guides, concierge, chauffeur transfers (and the optional ones in 17.1) | `/services` | `/services/[service]` | Yes | **Book**, **Request** or **Enquire**, depending on the service's `bookingMode` (9.8). Fixed-price services are paid at once on our checkout; the others after a planner confirms |
| **Add-ons** | Photographer, champagne, flowers, drone video, vehicle | Chapter 12 of each activity page | No page of their own (they are options inside the activity or service) | No | Added to the booking total |
| **Offers** | Seasonal invitations | `/offers` and Home | The activity page they point to | No | **Reserve** opens that activity with the panel open |

Rules that follow from this table:

- A published activity, stay, vehicle or service always has its details page, a card on its listing page, an entry in search and in the sitemap.
- The Home gallery, Signature Moments, Offers, Find your day and the Atlas only **link** to details pages; they never replace them.
- `/experiences` shows **all activities** across the three collections, and `/services` shows **all services**. The header menu, the footer and search (13.8) reach both.

---

## 2. Brand

| | |
|---|---|
| Name | **PrimaLuxGo** (written as one word, capital P, L and G). Legal name: PrimaLuxGo Co ltd |
| Meaning (internal) | "Prima Lux" means first light. **Never say "first light" literally** in any slogan or headline. Hint at it: dawn, sunrise, early light |
| Slogan | **Dawn to Dusk, Privately Yours.** |
| Tagline (under the logo) | **PRIVATE MAURITIUS** in spaced small capitals |
| Feeling | Formal, calm, handwritten, generous with space. A yacht-club invitation, not a booking portal |
| Voice | Second person ("your skipper", "your day"). Short, concrete sentences. No hype words (amazing, ultimate, epic). No exclamation marks. Say what happens and when |
| Words to avoid | "first light" (literal), "cheap", "deal", "bargain", "must-do", "bucket list" |
| Imagery | Real photography and film first. Illustration supports it (section 6) and never replaces it |

### 2.1 Copy rules

- Headlines are short enough to read in the script font (about 5 words maximum).
- Buttons say what happens: "Reserve now", "Speak to a Planner", "Send request", "Choose vehicle". Not "Submit" or "Click here".
- Prices read "From Rs 62,000 per boat" with the converted figure after it: "(about €1,140)".
- Weather promises: "Plan B included" only on items where the Plan B text exists in the CMS.

---

## 3. Colour

One look: **cream pages with navy and Reef Blue, gold only as a small accent, plenty of white space.** The site does not switch to a dark theme. (The owner asked for a cream or off-white background.) Navy bands are allowed as interludes (hero, footer, tier compare), always with a cream or white text.

### 3.1 Tokens

| Token | Name | Hex | Use |
|---|---|---|---|
| `abyss` | Abyss Ink | `#0A1F2B` | Body text on light, navy bands, outlines |
| `reef` | Reef Blue | `#0E5A6E` | Primary buttons, links, script headings, illustration accents |
| `lagoon` | Lagoon Aqua | `#5CC3C0` | Highlights on navy, focus rings on navy, small data accents |
| `glass` | Sea Glass | `#CDE8E4` | Soft panels, illustration skies and sea fills |
| `sand` | Warm Sand | `#EFE6D6` | Alternate section background, illustration land fills |
| `cream` | Cream | `#F7F1E6` | **Default page background** |
| `paper` | Paper | `#FFFDF8` | Cards, forms, plates (slightly lighter than cream) |
| `gold` | Gold | `#C8A25B` | Rules, borders, seal ring, small ornaments. **Never for small text on cream** |
| `gold-ink` | Gold Ink | `#7A5C22` | Gold-coloured **text** on cream or paper (small labels, kickers) |
| `rule` | Rule | `#D9CDB5` | Hairlines and card borders |
| `muted` | Muted Teal | `#3E5A66` | Secondary text |

Status colours (rarely used): `ok #2F7A5F`, `warn #8A5A12`, `error #A23B2A`. Wildlife illustration extras (illustrations only): `coral #B4503F`, `blush #F3D3CF`, `feather #D6B7A4`.

### 3.2 Contrast (checked)

| Pair | Ratio | Allowed for |
|---|---|---|
| `abyss` on `cream` | 15.0 | All text |
| `reef` on `cream` | 6.9 | All text, links, buttons |
| `muted` on `cream` | 6.5 | Secondary text |
| `gold-ink` on `cream` | 5.5 | Small labels (AA) |
| `gold-ink` on `paper` | 6.1 | Small labels |
| `cream` on `abyss` | 15.0 | All text on navy |
| `cream` on `reef` | 6.9 | Button labels |
| `gold` on `abyss` | 7.1 | Text and rules on navy |
| `lagoon` on `abyss` | 8.1 | Text and focus rings on navy |
| `gold` on `cream` | 2.1 | **Decoration only, never text** |

### 3.3 Usage rules

1. Page background `cream`. Cards and forms `paper` with a 1px `rule` border and, for invitation-style cards, an inner 1px `gold` frame inset 7px (see `.plate` in Appendix A).
2. Navy (`abyss`) bands for the hero, the tier compare section, the Today strip and the footer.
3. Primary button: `reef` fill, `cream` text. Hover: `abyss` fill. Secondary button: transparent with a 1px `abyss` border; hover fills `abyss` with `cream` text. On navy, the primary button is `gold` fill with `abyss` text.
4. Links in body text: `reef`, underlined; hover `abyss`.
5. Gold appears in thin rules, the double border `3px double`, the seal ring, ornaments and the sun. Never as a large fill except the sun disc and the seal.
6. Focus ring: 2px `reef` offset 2px on light, 2px `lagoon` on navy.

### 3.4 Code

`app/globals.css` (Tailwind CSS v4, CSS-first configuration):

```css
@import "tailwindcss";

:root {
  --abyss: #0A1F2B;
  --reef: #0E5A6E;
  --lagoon: #5CC3C0;
  --glass: #CDE8E4;
  --sand: #EFE6D6;
  --cream: #F7F1E6;
  --paper: #FFFDF8;
  --gold: #C8A25B;
  --gold-ink: #7A5C22;
  --rule: #D9CDB5;
  --muted: #3E5A66;
  --ok: #2F7A5F;
  --warn: #8A5A12;
  --error: #A23B2A;
  /* illustration-only */
  --coral: #B4503F;
  --blush: #F3D3CF;
  --feather: #D6B7A4;
  color-scheme: light;
}

@theme inline {
  --color-abyss: var(--abyss);
  --color-reef: var(--reef);
  --color-lagoon: var(--lagoon);
  --color-glass: var(--glass);
  --color-sand: var(--sand);
  --color-cream: var(--cream);
  --color-paper: var(--paper);
  --color-gold: var(--gold);
  --color-gold-ink: var(--gold-ink);
  --color-rule: var(--rule);
  --color-muted: var(--muted);
  --font-script: var(--font-script), "Snell Roundhand", cursive;
  --font-caps: var(--font-caps), "Cormorant Garamond", Georgia, serif;
  --font-serif: var(--font-serif), Georgia, "Times New Roman", serif;
}

body {
  background: var(--cream);
  color: var(--abyss);
  font-family: var(--font-serif);
  font-size: 1.15rem;
  line-height: 1.55;
}
```

---

## 4. Typography

Three free Google Fonts, loaded with `next/font` (self-hosted by Next at build time, no runtime request to Google).

| Role | Font | Weights | Used for |
|---|---|---|---|
| Script | **Pinyon Script** | 400 | Logo name, hero and section headlines, guest quotes, card titles on invitation cards. **Large and short only** (never below 28px, never more than about 6 words) |
| Caps | **Cormorant SC** | 500, 600 | Menu, kickers, labels, buttons, quick facts, card facts. Always letter-spaced |
| Serif | **Cormorant Garamond** | 400, 500, 600 and italic 400 | All reading text: descriptions, timelines, FAQs, forms, legal pages |

### 4.1 Loading

`app/fonts.ts`:

```ts
import { Pinyon_Script, Cormorant_SC, Cormorant_Garamond } from "next/font/google";

export const script = Pinyon_Script({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-script",
  display: "swap",
});

export const caps = Cormorant_SC({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  variable: "--font-caps",
  display: "swap",
});

export const serif = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});
```

`app/[locale]/layout.tsx`: put `className={`${script.variable} ${caps.variable} ${serif.variable}`}` on `<html>`.

If a plain HTML page (email, error page) needs the fonts, use:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Cormorant+SC:wght@500;600&family=Pinyon+Script&display=swap">
```

### 4.2 Type scale

Use these classes; do not invent sizes.

| Class | Font | Size (clamp) | Line height | Letter spacing | Use |
|---|---|---|---|---|---|
| `.t-hero` | Script | `clamp(3rem, 9vw, 6rem)` | 1.1 | 0 | Home hero headline |
| `.t-h1` | Script | `clamp(2.6rem, 7vw, 4.4rem)` | 1.15 | 0 | Page titles |
| `.t-h2` | Script | `clamp(2rem, 5vw, 3.2rem)` | 1.2 | 0 | Section titles |
| `.t-h3` | Script | `clamp(1.75rem, 4vw, 2.4rem)` | 1.2 | 0 | Card titles (invitation cards) |
| `.t-kicker` | Caps 600 | `.8rem` | 1.2 | `.3em` | Label above a headline, colour `gold-ink` |
| `.t-label` | Caps 600 | `.82rem` | 1.2 | `.22em` | Buttons, nav, quick facts |
| `.t-body` | Serif 400 | `1.15rem` | 1.55 | 0 | Body text, max width 65ch |
| `.t-small` | Serif 400 | `1rem` | 1.5 | 0 | Notes, captions, form help |
| `.t-quote` | Script | `clamp(1.6rem, 4vw, 2.2rem)` | 1.35 | 0 | Guest quotes |

```css
.t-hero  { font-family: var(--font-script), cursive; font-size: clamp(3rem, 9vw, 6rem); line-height: 1.1; color: var(--reef); }
.t-h1    { font-family: var(--font-script), cursive; font-size: clamp(2.6rem, 7vw, 4.4rem); line-height: 1.15; color: var(--reef); }
.t-h2    { font-family: var(--font-script), cursive; font-size: clamp(2rem, 5vw, 3.2rem); line-height: 1.2; color: var(--reef); }
.t-h3    { font-family: var(--font-script), cursive; font-size: clamp(1.75rem, 4vw, 2.4rem); line-height: 1.2; color: var(--reef); }
.t-kicker{ font-family: var(--font-caps), serif; font-weight: 600; font-size: .8rem; letter-spacing: .3em; text-transform: uppercase; color: var(--gold-ink); }
.t-label { font-family: var(--font-caps), serif; font-weight: 600; font-size: .82rem; letter-spacing: .22em; text-transform: uppercase; }
.t-body  { font-size: 1.15rem; line-height: 1.55; max-width: 65ch; }
.t-small { font-size: 1rem; line-height: 1.5; color: var(--muted); }
.t-quote { font-family: var(--font-script), cursive; font-size: clamp(1.6rem, 4vw, 2.2rem); line-height: 1.35; }
h1, h2, h3 { text-wrap: balance; }
```

On navy bands, script headings are `cream` and kickers are `gold`.

### 4.3 Typography rules

- Script is for words you look at, not words you read. Any sentence of more than six words is serif.
- Caps text is always `text-transform: uppercase` with letter spacing; never bold beyond 600.
- Use `font-variant-numeric: tabular-nums` for prices, times and calendars.
- French accents must render in all three fonts (the `latin-ext` subset is loaded for this).
- Do not mix in any other font family. Do not use italics in the script or caps fonts.

---

## 5. Logo

### 5.1 Design

- **Wordmark:** "PrimaLuxGo" in Pinyon Script.
- **Tagline line:** "PRIVATE MAURITIUS" in Cormorant SC, letter spacing 0.34em, centred under the wordmark.
- **Seal:** circular badge. Outer ring and a thin inner ring, ring text "PRIMALUXGO · PRIVATE MAURITIUS ·" set around the circle, a large script **P** in the centre with a small wave underneath. In the full lockup the seal sits between two small numerals ("20" and "27") set in Cormorant SC; omit them in the web header.
- **Colours:** reef version (Reef Blue wordmark on cream), reversed version (cream wordmark on navy), gold seal (on navy) and reef seal (on cream).

### 5.2 Rules

- Clear space around the logo: the height of the letter "P" on every side.
- Minimum size: wordmark 120px wide on screen; seal 40px; below 120px use the seal alone.
- Never stretch, outline, add shadows, put on busy photographs without a navy scrim, or recolour outside the four versions above.
- Header: wordmark (reef on cream, cream on the transparent-over-hero state). Footer: reversed lockup with the seal.

### 5.3 React components (live text, uses the site fonts)

`components/brand/Seal.tsx` (a live-text version of the master seal: ring text, thin inner ring, large script P with a wave under it):

```tsx
import { useId } from "react";

type Tone = "reef" | "gold";

export function Seal({ size = 120, tone = "reef", title = "PrimaLuxGo seal" }: { size?: number; tone?: Tone; title?: string }) {
  const id = useId().replace(/:/g, "");
  const ink = tone === "gold" ? "var(--gold)" : "var(--reef)";
  const text = tone === "gold" ? "var(--gold)" : "var(--abyss)";
  return (
    <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label={title}>
      <defs>
        <path id={`ring-${id}`} d="M70 70 m-51 0 a51 51 0 1 1 102 0 a51 51 0 1 1 -102 0" />
      </defs>
      <circle cx="70" cy="70" r="66" fill="none" stroke={ink} strokeWidth="1.4" />
      <circle cx="70" cy="70" r="39" fill="none" stroke={ink} strokeWidth=".8" />
      <text style={{ fontFamily: "var(--font-caps), serif", fontWeight: 600, fontSize: 8.5, fill: text }}>
        <textPath href={`#ring-${id}`} textLength="316" lengthAdjust="spacing">PRIMALUXGO · PRIVATE MAURITIUS ·</textPath>
      </text>
      <text x="70" y="88" textAnchor="middle" style={{ fontFamily: "var(--font-script), cursive", fontSize: 64, fill: ink }}>P</text>
      <path d="M50 98 q5 -7 10 0 t10 0 t10 0 t10 0" fill="none" stroke="var(--gold)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
```

The decorative **wave-texture seal** (a seal with a wave pattern fill) is a separate illustration plate (Appendix A, plate 5), not the logo.

`components/brand/Logo.tsx`:

```tsx
import { Seal } from "./Seal";

type Props = { variant?: "wordmark" | "lockup" | "seal"; tone?: "reef" | "reversed"; className?: string };

export function Logo({ variant = "wordmark", tone = "reef", className }: Props) {
  const color = tone === "reversed" ? "var(--cream)" : "var(--reef)";
  const tag = tone === "reversed" ? "var(--gold)" : "var(--gold-ink)";
  if (variant === "seal") return <Seal tone={tone === "reversed" ? "gold" : "reef"} />;
  return (
    <span className={className} style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", lineHeight: 1 }}>
      {variant === "lockup" && <Seal size={72} tone={tone === "reversed" ? "gold" : "reef"} />}
      <span style={{ fontFamily: "var(--font-script), cursive", fontSize: variant === "lockup" ? "3.2rem" : "2.1rem", color, lineHeight: 1.1 }}>PrimaLuxGo</span>
      <span style={{ fontFamily: "var(--font-caps), serif", fontWeight: 600, fontSize: variant === "lockup" ? ".8rem" : ".62rem", letterSpacing: ".34em", paddingLeft: ".34em", color: tag, marginTop: ".2em" }}>PRIVATE MAURITIUS</span>
    </span>
  );
}
```

The header uses `<Logo variant="wordmark" />`; footer `<Logo variant="lockup" tone="reversed" />`; the slogan sits under the footer lockup in script (cream).

### 5.4 Favicon and app icon

`app/icon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <circle cx="32" cy="32" r="30" fill="#0A1F2B"/>
  <circle cx="32" cy="32" r="27" fill="none" stroke="#C8A25B" stroke-width="1.6"/>
  <path d="M14 40 q4.5 -5 9 0 t9 0 t9 0 t9 0" fill="none" stroke="#C8A25B" stroke-width="1.6" stroke-linecap="round"/>
  <text x="32" y="36" text-anchor="middle" font-family="Pinyon Script, cursive" font-size="30" fill="#F7F1E6">P</text>
</svg>
```

Also generate `apple-icon.png` (180×180) and `opengraph-image` (1200×630: navy background, cream wordmark, slogan in script, gold double rule) with `next/og`. Embed Pinyon Script in the OG image by loading the font file in the route.

### 5.5 Slogan lockup

```
        PrimaLuxGo                 <- Pinyon Script, reef or cream
     PRIVATE MAURITIUS             <- Cormorant SC, 0.34em tracking, gold-ink or gold
  Dawn to Dusk, Privately Yours.   <- Pinyon Script, smaller, muted or cream 90 percent
```

### 5.6 Master files (outlined, for print, email and social)

Commit these to `public/brand/` (cleaned of embedded metadata, text converted to outlines so they never depend on a font):

| File | Use |
|---|---|
| `primaluxgo-royal-lockup-reef.svg` | Logo on cream or white (seal, wordmark, tagline) |
| `primaluxgo-royal-lockup-reversed.svg` | Logo on navy |
| `primaluxgo-royal-wordmark-reef.svg` | Wordmark only on cream |
| `primaluxgo-royal-wordmark-reversed.svg` | Wordmark only on navy |
| `primaluxgo-royal-seal-reef.svg` | Seal on cream |
| `primaluxgo-royal-seal-gold.svg` | Seal on navy |

Use these masters for print, email signatures and social avatars. On the website use the React components above (smaller, themeable).

---

## 6. Illustration system

### 6.1 Style

- **Engraved line art, like an old nautical chart.** Fine navy line (1.2 to 1.6px at 1x), small gold accents, flat fills only (`glass`, `sand`, `paper`). No gradients, no drop shadows, no 3D, no glossy icons.
- One consistent stroke weight per plate, `stroke-linecap: round`, `stroke-linejoin: round`.
- Illustrations sit on `paper` plates with a gold inner frame, or directly on cream between sections. Never over photographs except the sky strip.
- Illustrations support photography. A page never carries only art.
- The sketches in Appendix A define the direction and the geometry. A commissioned illustrator can later replace them with finished art using the same filenames and sizes (section 6.5).

### 6.2 Asset inventory

Appendix A (`reference/illustration-board.html`) contains the exact SVG and CSS for each plate. Turn each into a React component under `components/art/`.

| # | Plate | Component | Used on |
|---|---|---|---|
| 1 | Island Atlas map | `<AtlasMap />` | `/experiences`, Home teaser |
| 2 | Wildlife scenes (4, animated) | `<TropicbirdScene />`, `<DodoScene />`, `<TortoiseScene />`, `<PigeonScene />` | About, Journal, loading states, 404 |
| 3 | Arch doorways (3) | `<ArchOcean />`, `<ArchIsland />`, `<ArchSky />` | Home collection entrance, collection page heroes |
| 4 | Activity stamps (6 and more) | `<ActivityStamp kind="catamaran" />` | Cards, filters, pack list |
| 5 | Dividers and seal wave texture | `<DividerSun />`, `<DividerRays />`, `<DividerWaves />` | Between sections |
| 6 | Dawn-to-dusk sky strip | `<SkyStrip stage="dawn" />` | Top of every activity page |
| 7 | Botanical corners (ravenala, hibiscus, sugar cane) | `<Ravenala />`, `<Hibiscus />`, `<SugarCane />` | Invitation card corners, headings |
| 8 | Postcard stamp and ticket stub | `<PostcardStamp />`, `<TicketStub />` | Booking confirmed screen, emails, vouchers |
| 9 | Line-draw animation | `useLineDraw()` hook | Atlas routes, seal, dividers |

Stamps to draw at launch (one per sub-category of activity): catamaran, helicopter, hike, sunset cruise, chauffeur, snorkel, parasailing, kite surfing, dive, fishing, quad, horse riding, spa, cooking, rum tasting, golf, skydive, yacht. Match the six in Appendix A.

### 6.3 Mauritius outline (exact shape supplied by the owner)

The Atlas uses the island shape traced from the owner's reference image. Path in the Atlas coordinate system (`viewBox="0 0 640 440"`, island centred at 330,232):

```
M403.3 81.2 L399.1 79.5 L394.1 79.1 L390.7 75.8 L387.3 77.0 L382.7 77.0 L377.7 72.4 L377.2 69.5 L376.0 68.2 L365.1 64.0 L360.9 66.1 L353.7 67.4 L347.4 72.8 L344.9 78.3 L341.1 78.3 L333.1 74.9 L330.2 76.2 L331.5 85.8 L325.2 97.6 L323.1 99.7 L315.9 102.6 L314.2 104.3 L310.1 115.7 L310.1 124.9 L306.3 127.8 L305.4 129.9 L306.3 132.5 L310.5 137.5 L310.5 140.9 L302.5 143.8 L297.0 150.9 L297.0 155.1 L299.1 158.9 L302.5 161.9 L302.9 166.1 L299.1 166.5 L294.5 164.8 L287.8 171.5 L286.5 174.9 L282.8 174.9 L278.6 173.2 L258.0 180.8 L242.4 194.2 L241.2 203.9 L236.1 205.5 L232.4 208.9 L226.5 222.8 L226.5 230.3 L218.5 243.3 L216.0 249.6 L217.2 263.5 L223.9 270.2 L223.9 273.6 L219.8 275.7 L216.8 278.6 L214.3 288.7 L214.7 291.2 L217.7 295.4 L217.7 299.6 L214.7 306.3 L219.3 315.6 L219.3 319.4 L216.8 322.3 L213.0 333.6 L205.1 342.9 L197.1 342.5 L193.7 338.7 L191.6 339.5 L182.8 359.3 L184.9 361.8 L187.8 361.8 L191.6 357.6 L199.6 358.0 L201.7 359.7 L209.2 372.7 L212.2 374.0 L218.9 374.4 L220.2 376.1 L231.9 381.5 L242.4 388.2 L250.4 390.3 L255.4 390.3 L258.4 389.1 L262.2 385.3 L265.5 385.3 L279.4 394.1 L282.3 395.0 L292.0 394.1 L296.6 396.6 L302.5 396.6 L308.4 400.0 L319.3 396.6 L325.2 393.3 L339.0 392.9 L347.4 386.1 L353.7 384.9 L361.7 380.7 L375.1 378.2 L390.3 371.0 L398.2 364.7 L399.5 360.9 L407.9 355.5 L410.0 349.2 L414.6 349.6 L416.7 348.3 L420.1 348.3 L423.0 345.8 L424.3 342.5 L423.9 337.0 L421.4 334.1 L416.7 331.5 L415.1 324.4 L409.2 320.6 L409.2 316.8 L412.1 311.8 L412.1 303.0 L412.9 302.1 L416.7 302.1 L418.4 306.3 L420.9 308.0 L429.3 305.5 L432.3 303.0 L438.6 294.2 L448.2 292.1 L449.9 290.0 L450.3 285.8 L454.1 285.8 L457.5 283.2 L453.3 280.3 L453.3 274.8 L458.3 271.1 L459.6 268.1 L459.6 265.6 L457.5 261.8 L457.5 258.5 L463.8 258.5 L466.7 256.4 L466.7 250.5 L470.9 247.1 L470.1 241.7 L472.2 239.1 L471.8 237.0 L467.5 233.7 L467.1 228.2 L471.8 227.0 L475.5 223.6 L477.2 223.6 L477.2 220.2 L475.1 219.8 L465.4 204.7 L459.6 198.4 L457.5 185.0 L453.3 182.9 L452.4 179.5 L449.1 177.8 L446.6 179.9 L443.2 179.9 L439.0 177.4 L439.8 172.8 L438.1 171.1 L438.1 167.7 L443.6 166.5 L445.3 164.8 L446.6 159.3 L448.2 156.8 L444.9 149.3 L441.5 145.5 L435.6 143.0 L428.1 142.1 L426.4 140.0 L420.9 138.3 L420.9 132.0 L415.1 127.4 L415.1 124.1 L407.1 115.2 L405.4 110.2 L406.6 101.8 L404.1 93.0 L404.1 87.5 L405.4 83.7 Z
```

Save as `public/art/mauritius-outline.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="150 40 360 380"><path d="M403.3 81.2 L399.1 79.5 L394.1 79.1 L390.7 75.8 L387.3 77.0 L382.7 77.0 L377.7 72.4 L377.2 69.5 L376.0 68.2 L365.1 64.0 L360.9 66.1 L353.7 67.4 L347.4 72.8 L344.9 78.3 L341.1 78.3 L333.1 74.9 L330.2 76.2 L331.5 85.8 L325.2 97.6 L323.1 99.7 L315.9 102.6 L314.2 104.3 L310.1 115.7 L310.1 124.9 L306.3 127.8 L305.4 129.9 L306.3 132.5 L310.5 137.5 L310.5 140.9 L302.5 143.8 L297.0 150.9 L297.0 155.1 L299.1 158.9 L302.5 161.9 L302.9 166.1 L299.1 166.5 L294.5 164.8 L287.8 171.5 L286.5 174.9 L282.8 174.9 L278.6 173.2 L258.0 180.8 L242.4 194.2 L241.2 203.9 L236.1 205.5 L232.4 208.9 L226.5 222.8 L226.5 230.3 L218.5 243.3 L216.0 249.6 L217.2 263.5 L223.9 270.2 L223.9 273.6 L219.8 275.7 L216.8 278.6 L214.3 288.7 L214.7 291.2 L217.7 295.4 L217.7 299.6 L214.7 306.3 L219.3 315.6 L219.3 319.4 L216.8 322.3 L213.0 333.6 L205.1 342.9 L197.1 342.5 L193.7 338.7 L191.6 339.5 L182.8 359.3 L184.9 361.8 L187.8 361.8 L191.6 357.6 L199.6 358.0 L201.7 359.7 L209.2 372.7 L212.2 374.0 L218.9 374.4 L220.2 376.1 L231.9 381.5 L242.4 388.2 L250.4 390.3 L255.4 390.3 L258.4 389.1 L262.2 385.3 L265.5 385.3 L279.4 394.1 L282.3 395.0 L292.0 394.1 L296.6 396.6 L302.5 396.6 L308.4 400.0 L319.3 396.6 L325.2 393.3 L339.0 392.9 L347.4 386.1 L353.7 384.9 L361.7 380.7 L375.1 378.2 L390.3 371.0 L398.2 364.7 L399.5 360.9 L407.9 355.5 L410.0 349.2 L414.6 349.6 L416.7 348.3 L420.1 348.3 L423.0 345.8 L424.3 342.5 L423.9 337.0 L421.4 334.1 L416.7 331.5 L415.1 324.4 L409.2 320.6 L409.2 316.8 L412.1 311.8 L412.1 303.0 L412.9 302.1 L416.7 302.1 L418.4 306.3 L420.9 308.0 L429.3 305.5 L432.3 303.0 L438.6 294.2 L448.2 292.1 L449.9 290.0 L450.3 285.8 L454.1 285.8 L457.5 283.2 L453.3 280.3 L453.3 274.8 L458.3 271.1 L459.6 268.1 L459.6 265.6 L457.5 261.8 L457.5 258.5 L463.8 258.5 L466.7 256.4 L466.7 250.5 L470.9 247.1 L470.1 241.7 L472.2 239.1 L471.8 237.0 L467.5 233.7 L467.1 228.2 L471.8 227.0 L475.5 223.6 L477.2 223.6 L477.2 220.2 L475.1 219.8 L465.4 204.7 L459.6 198.4 L457.5 185.0 L453.3 182.9 L452.4 179.5 L449.1 177.8 L446.6 179.9 L443.2 179.9 L439.0 177.4 L439.8 172.8 L438.1 171.1 L438.1 167.7 L443.6 166.5 L445.3 164.8 L446.6 159.3 L448.2 156.8 L444.9 149.3 L441.5 145.5 L435.6 143.0 L428.1 142.1 L426.4 140.0 L420.9 138.3 L420.9 132.0 L415.1 127.4 L415.1 124.1 L407.1 115.2 L405.4 110.2 L406.6 101.8 L404.1 93.0 L404.1 87.5 L405.4 83.7 Z" fill="none" stroke="#0A1F2B" stroke-width="1.6" stroke-linejoin="round"/></svg>
```

**Atlas hotspots** (same coordinate system; a dot at the point, label beside it; each links to a filtered list):

| Place | x | y | Label side | Links to |
|---|---|---|---|---|
| Grand Baie | 357.5 | 76.2 | right | `/experiences?area=north` |
| Port Louis | 298.7 | 153.5 | left | `/experiences?area=north-west` |
| Flic en Flac | 224.0 | 240.8 | left | `/experiences?area=west` |
| Chamarel | 253.4 | 312.2 | right | `/experiences?area=south-west` |
| Le Morne | 190.4 | 352.1 | left | `/experiences?area=le-morne` |
| Blue Bay | 415.0 | 337.4 | right | `/experiences?area=south-east` |

Layers: sea ripples (the outline scaled 1.035, 1.07, 1.14 about 330,232, fading), a gold dashed reef line (scale 1.1), the island fill `glass` with a 1.8px navy outline, small chevron mountains, ships, compass rose, a title cartouche "Île Maurice". The shape is simplified and not to scale. Do not present it as a navigation map.

### 6.4 Photography and film direction (art direction for content)

- Natural light only; dawn, golden hour and blue hour dominate. Avoid midday glare.
- Show private moments: two guests, a skipper, a table laid on deck. Few crowds.
- Hero films: 8 to 12 second loops, muted, graded warm with slightly lifted shadows. Poster frame always provided.
- Every photo has alt text in English and French.

### 6.5 Replacing sketches with finished art

Keep each component's props and viewBox stable. Finished art arrives as SVG; swap the inner markup only. Keep file size under 40 KB per plate and keep animation hooks (`.wing`, `.step`, `.reach`, `.peck` and so on) as class names so the CSS in section 7 keeps working.

---

## 7. Motion system

### 7.1 Principles

1. Motion is slow, soft and purposeful: it reveals, orients, or tells the day passing. Nothing bounces, spins for fun or loops without a job.
2. One orchestrated moment per screen. Everything else is quiet.
3. Colour changes follow the sun (dawn to dusk) or the guest's action (hover, focus, selected). They never flash.
4. Every animation has a still, finished fallback. Content is complete and readable without any animation running.
5. Budget: animation must not delay Largest Contentful Paint, and must not shift layout.

### 7.2 Tokens

```css
:root {
  --ease-out: cubic-bezier(.22, .61, .36, 1);
  --ease-in-out: cubic-bezier(.65, 0, .35, 1);
  --dur-fast: 180ms;     /* hover, focus */
  --dur-base: 420ms;     /* panel, dialog, tab */
  --dur-slow: 900ms;     /* reveals */
  --dur-write: 1600ms;   /* hand-written heading */
  --dur-draw: 2800ms;    /* line drawing */
  --dur-sky: 1200ms;     /* sky colour change */
}
```

### 7.3 Library setup

Packages: `gsap`, `lenis`. One provider wraps the app; pages only declare what animates.

`components/motion/MotionProvider.tsx`:

```tsx
"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.09 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); };
  }, []);
  return <>{children}</>;
}
```

`hooks/useReveal.ts` (add `is-in` once an element enters the viewport; observe the **parent** of any element hidden with `clip-path`, because an IntersectionObserver never fires for a target that is fully clipped):

```ts
"use client";
import { useEffect, useRef } from "react";

export function useReveal<T extends HTMLElement>(options: IntersectionObserverInit = { threshold: 0.25 }) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = el.parentElement ?? el;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { el.classList.add("is-in"); io.disconnect(); }
    }, options);
    io.observe(target);
    return () => io.disconnect();
  }, []);
  return ref;
}
```

### 7.4 Colour with animation: the sky stages

The immersive activity page changes the colour of the sky behind the timeline as the guest scrolls through the day. The stage colours match the sky strip plate.

| Stage | Sky | Sea / ground | Sun | Text on sky |
|---|---|---|---|---|
| `dawn` | `#F0D8BE` | `#FFFDF8` | gold, half above the horizon, left | `abyss` |
| `morning` | `#E3F0EA` | `#FFFDF8` | gold, rising, left of centre | `abyss` |
| `midday` | `#BFE3E1` | `#FFFDF8` | gold, high, centre | `abyss` |
| `golden` | `#EFD8A6` | `#FFFDF8` | gold, low, right | `abyss` |
| `dusk` | `#2A4B63` | `#163447` | cream crescent moon, stars | `cream` |

Animate colour with a registered custom property so the browser interpolates it:

```css
@property --sky      { syntax: "<color>"; inherits: true; initial-value: #F0D8BE; }
@property --sky-sea  { syntax: "<color>"; inherits: true; initial-value: #FFFDF8; }
@property --sky-text { syntax: "<color>"; inherits: true; initial-value: #0A1F2B; }

.sky-scope {
  --sky: #F0D8BE; --sky-sea: #FFFDF8; --sky-text: #0A1F2B;
  background: var(--sky);
  color: var(--sky-text);
  transition: --sky var(--dur-sky) var(--ease-in-out), --sky-sea var(--dur-sky) var(--ease-in-out), --sky-text var(--dur-sky) var(--ease-in-out);
}
.sky-scope[data-stage="morning"] { --sky: #E3F0EA; }
.sky-scope[data-stage="midday"]  { --sky: #BFE3E1; }
.sky-scope[data-stage="golden"]  { --sky: #EFD8A6; }
.sky-scope[data-stage="dusk"]    { --sky: #2A4B63; --sky-sea: #163447; --sky-text: #F7F1E6; }
```

A ScrollTrigger per timeline step sets `data-stage` (the step's `skyMood` field in the CMS):

```ts
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function bindSkyStages(scope: HTMLElement) {
  const steps = scope.querySelectorAll<HTMLElement>("[data-sky]");
  steps.forEach((step) => {
    ScrollTrigger.create({
      trigger: step,
      start: "top 55%",
      end: "bottom 55%",
      onToggle: (self) => { if (self.isActive) scope.dataset.stage = step.dataset.sky!; },
    });
  });
}
```

Reduced motion: `transition: none`. The stage colour still changes, but it switches instantly instead of fading.

### 7.5 Colour with animation: interactions

| Element | Rest | Hover | Focus | Active | Timing |
|---|---|---|---|---|---|
| Primary button | `reef` fill, `cream` text | `abyss` fill | 2px `reef` ring, 2px offset | `abyss`, 1px lower | `--dur-fast` |
| Secondary button | transparent, `abyss` 1px border | `abyss` fill, `cream` text | same ring | same | `--dur-fast` |
| Button on navy | `gold` fill, `abyss` text | `cream` fill | 2px `lagoon` ring | | `--dur-fast` |
| Text link | `reef`, underline | `abyss` | ring | | `--dur-fast` |
| Nav item | `abyss` caps, no underline | a 1px `gold` underline draws left to right | ring | underline stays | `--dur-base` |
| Experience card | `paper`, `rule` border | border becomes `gold`, photo scales 1.03, title colour `reef` stays, **Book now** fills `reef` | ring on the card link | | `--dur-base` |
| Gallery tile | photo | photo scales 1.04, a `gold` frame fades in at 7px inset, caption slides up | ring | | `--dur-base` |
| Calendar day (open departure) | `paper`, `abyss` | `glass` fill | ring | `reef` fill, `cream` text. Open departures have a soft `gold` glow that fades in and out (opacity .4 to 1, 3s) | `--dur-fast` |
| Tier card (selected) | `paper` | `glass` | ring | `reef` 2px border and a gold corner ornament | `--dur-base` |
| Seal (footer) | still | ring text turns slowly (60s per turn) | | | linear, infinite, only when visible |
| Sun icon on the timeline | gold | | | travels along the timeline line as the guest scrolls | scroll-linked |
| Link focus on navy | `cream` | `gold` | 2px `lagoon` ring | | `--dur-fast` |

```css
.btn-primary { background: var(--reef); color: var(--cream); border: 1px solid var(--reef); transition: background var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out); }
.btn-primary:hover { background: var(--abyss); border-color: var(--abyss); }
.btn-primary:active { transform: translateY(1px); }
:focus-visible { outline: 2px solid var(--reef); outline-offset: 2px; }
.on-navy :focus-visible { outline-color: var(--lagoon); }
.nav-link { position: relative; }
.nav-link::after { content: ""; position: absolute; left: 0; right: 0; bottom: -4px; height: 1px; background: var(--gold); transform: scaleX(0); transform-origin: left; transition: transform var(--dur-base) var(--ease-out); }
.nav-link:hover::after, .nav-link[aria-current="page"]::after { transform: scaleX(1); }
```

### 7.6 Hand-written heading (script write-on)

```css
.write-on { clip-path: inset(-10% 100% -10% -6%); }
.write-on.is-in { animation: write var(--dur-write) var(--ease-out) forwards; }
@keyframes write { to { clip-path: inset(-10% -6% -10% -6%); } }
```

Use `<ScriptHeading as="h1">` which renders the heading with `useReveal()`. The left inset is `-6%` so the swash of the first letter is not cut. Never put long text in it.

### 7.7 Line drawing (routes, seal, dividers)

```css
.draw { stroke-dasharray: 1; stroke-dashoffset: 1; }
.draw.is-in { animation: draw var(--dur-draw) var(--ease-out) forwards; }
.draw.d2 { animation-delay: .5s; }
.draw.d3 { animation-delay: 1.1s; }
@keyframes draw { to { stroke-dashoffset: 0; } }
```

Every drawn path needs `pathLength="1"`. Gold dashed routes are drawn with a second dashed path laid over the solid one.

### 7.8 Reduced motion and the pause control

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
  .write-on { clip-path: none; }
  .draw { stroke-dashoffset: 0; }
}
```

Animated wildlife scenes and any loop longer than 5 seconds have a visible **Pause animation** button (see the board). Auto-playing video loops are replaced by the poster image on `prefers-reduced-motion`, on `saveData`, and on slow connections.

### 7.9 Animation catalogue

| Name | Where | Trigger | Tech | Timing | Colour behaviour |
|---|---|---|---|---|---|
| Write-on heading | Every page title | Enter viewport | CSS clip-path | 1.6s | `reef` on cream, `cream` on navy |
| Fade up | Section content, cards | Enter viewport | CSS opacity + 16px translate | 0.9s, 80ms stagger | none |
| Smooth scroll | Whole site | Always | Lenis | | |
| Sky stages | Activity page | Scroll position | `@property` colour + ScrollTrigger | 1.2s per change | Table 7.4 |
| Sun travels timeline | Activity chapter 3 | Scroll-linked | ScrollTrigger scrub on an SVG circle | | `gold` |
| Route line draws | Activity chapter 10, Atlas | Enter viewport | `.draw` | 2.8s | `gold` route, `reef` for the second route |
| Seal ring turns | Footer, loading | Always when visible | CSS rotate 360 | 60s linear | |
| Wave scroll | Sea scenes, dividers | Always when visible | CSS translateX on a pattern | 2.6s linear | `abyss` at 70 percent |
| Wildlife loops | About, Journal, 404 | Always when visible, pausable | CSS keyframes (Appendix A) | .85s to 5s | Art palette only |
| Bag fills | Activity chapter 8 | Tick an item | GSAP timeline, item drops into an illustrated bag | 0.6s | `gold` check mark |
| Tier switch | Activity chapter 7 | Click | Crossfade photos, count the price up | 0.42s | Selected tier `reef` border |
| Calendar glow | Reserve panel | Always | CSS opacity | 3s | `gold` glow on open dates |
| Circular wipe | Route change | Navigation | View Transitions API with clip-path circle (fallback: fade) | 0.7s | `abyss` wipe |
| Card hover | Experience cards | Hover | CSS | 0.42s | Border to `gold` |
| Vehicle dialog | Add-on pop-up | Open | CSS opacity + 12px rise | 0.42s | Backdrop `abyss` at 55 percent |
| Video facade | Watch section | Hover, focus, press | CSS scale on the play ring, poster brightens | 0.42s | Ring `gold`, `lagoon` on hover; the player replaces the poster on press |

---

## 8. Architecture and stack

### 8.1 Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js (App Router) with TypeScript**, latest stable | React Server Components by default; `"use client"` only for interactive parts |
| Styling | **Tailwind CSS v4** plus the tokens in section 3 | |
| Motion | **GSAP + ScrollTrigger**, **Lenis**, CSS keyframes, SVG line drawing | Section 7 |
| Content (CMS) | **Sanity** (`next-sanity`, Sanity Studio embedded at `/studio`, protected) | Localised fields: `{ en, fr }` |
| Booking | `BookingProvider` interface (section 13.2). Default implementation is the **custom request layer** in our own database. A hosted engine (for example Bókun, FareHarbor, Rezdy or TourCMS) can be plugged in later | The engine is **not chosen yet** |
| Payments | **On-site checkout** on our own pages (`/checkout/[reference]`, `/pay/[token]`) behind a `PaymentProvider` interface (section 13.3). Candidates: **MIPS** or **MobiPaid**. Dev uses a mock provider that already shows the full on-site experience | **Vendor not chosen yet**. Fees, API access and whether the vendor offers an embedded card form (not only a redirect) must be confirmed with each vendor |
| Video | **YouTube** links stored in the CMS, played with the privacy-enhanced domain `youtube-nocookie.com` after the guest presses play (section 13.13) | No video files to host or pay for |
| Guest data | **Postgres** (Neon or Supabase) through **Drizzle ORM**; passwordless email sign-in (Auth.js email provider or Supabase Auth) | Wishlists, bookings, vouchers, invoices stay in our database |
| i18n | **next-intl**, URLs `/en/...` and `/fr/...` | |
| Search | Postgres full-text search first; Algolia or Typesense later | About 80 experiences does not need more |
| Media | Sanity image CDN for photos; **Mux** or Cloudflare Stream for film loops | Poster always provided |
| Weather | **Open-Meteo** forecast and marine APIs (free) | Section 13.6 |
| Email | A transactional email service (Resend or Postmark) with React Email templates | |
| Messaging | WhatsApp click-to-chat links at launch; WhatsApp Business Cloud API later | |
| Hosting | **Vercel** | Preview URL for every pull request |
| Quality | ESLint, Prettier, Vitest, **Playwright**, axe, Lighthouse CI | Section 15 |

### 8.2 Repository layout

```
primaluxgo-web/
├─ docs/
│  ├─ BUILD_PLAN.md                 (this document)
│  └─ decisions.md                  (running log of choices you make)
├─ reference/
│  └─ illustration-board.html       (Appendix A)
├─ public/
│  ├─ brand/                        (outlined logo masters, section 5.6)
│  └─ art/mauritius-outline.svg
├─ src/
│  ├─ app/
│  │  ├─ [locale]/
│  │  │  ├─ layout.tsx
│  │  │  ├─ page.tsx                          Home
│  │  │  ├─ experiences/page.tsx              Atlas + all experiences
│  │  │  ├─ find-your-day/page.tsx
│  │  │  ├─ (collections)/[collection]/page.tsx             ocean | island | sky
│  │  │  ├─ (collections)/[collection]/[slug]/page.tsx      Immersive activity page
│  │  │  ├─ moments/[occasion]/page.tsx
│  │  │  ├─ stays/page.tsx
│  │  │  ├─ stays/[slug]/page.tsx
│  │  │  ├─ transport/page.tsx
│  │  │  ├─ transport/[slug]/page.tsx         Vehicle details
│  │  │  ├─ services/page.tsx                 All services
│  │  │  ├─ services/[service]/page.tsx       Service details
│  │  │  ├─ tailor-made/page.tsx
│  │  │  ├─ offers/page.tsx
│  │  │  ├─ journal/page.tsx, journal/[slug]/page.tsx
│  │  │  ├─ about/page.tsx, reviews/page.tsx, contact/page.tsx, faq/page.tsx
│  │  │  ├─ journey/page.tsx                  My Journey (wishlist board)
│  │  │  ├─ trip/page.tsx                     My Trip (signed in)
│  │  │  ├─ checkout/[reference]/page.tsx     On-site payment (13.3)
│  │  │  ├─ pay/[token]/page.tsx              On-site payment link (balance, confirmed requests)
│  │  │  └─ legal/[page]/page.tsx
│  │  ├─ api/
│  │  │  ├─ availability/route.ts
│  │  │  ├─ booking/route.ts
│  │  │  ├─ vehicle-request/route.ts
│  │  │  ├─ service-request/route.ts
│  │  │  ├─ payments/create/route.ts
│  │  │  ├─ payments/status/route.ts
│  │  │  ├─ weather/route.ts
│  │  │  ├─ fx/route.ts
│  │  │  └─ webhooks/payments/route.ts
│  │  ├─ icon.svg, apple-icon.png, opengraph-image.tsx, sitemap.ts, robots.ts
│  │  ├─ fonts.ts
│  │  └─ globals.css
│  ├─ components/
│  │  ├─ brand/ (Logo, Seal)
│  │  ├─ art/   (illustration components, section 6)
│  │  ├─ ui/    (Button, Dialog, Tabs, Field, Calendar, Toast ...)
│  │  ├─ layout/ (Header, Footer, MobileNav, FloatingContact, LocaleSwitch, CurrencySwitch)
│  │  ├─ experience/ (the 14 chapter components, section 12.4)
│  │  ├─ media/ (YouTubeEmbed, WatchSection, section 13.13)
│  │  ├─ service/ (ServiceCard, ServiceOptions)
│  │  ├─ discovery/ (AtlasMap, FindYourDay, SeasonBar, TodayStrip, CompareDrawer)
│  │  ├─ booking/ (ReservePanel, VehicleAddOnDialog, CheckoutSummary ...)
│  │  ├─ payment/ (PaymentPanel, PaymentStatus)
│  │  └─ motion/ (MotionProvider, ScriptHeading, Reveal)
│  ├─ lib/
│  │  ├─ booking/ (provider.ts, custom.ts)
│  │  ├─ payments/ (provider.ts, mips.ts, mobipaid.ts, mock.ts)
│  │  ├─ db/ (schema.ts, client.ts)
│  │  ├─ sanity/ (client.ts, queries.ts)
│  │  ├─ money.ts, weather.ts, seo.ts, youtube.ts
│  ├─ sanity/ (schemaTypes, structure)
│  ├─ messages/en.json, messages/fr.json
│  └─ middleware.ts
├─ tests/ (playwright)
├─ drizzle/ (migrations)
└─ package.json
```

### 8.3 Environment variables

```
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SANITY_PROJECT_ID=
NEXT_PUBLIC_SANITY_DATASET=production
SANITY_API_READ_TOKEN=
SANITY_REVALIDATE_SECRET=
DATABASE_URL=
AUTH_SECRET=
EMAIL_FROM=
EMAIL_API_KEY=
PAYMENT_PROVIDER=mock            # mips | mobipaid | mock
PAYMENT_MODE=embedded            # embedded (card form on our page) | redirect (vendor page, returns to us)
PAYMENT_PUBLIC_KEY=              # only if the vendor's embedded checkout needs a browser key
PAYMENT_API_KEY=
PAYMENT_WEBHOOK_SECRET=
BOOKING_PROVIDER=custom          # custom | <engine>
MUX_TOKEN_ID= MUX_TOKEN_SECRET=
FX_API_URL=
NEXT_PUBLIC_WHATSAPP_NUMBER=     # international format without +, digits only
NEXT_PUBLIC_ANALYTICS_ID=
```

Never commit secrets. Provide `.env.example` with the keys above and empty values.

### 8.4 Rendering strategy

| Route | Rendering |
|---|---|
| Home, collections, moments, services, journal, about, legal | Static, revalidated by a Sanity webhook (on-demand) |
| Activity page | Static shell; live price, availability and weather fetched on the client |
| Atlas, Find your day | Static with client interaction; data from the CMS at build |
| Stays, Transport, Services (lists and details) | Static with filters on the client; details pages static |
| My Journey | Client-side, saved to local storage and, when signed in, to the database |
| My Trip | Server-rendered, signed in |
| `/checkout/[reference]`, `/pay/[token]` | Server-rendered, never cached, `noindex`; the payment panel is a client component |

---

## 9. Content model (Sanity)

The document types below, plus the shared object `youtubeVideo` (9.7). Every text field is **localised** with the helper below. Prices are stored in **MUR** as integers.

### 9.1 Helpers

`src/sanity/schemaTypes/localized.ts`:

```ts
import { defineField } from "sanity";

export const LANGS = [{ id: "en", title: "English" }, { id: "fr", title: "Français" }] as const;

export function localizedString(name: string, title: string, required = false) {
  return defineField({
    name, title, type: "object",
    fields: LANGS.map((l) => ({ name: l.id, title: l.title, type: "string" })),
    validation: required ? (r) => r.custom((v: any) => (v?.en && v?.fr ? true : "English and French are both required")) : undefined,
  });
}

export function localizedText(name: string, title: string, required = false) {
  return defineField({
    name, title, type: "object",
    fields: LANGS.map((l) => ({ name: l.id, title: l.title, type: "text", rows: 4 })),
    validation: required ? (r) => r.custom((v: any) => (v?.en && v?.fr ? true : "English and French are both required")) : undefined,
  });
}
```

### 9.2 Experience (the main type)

```ts
import { defineType, defineField } from "sanity";
import { localizedString, localizedText } from "./localized";

export const experience = defineType({
  name: "experience",
  title: "Experience",
  type: "document",
  fields: [
    defineField({ name: "placeholder", type: "boolean", initialValue: false }),
    localizedString("name", "Name", true),
    defineField({ name: "slug", type: "slug", options: { source: "name.en" }, validation: (r) => r.required() }),
    defineField({ name: "collection", type: "string", options: { list: ["ocean", "island", "sky"] }, validation: (r) => r.required() }),
    defineField({ name: "subCategory", type: "string" }),
    localizedString("tagline", "Tagline", true),
    defineField({ name: "area", type: "string", options: { list: ["north", "north-west", "west", "south-west", "le-morne", "south-east", "east", "central"] } }),
    defineField({ name: "heroFilm", type: "object", fields: [
      { name: "muxPlaybackId", type: "string" },
      { name: "poster", type: "image", options: { hotspot: true } },
    ] }),
    defineField({ name: "cardImage", type: "image", options: { hotspot: true }, validation: (r) => r.required() }),
    defineField({ name: "video", title: "Watch: YouTube video", type: "youtubeVideo" }),   // section 13.13
    defineField({ name: "quickFacts", type: "object", fields: [
      { name: "durationMinutes", type: "number" },
      { name: "maxGuests", type: "number" },
      { name: "pickupIncluded", type: "boolean" },
      { name: "languages", type: "array", of: [{ type: "string" }] },
      { name: "bookingMode", type: "string", options: { list: ["instant", "request"] }, initialValue: "request" },
      { name: "confirmWithinHours", type: "number" },
      { name: "freeCancellationHours", type: "number" },
    ] }),
    localizedText("feeling", "The feeling (2 to 3 lines, second person)", true),
    defineField({ name: "timeline", type: "array", of: [{ type: "object", fields: [
      { name: "time", type: "string", description: "HH:MM" },
      localizedString("title", "Step"),
      { name: "photo", type: "image" },
      { name: "skyMood", type: "string", options: { list: ["dawn", "morning", "midday", "golden", "dusk"] } },
    ] }] }),
    defineField({ name: "senses", type: "object", fields: [
      localizedString("see", "See"), localizedString("hear", "Hear"), localizedString("taste", "Taste"), localizedString("feel", "Feel"),
    ] }),
    defineField({ name: "host", type: "reference", to: [{ type: "person" }] }),
    defineField({ name: "vessel", type: "object", fields: [
      localizedString("name", "Boat, car or aircraft"), { name: "photos", type: "array", of: [{ type: "image" }] }, { name: "view360", type: "url" },
    ] }),
    defineField({ name: "tiers", type: "array", of: [{ type: "reference", to: [{ type: "tier" }] }] }),
    defineField({ name: "included", type: "array", of: [{ type: "object", fields: [localizedString("item", "Item")] }] }),
    defineField({ name: "notIncluded", type: "array", of: [{ type: "object", fields: [localizedString("item", "Item")] }] }),
    defineField({ name: "goodToKnow", type: "object", fields: [
      { name: "minAge", type: "number" }, { name: "swimmingRequired", type: "boolean" },
      { name: "fitness", type: "string", options: { list: ["easy", "moderate", "demanding"] } },
      localizedText("accessibility", "Accessibility notes"),
    ] }),
    defineField({ name: "packList", type: "array", of: [{ type: "object", fields: [
      localizedString("item", "Item"), { name: "icon", type: "string", description: "Stamp name, see section 6.2" },
    ] }] }),
    defineField({ name: "bestMonths", type: "object", description: "Month index 1 to 12", fields: [
      { name: "best", type: "array", of: [{ type: "number" }] }, { name: "good", type: "array", of: [{ type: "number" }] }, { name: "avoid", type: "array", of: [{ type: "number" }] },
    ] }),
    localizedText("weatherPlanB", "Weather Plan B"),
    defineField({ name: "pickupAreas", type: "array", of: [{ type: "string" }] }),
    defineField({ name: "route", type: "object", fields: [{ name: "svgPath", type: "text", description: "Path in the Atlas coordinate system" }] }),
    defineField({ name: "addOns", type: "array", of: [{ type: "object", fields: [
      { name: "kind", type: "string", options: { list: ["photographer", "champagne", "flowers", "drone", "vehicle", "other"] } },
      localizedString("label", "Label"), { name: "priceMur", type: "number" },
    ] }] }),
    defineField({ name: "supportsVehicleAddOn", type: "boolean", initialValue: true, description: "Shows the vehicle add-on and its pop-up" }),
    defineField({ name: "faq", type: "array", of: [{ type: "object", fields: [localizedString("q", "Question"), localizedText("a", "Answer")] }] }),
    defineField({ name: "moments", type: "array", of: [{ type: "reference", to: [{ type: "signatureMoment" }] }] }),
    defineField({ name: "seo", type: "object", fields: [localizedString("title", "SEO title"), localizedText("description", "SEO description")] }),
    defineField({ name: "status", type: "string", options: { list: ["draft", "published", "coming-soon"] }, initialValue: "draft" }),
  ],
});
```

### 9.3 Other types

| Type | Fields |
|---|---|
| **tier** | `experience` (ref), `name` (signature, private, prestige), `adds` (localised text), `photos`, `pricePerGroupMur`, `supplierCostMur` (hidden from the public API) |
| **collection** | `key` (ocean, island, sky), `title`, `promise`, `intro`, `hero`, `subCategories[]`, `seasonStrip` |
| **signatureMoment** | `key` (romance, family, celebrations, adventure), `title`, `intro`, `hero`, `experiences[]` (refs) |
| **offer** | `experience` (ref), `headline`, `priceFromMur`, `validFrom`, `validTo`, `badge` |
| **service** | see 9.8 (every service has its own details page) |
| **youtubeVideo** (shared object) | see 9.7 |
| **stay** | see 9.4 |
| **vehicle** | see 9.5 |
| **galleryTile** | see 9.6 |
| **article** | `title`, `slug`, `coast`, `season`, `occasion`, `body`, `experiences[]` |
| **person** and **review** | person: name, role (planner, skipper, guide), languages, photo, bio. review: guest first name and country, rating, text, photos, `experience` (ref), `verified` |

### 9.4 Stay

```ts
export const stay = defineType({
  name: "stay", title: "Stay", type: "document",
  fields: [
    defineField({ name: "placeholder", type: "boolean", initialValue: false }),
    localizedString("name", "Name", true),
    defineField({ name: "slug", type: "slug", options: { source: "name.en" }, validation: (r) => r.required() }),
    defineField({ name: "type", type: "string", options: { list: ["resort", "boutique-hotel", "villa", "apartment"] } }),
    defineField({ name: "area", type: "string", options: { list: ["north", "north-west", "west", "south-west", "le-morne", "south-east", "east", "central"] } }),
    localizedString("tagline", "Tagline", true),
    defineField({ name: "cardImage", type: "image", options: { hotspot: true }, validation: (r) => r.required() }),
    defineField({ name: "gallery", type: "array", of: [{ type: "image" }] }),
    defineField({ name: "film", type: "object", fields: [{ name: "muxPlaybackId", type: "string" }, { name: "poster", type: "image" }] }),
    defineField({ name: "video", title: "Watch: YouTube video", type: "youtubeVideo" }),   // section 13.13
    defineField({ name: "highlights", type: "array", of: [{ type: "object", fields: [localizedString("item", "Highlight")] }] }),
    defineField({ name: "amenities", type: "array", of: [{ type: "string" }] }),
    defineField({ name: "priceFromMurPerNight", type: "number" }),
    defineField({ name: "enquiry", type: "object", fields: [{ name: "mode", type: "string", options: { list: ["enquiry", "partner-link"] }, initialValue: "enquiry" }, { name: "partnerUrl", type: "url" }] }),
    defineField({ name: "nearbyExperiences", type: "array", of: [{ type: "reference", to: [{ type: "experience" }] }] }),
    defineField({ name: "status", type: "string", options: { list: ["draft", "published"] }, initialValue: "draft" }),
  ],
});
```

### 9.5 Vehicle

```ts
export const vehicle = defineType({
  name: "vehicle", title: "Vehicle", type: "document",
  fields: [
    defineField({ name: "placeholder", type: "boolean", initialValue: false }),
    localizedString("name", "Name", true),
    defineField({ name: "slug", type: "slug", options: { source: "name.en" }, validation: (r) => r.required() }),
    localizedString("tagline", "Tagline", true),
    localizedText("overview", "Overview (shown on the vehicle details page)"),
    defineField({ name: "video", title: "Watch: YouTube video", type: "youtubeVideo" }),   // section 13.13
    defineField({ name: "class", type: "string", options: { list: ["saloon", "suv", "minivan", "minibus", "luxury", "classic"] } }),
    defineField({ name: "seats", type: "number" }),
    defineField({ name: "luggage", type: "number", description: "Large suitcases" }),
    defineField({ name: "photos", type: "array", of: [{ type: "image" }], validation: (r) => r.min(1) }),
    localizedText("notes", "Notes"),
    defineField({ name: "driver", type: "string", options: { list: ["chauffeur", "self-drive"] }, initialValue: "chauffeur" }),
    defineField({ name: "priceFromMurPerDay", type: "number" }),
    defineField({ name: "priceFromMurPerTransfer", type: "number" }),
    defineField({ name: "order", type: "number" }),
    defineField({ name: "status", type: "string", options: { list: ["draft", "published"] }, initialValue: "draft" }),
  ],
});
```

### 9.6 Gallery tile (every picture must link)

```ts
export const galleryTile = defineType({
  name: "galleryTile", title: "Gallery tile", type: "document",
  fields: [
    defineField({ name: "image", type: "image", options: { hotspot: true }, validation: (r) => r.required() }),
    defineField({ name: "alt", type: "object", fields: [{ name: "en", type: "string" }, { name: "fr", type: "string" }], validation: (r) => r.required() }),
    localizedString("caption", "Caption", true),
    defineField({
      name: "target", title: "Opens", type: "reference",
      to: [{ type: "experience" }, { type: "stay" }],
      validation: (r) => r.required().error("A gallery picture must link to an activity or a stay"),
    }),
    defineField({ name: "order", type: "number" }),
    defineField({ name: "size", type: "string", options: { list: ["small", "wide", "tall"] }, initialValue: "small" }),
  ],
});
```

The Home gallery query returns only tiles whose `target` is a published document. If the target is unpublished, the tile is hidden (never shown without a link).

### 9.7 YouTube video (shared object)

One object, reused by `experience`, `stay`, `vehicle` and `service`. The owner pastes a normal YouTube link; the site extracts the video id and builds the embed itself (13.13).

`src/sanity/schemaTypes/youtubeVideo.ts`:

```ts
import { defineType, defineField } from "sanity";
import { localizedString, localizedText } from "./localized";
import { parseYouTubeId } from "@/lib/youtube";

const validLink = (v?: string) => (!v || parseYouTubeId(v) ? true : "This is not a valid YouTube link");

export const youtubeVideo = defineType({
  name: "youtubeVideo", title: "YouTube video", type: "object",
  fields: [
    defineField({ name: "url", title: "YouTube link (English or default)", type: "url",
      description: "Paste any YouTube link: watch, youtu.be, shorts or embed.",
      validation: (r) => r.uri({ scheme: ["https"] }).custom(validLink) }),
    defineField({ name: "urlFr", title: "YouTube link (French version, optional)", type: "url",
      description: "Used on /fr when present. Otherwise the default link is used.",
      validation: (r) => r.uri({ scheme: ["https"] }).custom(validLink) }),
    localizedString("title", "Video title (read aloud by screen readers; required when a link is set)"),
    localizedText("summary", "One or two lines shown beside the video"),
    defineField({ name: "poster", title: "Poster image", type: "image", options: { hotspot: true },
      description: "Our own still frame. It is shown before play so that nothing loads from YouTube until the guest presses play." }),
    defineField({ name: "startSeconds", type: "number", description: "Optional start time" }),
    defineField({ name: "pending", type: "boolean", initialValue: false,
      description: "Film not supplied yet. The Watch section stays hidden on the live site." }),
  ],
});
```

### 9.8 Service (every service has its own page)

```ts
export const service = defineType({
  name: "service", title: "Service", type: "document",
  fields: [
    defineField({ name: "placeholder", type: "boolean", initialValue: false }),
    localizedString("name", "Name", true),
    defineField({ name: "slug", type: "slug", options: { source: "name.en" }, validation: (r) => r.required() }),
    defineField({ name: "category", type: "string",
      options: { list: ["guides", "concierge", "chauffeur", "photography", "planning", "other"] }, validation: (r) => r.required() }),
    localizedString("tagline", "Tagline", true),
    defineField({ name: "cardImage", type: "image", options: { hotspot: true }, validation: (r) => r.required() }),
    defineField({ name: "gallery", type: "array", of: [{ type: "image" }] }),
    defineField({ name: "video", title: "Watch: YouTube video", type: "youtubeVideo" }),   // section 13.13
    localizedText("overview", "Overview", true),
    defineField({ name: "highlights", type: "array", of: [{ type: "object", fields: [localizedString("item", "Highlight")] }] }),
    defineField({ name: "options", type: "array", of: [{ type: "object", fields: [
      localizedString("name", "Option"), localizedText("description", "What is included"),
      { name: "priceFromMur", type: "number" },
      { name: "unit", type: "string", options: { list: ["per-hour", "per-day", "per-transfer", "per-group", "on-request"] } },
    ] }] }),
    defineField({ name: "included", type: "array", of: [{ type: "object", fields: [localizedString("item", "Item")] }] }),
    defineField({ name: "notIncluded", type: "array", of: [{ type: "object", fields: [localizedString("item", "Item")] }] }),
    defineField({ name: "bookingMode", type: "string", initialValue: "enquiry",
      options: { list: ["instant", "request", "enquiry"] },
      description: "instant = fixed price, pay now on our checkout. request = a planner confirms, then a payment link. enquiry = a planner replies with a quote." }),
    defineField({ name: "priceFromMur", type: "number" }),
    defineField({ name: "relatedExperiences", type: "array", of: [{ type: "reference", to: [{ type: "experience" }] }] }),
    defineField({ name: "relatedVehicles", type: "array", of: [{ type: "reference", to: [{ type: "vehicle" }] }] }),
    defineField({ name: "faq", type: "array", of: [{ type: "object", fields: [localizedString("q", "Question"), localizedText("a", "Answer")] }] }),
    defineField({ name: "seo", type: "object", fields: [localizedString("title", "SEO title"), localizedText("description", "SEO description")] }),
    defineField({ name: "status", type: "string", options: { list: ["draft", "published", "coming-soon"] }, initialValue: "draft" }),
  ],
});
```

### 9.9 Content checks (run in CI and before launch)

`npm run check:content` fails when: a published document has `placeholder: true`; a gallery tile has no target; a localised field is missing French; a `youtubeVideo.url` is set but has no `title`. It **warns** when a published activity, stay, vehicle or service has no video. `npm run check:content -- --strict` (used before launch) turns that warning into a failure, so nothing goes live without its Watch section unless the owner marks it `pending` on purpose.

---

## 10. Routes

URLs are short, readable and language-prefixed. Each route maps to a page spec in section 12.

| Route | Page | Rendering |
|---|---|---|
| `/` | Home | Static |
| `/experiences` | Island Atlas and all experiences | Static + client |
| `/find-your-day` | Guided finder | Client |
| `/ocean`, `/island`, `/sky` | Collection page with activity cards | Static |
| `/ocean/[slug]`, `/island/[slug]`, `/sky/[slug]` | Immersive activity page | Static + live price |
| `/moments/[occasion]` | Signature Moment | Static |
| `/stays` | Stays listing | Static + filters |
| `/stays/[slug]` | Stay detail | Static |
| `/transport` | Transport (vehicles on display) | Static + dialog |
| `/transport/[slug]` | Vehicle details (with Watch video) | Static + dialog |
| `/services` | All services | Static |
| `/services/[service]` | Service details (guides, concierge, chauffeur transfers and the rest) | Static |
| `/tailor-made` | Tailor-made journeys and planning form | Static + form |
| `/offers` | Offers | Static, short revalidation |
| `/journal`, `/journal/[slug]` | Journal | Static |
| `/about`, `/reviews`, `/contact`, `/faq` | Supporting pages | Static |
| `/journey` | My Journey board | Client |
| `/trip` | My Trip | Server, signed in |
| `/checkout/[reference]` | On-site payment for a booking or service order | Server, never cached, `noindex` |
| `/pay/[token]` | On-site payment link (balance, confirmed requests, quotes) | Server, never cached, `noindex` |
| `/legal/[page]` | Terms, privacy, cancellation, weather policy, licence | Static |

A sitemap, structured data (section 13.9) and canonical and `hreflang` links between languages are generated automatically.

---

## 11. Global layout

### 11.1 Header

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  PrimaLuxGo         OCEAN  ISLAND  SKY  STAYS  TRANSPORT  MORE ▾   EN | FR  Rs ▾  ♡  [Reserve] │
│  PRIVATE MAURITIUS                                                       (WhatsApp icon + number) │
└──────────────────────────────────────────────────────────────────────────────┘
```

- Left: `<Logo variant="wordmark" />`.
- Centre: Ocean, Island, Sky, Stays, Transport, then **More** (Services, Find your day, Signature Moments, Tailor-made, Offers, Journal, About, Contact). **Services** may also sit in the main row on desktop if space allows.
- Right: language switch, currency switch, My Journey heart with count, a **Reserve** button (opens the Find-a-day dialog or goes to `/experiences`) and a visible **WhatsApp** link ("Speak to a Planner").
- On Home it sits over the hero, transparent, with cream text; after 80px of scroll it becomes `cream` with a 1px `rule` bottom border and reef text.
- Phone: wordmark left; hamburger right; a full-screen navy menu with script links; a floating **Speak to a Planner** WhatsApp button bottom-right and a sticky **Reserve** bar on activity pages.

### 11.2 Footer

Navy band, three columns on desktop: reversed lockup with slogan in script; link columns (Collections: Ocean, Island, Sky, Signature Moments, Stays, Transport, Services; Plan; Company; Legal); contact (WhatsApp, email, hours and languages of planners). Under it a gold double rule, the seal turning slowly, and the licence line ("Tourism licence no. [placeholder]"). A language and currency switch repeats.

### 11.3 Page frame

- Max content width 1200px; text columns 65ch.
- Vertical rhythm: section padding `clamp(56px, 9vw, 120px)` top and bottom. Lots of white space.
- Alternate cream and sand bands; use a divider plate (section 6) between major sections.
- Breakpoints: 640, 834, 1100, 1440.

---

## 12. Page specifications

### 12.1 Home (11 sections)

```
┌────────────────────────────────────────────────────────────────┐
│ 1  HEADER (transparent over hero)                              │
├────────────────────────────────────────────────────────────────┤
│ 2  HERO FILM  + script headline + slogan + two buttons         │
├────────────────────────────────────────────────────────────────┤
│ 3  TRUST STRIP + how it works (3 steps)                        │
├────────────────────────────────────────────────────────────────┤
│ 4  THREE ARCH DOORWAYS: Ocean | Island | Sky                   │
├────────────────────────────────────────────────────────────────┤
│ 5  TODAY IN MAURITIUS (navy strip)                             │
├────────────────────────────────────────────────────────────────┤
│ 6  SIGNATURE MOMENTS (4 occasion tiles)                        │
├────────────────────────────────────────────────────────────────┤
│ 7  OFFERS as invitation cards                                  │
├────────────────────────────────────────────────────────────────┤
│ 8  ISLAND ATLAS teaser                                         │
├────────────────────────────────────────────────────────────────┤
│ 9  FRAMED GALLERY (every picture links to its activity or stay)│
├────────────────────────────────────────────────────────────────┤
│ 10 PLANNERS and GUEST QUOTES                                   │
├────────────────────────────────────────────────────────────────┤
│ 11 TAILOR-MADE BAND, then FOOTER                               │
└────────────────────────────────────────────────────────────────┘
```

| # | Section | Content and behaviour | Data |
|---|---|---|---|
| 1 | Header | Section 11.1 | |
| 2 | Hero | Full-screen film loop (poster fallback) with a navy scrim at 35 percent. Kicker "PRIVATE MAURITIUS". Headline in script (write-on): **"Dawn to Dusk, Privately Yours."** Two buttons: **Find your day** (primary on navy: gold) and **Speak to a Planner** (WhatsApp, secondary). A thin scroll hint. The hero height is `min(88svh, 820px)`, never forced to 100vh | `siteSettings.heroFilm` |
| 3 | Trust strip | Licence number, rating with review count, "Private, never shared" line, and three steps in caps: **CHOOSE · PERSONALISE · RELAX**. Gold double rule above | `siteSettings`, reviews summary |
| 4 | Arch doorways | Three arch plates (`ArchOcean`, `ArchIsland`, `ArchSky`) in a row (stack on phone). Under each: script name, one-line promise, "Explore Ocean". Hover: the scene inside the arch animates a little (waves drift, clouds move) and the gold frame brightens | `collection` |
| 5 | Today in Mauritius | Navy strip: sea state, wind, air temperature, sunrise and sunset, and a "Best pick today" experience link. Sky-stage colour matches the time of day in Mauritius (Indian/Mauritius). Falls back to a static line if the API fails | Weather route, section 13.6 |
| 6 | Signature Moments | Four tall tiles: Romance, Family, Celebrations, Adventure, each with a photo, script title and short line. Link to `/moments/[occasion]`. Under the tiles, an **Also from PrimaLuxGo** row of small cards for Stays, Transport and each service (Private Guides, Concierge, Chauffeur Transfers), each linking to its listing or details page | `signatureMoment`, `service` |
| 7 | Offers | Up to 3 invitation cards: photo, script headline, "From Rs ...", valid dates, and a **Reserve** button that opens the activity page with the reserve panel open (section 13.1) | `offer` |
| 8 | Atlas teaser | `AtlasMap` at about 60 percent width, a short paragraph and a button **Explore the island** to `/experiences`. Place dots are clickable; routes draw in on enter | `AtlasMap` |
| 9 | Gallery | Framed grid (masonry with `small`, `wide` and `tall` tiles). **Every tile is a link** to its activity (or stay). Hover: gold inner frame fades in, caption slides up ("Private Catamaran Day · Ocean"). Keyboard focusable. 9 to 12 tiles on Home, link "See all experiences" | `galleryTile` |
| 10 | Planners and quotes | Two or three planner portraits with languages and a **Speak to [name]** link; below, a slow quote slider in script (`t-quote`) with guest first name and country | `person`, `review` |
| 11 | Tailor-made band | Navy band: "Tell us your dates and we will arrange the rest." Buttons **Plan my trip** (form) and **WhatsApp**. Then the footer | |

### 12.2 Experiences page (`/experiences`)

1. Hero with the Atlas filling the width (`AtlasMap`, large), title "Explore the island".
2. Beside or below the map: a list of experiences for the chosen area (updates on dot click; default shows all).
3. Filters: collection (Ocean, Island, Sky), who is coming, mood (Calm, Thrill, Romance, Celebrate, Family, Discover), duration, instant or request, best this month.
4. Result cards use the same `ExperienceCard` as the collection pages (12.3). This page lists **all activities** from Ocean, Island and Sky.
5. A band under the results: "Looking for a guide, a chauffeur or a concierge?" with a link to **`/services`** and three small service cards, so that activities and services are always reachable from each other.

### 12.3 Collection page (`/ocean`, `/island`, `/sky`)

Same template for all three.

1. **Hero:** film or photo, script name, one-line promise, short intro (2 to 3 sentences). The matching arch plate sits at the side on desktop.
2. **Sub-category tabs** (sticky): for example Ocean: Cruises and Charters, Thrills on the Water, Beneath the Surface, Wildlife and Fishing.
3. **Filters:** coast, duration, who is coming, suitable for children, price range, instant or request.
4. **Activity cards in a grid** (`ExperienceCard`):

```
┌───────────────────────────────┐
│  [photo, 4:5, hover zoom]  ♡  │   ♡ saves to My Journey
│  badges: Private · Plan B …   │
├───────────────────────────────┤
│  OCEAN · CRUISES              │   kicker (gold-ink)
│  Private Catamaran Day        │   script title (t-h3)
│  One-line description…        │   serif
│  7 HOURS · UP TO 6 GUESTS     │   caps facts
│  From Rs 62,000 (about €1,140)│
│  [ Discover ]  [ Book now ]   │
└───────────────────────────────┘
```

   - Clicking the **photo, title or Discover** opens the activity page.
   - **Book now** opens the activity page with the reserve panel open and the date picker focused (`?book=1#reserve`). On `instant` items the button reads **Book now**; on `request` items it still reads **Book now** and the panel says "Confirmed by a planner within X hours".
   - Badges come from the data: Private, Plan B included, Family friendly, Instant confirmation.
5. **Our favourite:** one highlighted signature experience mid-page (larger card on navy).
6. **Best time:** a month strip for the collection.
7. **Guest reviews** for this collection.
8. **Cannot decide?** band with **Find your day** and WhatsApp.
9. **Cross-links** to the other two collections as arch plates.

### 12.4 Immersive activity page (`/ocean/[slug]`)

A scroll-told story in **14 chapters**. A **Quick view / Immersive** toggle (top right) lets practical readers see the facts as a plain page (the Watch section is included in both views). The page wrapper is `.sky-scope` (section 7.4). A sticky **Reserve bar** appears after chapter 1: price from, **Reserve now**, **Speak to a Planner**, and a heart.

| # | Chapter | Component | What the guest sees | Motion |
|---|---|---|---|---|
| 1 | Arrival | `HeroFilm` | Full-screen film loop, name in script, tagline, quick facts (duration, group size, pickup, instant or request) | Title writes on; the Reserve bar slides in on scroll |
| 2 | The feeling | `Feeling` | Two or three lines in the second person | Words fade in with scroll |
| 3 | Your day, hour by hour | `SkyTimeline` | Vertical timeline from pickup to return, each step with a photo and time | Sky colour follows `skyMood` (7.4); a gold sun travels the line |
| 4 | Senses | `SensesCards` | See, hear, taste, feel: four small cards with a sentence each | Cards lift on hover; optional ambient sound button |
| 5 | Watch | `WatchSection` | The activity's **YouTube film** in a framed 16:9 player on a navy band, with a one-line caption. The poster is ours; the video loads only after the guest presses play (13.13) | The frame draws in; the play ring grows on hover. Section hidden when no video is set |
| 6 | Hosts and vessel | `HostAndVessel` | Skipper or guide profile with languages; photos or a 360 view of the boat, car or helicopter | Drag to rotate the 360 view |
| 7 | Choose your tier | `TierCompare` | Signature, Private and Prestige side by side on a navy band | Toggling changes photos, menu, and price (count-up) |
| 8 | Pack your bag | `PackYourBag` | Checklist with activity stamps; age, fitness, swimming and accessibility notes (`goodToKnow`) | Ticked items drop into an illustrated bag; **Send me this list** by email or WhatsApp |
| 9 | Weather and Plan B | `WeatherPlanB` | Best months bar, sea conditions today, what happens if weather turns | Small animated sea-state gauge |
| 10 | Where | `RouteMap` | Atlas-style illustrated map with pickup areas and the route | Route line draws itself |
| 11 | Included and not included | `IncludedColumns` | Two columns | Static |
| 12 | Make it yours | `AddOns` | Add-on cards: photographer, champagne and cake, flowers, drone video, **vehicle** | Totals update live. The **vehicle** card opens the pop-up (13.4) |
| 13 | Voices | `Reviews` | Verified reviews for this experience, with guest photos | Slow carousel |
| 14 | Reserve | `ReservePanel` | Availability calendar, guests, tier, live price, then **pay on our checkout** (deposit or full) or send a request | Open dates glow; see 13.1 and 13.3 |

Extras on every activity page: save to My Journey, send to a travel partner on WhatsApp, a short FAQ (5 to 8 questions), "Continue the story" suggestions (three related experiences that combine into a full day), safety and licence line, and structured data (13.9).

**Desktop layout of chapter 14 and the sticky panel:** from chapter 3 on, a right-hand sticky booking panel (price from, tier, date, guests, **Reserve now**, **Speak to a Planner**). On phones this becomes a bottom bar that expands to a sheet.

### 12.5 Stays (`/stays` and `/stays/[slug]`)

Listing:

1. Hero: "Where you stay", short intro, a calm photo or film.
2. Filters: area, type (resort, boutique hotel, villa, apartment), price from.
3. `StayCard` grid: photo, kicker (area and type), script name, tagline, "From Rs x per night", **View stay** button, heart. Cards use the same invitation style as activity cards.
4. Band: "Stay anywhere. We will arrange the rest." with a link to Transport and a note that the hotel you choose can be reused in the vehicle pop-up.

Detail (`/stays/[slug]`):

1. Hero gallery (5 to 8 photos or a film).
2. Quick facts: area, type, price from, best for.
3. **Watch:** the stay's YouTube video (`WatchSection`, 13.13).
4. Overview and highlights, amenities list.
5. **Nearby experiences** (`nearbyExperiences`) as `ExperienceCard`s with Book now.
6. Enquiry: **Enquire about this stay** (form: dates, guests, message) or, when `enquiry.mode` is `partner-link`, a link out. WhatsApp always available.
7. "Add a private transfer" link opens the vehicle pop-up with this stay preselected as the hotel.

Accommodation is enquiry-based; there is no online payment for stays at launch. The checkout (13.3) is built so an optional deposit can be switched on for a stay later without new pages.

### 12.6 Transport (`/transport`)

Mainly for display; transport is sold as an add-on to activities.

1. Hero: "Arrive in comfort", short intro, photo of the fleet.
2. Short explainer: "Add a vehicle to any activity, or ask for one on its own."
3. `VehicleCard` grid: photo, name, class, seats, luggage, driver (chauffeur or self-drive), "From Rs x per transfer / per day", buttons **Details** (opens the vehicle page) and **Choose vehicle**.
4. **Choose vehicle** opens the same `VehicleAddOnDialog` (13.4), used here without an activity ("on its own") so the request goes to a planner.
5. Band: how it works in three steps (choose, tell us your hotel and dates, a planner confirms).
6. FAQ (airport pickups, child seats, waiting time, fuel and tolls).

**Vehicle details (`/transport/[slug]`)**, one page per vehicle:

1. Hero gallery of the vehicle (`photos`), name in script, tagline.
2. Specs: class, seats, large suitcases, driver (chauffeur or self-drive), "From Rs x per transfer / per day".
3. **Watch:** the vehicle's YouTube video (13.13).
4. Overview and notes (`overview`, `notes`): comfort, child seats, airport meet and greet.
5. How it is sold: as an add-on to any activity, or on its own as a request. A planner confirms, then the guest pays through an on-site payment link (13.3).
6. Primary button **Choose this vehicle** (opens `VehicleAddOnDialog` with this vehicle preselected); secondary **Speak to a Planner**.
7. Related: activities that pair well with a private vehicle (`ExperienceCard`s) and the Chauffeur Transfers service.

### 12.7 Other pages

| Page | Layout |
|---|---|
| **Signature Moment** | Hero, intro, grid of the experiences in that occasion (ExperienceCards), a suggested day timeline, quote |
| **Services index** (`/services`) | Hero "Everything we arrange", filter by category (guides, concierge, chauffeur, photography, planning), `ServiceCard` grid (photo, kicker, script name, tagline, "From Rs x", **View service** and **Book** / **Request** / **Enquire**), a band linking to Transport and to Tailor-made |
| **Service details** (`/services/[service]`) | 1 Hero (photo or film, name in script, tagline). 2 Overview and highlights. 3 **Watch**: the service's YouTube video (13.13). 4 Options with "From Rs x" and unit. 5 Included and not included. 6 Related activities and vehicles (the chauffeur page links to `/transport`). 7 FAQ. 8 **Book / Request / Enquire** by `bookingMode`: `instant` opens the on-site checkout (13.3); `request` sends the request, a planner confirms and an on-site payment link follows; `enquiry` sends a form and a planner replies with a quote. WhatsApp always available |
| **Tailor-made** | Sample itineraries as horizontal day strips; the **Plan my trip** form (dates, guests, occasion, hotel, interests, budget band, contact) |
| **Offers** | Invitation cards grid with valid dates and badges |
| **Journal** | Wide hero, article cards with coast, season, occasion filters; article page has a narrow text column with inline experience cards |
| **About** | Philosophy, story, planners, standards, responsible luxury, credentials and licence, wildlife vignettes |
| **Reviews** | Rating summary, filter by experience, photo wall |
| **Contact** | Planner cards, WhatsApp, form, hours and languages |
| **FAQ and legal** | Plain, readable, searchable. Pages: terms, privacy and cookies, cancellation, weather policy, licence and insurance, gift vouchers |
| **My Journey** | Board with days, drag and drop, notes, share link, send to planner |
| **My Trip** | Itinerary timeline, vouchers, invoices, planner chat link, pre-arrival checklist, day-of status |
| **404** | A wildlife scene (dodo walking), script "This path leads nowhere. Let us find you a better one.", links to Ocean, Island, Sky |

---

## 13. Functionality

### 13.1 Book now and Reserve

**Entry points:** card **Book now**, offer **Reserve**, sticky **Reserve** bar, hero **Reserve** on the activity page, Find your day result.

**Flow (all entry points land on the activity page's reserve panel):**

1. `?book=1#reserve` opens the panel and focuses the date picker.
2. **Step 1:** date (calendar shows only open departures, which glow), guests, tier, live price (MUR with converted display).
3. **Step 2:** personal touches: hotel (select from Stays or type), pickup time, dietary needs, occasion, add-ons (including the vehicle add-on, see 13.4).
4. **Step 3:** contact details, then:
   - `instant`: the booking is saved as `pending-payment` and the guest lands on **our own checkout page** `/checkout/[reference]` to pay a deposit or in full (13.3). On payment the booking is confirmed.
   - `request`: submit the request. The planner confirms within `confirmWithinHours`. Payment is taken only after confirmation, through an **on-site payment link** (`/pay/[token]`) sent by email and WhatsApp (or captured as a hold if the provider supports it).
5. Confirmation screen: `TicketStub` plate, reference, what happens next, add to calendar, WhatsApp the planner.

**Services and vehicles** follow the same pattern with their own forms: `POST /api/service-request` for services and `POST /api/vehicle-request` for vehicles (13.4). Fixed-price services (`bookingMode: instant`) go straight to `/checkout/[reference]`; the rest wait for a planner and then use `/pay/[token]`.

**Rules:** the Reserve panel never loses the guest's choices on reload (stored in `sessionStorage`). If availability or payment fails, the guest can still send a **request** (never a dead end).

### 13.2 Booking provider interface

The booking engine is not chosen. Code against this interface. The default implementation stores requests in Postgres and notifies planners.

`src/lib/booking/provider.ts`:

```ts
export type Tier = "signature" | "private" | "prestige";

export type AvailabilityQuery = { experienceId: string; from: string; to: string; guests: number; tier: Tier };
export type AvailabilityDay = { date: string; open: boolean; priceMur?: number; remaining?: number };

export type BookingInput = {
  experienceId: string;
  date: string;               // YYYY-MM-DD
  guests: number;
  tier: Tier;
  hotel?: string;
  pickupTime?: string;
  notes?: string;
  addOns: { kind: string; priceMur: number }[];
  vehicleAddOn?: VehicleAddOnInput; // see 13.4
  contact: { name: string; email: string; phone?: string; country?: string; locale: "en" | "fr" };
  mode: "instant" | "request";
};

export type BookingResult = { id: string; status: "confirmed" | "requested" | "pending-payment"; reference: string };

export interface BookingProvider {
  getAvailability(q: AvailabilityQuery): Promise<AvailabilityDay[]>;
  createBooking(input: BookingInput): Promise<BookingResult>;
  confirmBooking(id: string): Promise<BookingResult>;   // planner action for request-to-book
  cancelBooking(id: string, reason: string): Promise<void>;
}
```

`src/lib/booking/custom.ts` (default): availability comes from a `departures` table (date, capacity, open flag) that planners edit in a small back office at `/studio/planner` (or in Sanity). `createBooking` writes to the `bookings` table with status `requested` (or `pending-payment` for instant), emails the guest and notifies planners (email and WhatsApp link). `confirmBooking` sets `confirmed` and sends the payment link.

Tables (Drizzle):

```ts
import { pgTable, uuid, text, integer, timestamp, boolean, date, jsonb } from "drizzle-orm/pg-core";

export const departures = pgTable("departures", {
  id: uuid("id").defaultRandom().primaryKey(),
  experienceId: text("experience_id").notNull(),
  date: date("date").notNull(),
  capacity: integer("capacity").notNull().default(1),
  open: boolean("open").notNull().default(true),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").defaultRandom().primaryKey(),
  reference: text("reference").notNull().unique(),
  status: text("status").notNull(),                 // requested | pending-payment | confirmed | cancelled
  experienceId: text("experience_id").notNull(),
  date: date("date").notNull(),
  guests: integer("guests").notNull(),
  tier: text("tier").notNull(),
  totalMur: integer("total_mur").notNull(),
  depositMur: integer("deposit_mur").notNull().default(0),
  payload: jsonb("payload").notNull(),              // BookingInput
  userId: uuid("user_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const vehicleRequests = pgTable("vehicle_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  bookingId: uuid("booking_id"),                    // null when requested on its own
  vehicleSlug: text("vehicle_slug").notNull(),
  hotel: text("hotel").notNull(),
  dateFrom: date("date_from").notNull(),
  dateTo: date("date_to").notNull(),
  pickupTime: text("pickup_time"),
  notes: text("notes"),
  status: text("status").notNull().default("requested"),   // requested | confirmed | declined
  contact: jsonb("contact"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const journeyItems = pgTable("journey_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull(),
  experienceId: text("experience_id").notNull(),
  day: integer("day"),
  note: text("note"),
});
```

### 13.3 Payments (on-site checkout)

**Owner requirement: the payment gateway is inside the website.** A guest pays on our own pages, in our design, with our summary beside the card form, and never has to start a payment anywhere else. Which vendor processes the card (MIPS or MobiPaid) is open (section 18); everything goes through one interface so the vendor can change without touching a page.

**Two ways to put the gateway inside the site.** The vendor decides which is possible. Ask both vendors for it in writing (section 18).

| Mode | What the guest sees | When to use |
|---|---|---|
| **embedded** (preferred) | The vendor's card form or widget (hosted fields, iframe or script) sits **on our `/checkout/[reference]` page**, framed in our style. The guest never leaves the site | If the vendor offers an embedded or hosted-fields checkout |
| **redirect** (fallback) | Our checkout page shows the summary and a **Pay securely** button, the vendor's secure page opens, and the guest **returns automatically to our page** with the result | If the vendor only offers a hosted page. Our pages still own the summary, the status and the confirmation |

Set with `PAYMENT_MODE` (section 8.3). The `mock` provider implements both so the whole experience can be built and tested before a vendor is chosen.

**What can be paid, and where:**

| Item | When the guest pays | Amount | Page |
|---|---|---|---|
| Activity, `instant` | Straight after the reserve flow | Deposit (default 30 percent) or in full | `/checkout/[reference]` |
| Activity, `request` | After a planner confirms | Deposit or in full | `/pay/[token]` |
| Service, `instant` (fixed price) | Straight after the form | In full | `/checkout/[reference]` |
| Service, `request` or `enquiry` | After a planner confirms or quotes | The confirmed amount | `/pay/[token]` |
| Vehicle add-on | With its activity booking. A vehicle requested on its own is paid after a planner confirms | Confirmed price | `/checkout/[reference]` or `/pay/[token]` |
| Balance | Link sent 7 days before the activity | Remaining amount | `/pay/[token]` |
| Stay | Enquiry only at launch | None | Optional later through the same pages |

`/pay/[token]` uses a random single-purpose token (32 bytes, URL-safe, expires, stored hashed). It is the same payment panel as `/checkout/[reference]`.

`src/lib/payments/provider.ts`:

```ts
export type CheckoutSession =
  | { kind: "embedded"; providerRef: string; embed: { scriptUrl?: string; iframeUrl?: string; token: string } }
  | { kind: "redirect"; providerRef: string; redirectUrl: string };

export type CheckoutInput = {
  paymentId: string; reference: string; amountMur: number; displayCurrency: string; locale: "en" | "fr";
  returnUrl: string; cancelUrl: string; customer: { name: string; email: string };
};

export interface PaymentProvider {
  readonly capabilities: { embedded: boolean; redirect: boolean; deposits: boolean; refunds: boolean; currencies: string[] };
  createCheckout(input: CheckoutInput, mode: "embedded" | "redirect"): Promise<CheckoutSession>;
  verifyWebhook(req: Request): Promise<{ providerRef: string; paymentId: string; status: "paid" | "failed" | "refunded"; amountMur: number } | null>;
  refund(providerRef: string, amountMur: number): Promise<void>;
}
```

`createCheckout` is called with the mode in `PAYMENT_MODE`. If the active vendor's `capabilities.embedded` is false, use `redirect` and log it in `docs/decisions.md`.

Add to the Drizzle schema (next to the tables in 13.2):

```ts
export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  kind: text("kind").notNull(),                       // booking | service | vehicle | stay
  refId: uuid("ref_id").notNull(),                    // id in bookings, service_requests or vehicle_requests
  purpose: text("purpose").notNull(),                 // deposit | balance | full
  amountMur: integer("amount_mur").notNull(),
  status: text("status").notNull().default("created"),// created | paid | failed | refunded
  provider: text("provider").notNull(),
  providerRef: text("provider_ref").unique(),
  tokenHash: text("token_hash").unique(),             // for /pay/[token] links
  expiresAt: timestamp("expires_at"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const serviceRequests = pgTable("service_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  reference: text("reference").notNull().unique(),
  serviceSlug: text("service_slug").notNull(),
  optionName: text("option_name"),
  date: date("date"),
  guests: integer("guests"),
  message: text("message"),
  status: text("status").notNull().default("requested"),  // requested | quoted | confirmed | cancelled
  quotedMur: integer("quoted_mur"),
  contact: jsonb("contact").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

**Checkout page flow (`/checkout/[reference]`, server component):**

1. Load the booking or service order by `reference`. If it is already paid, show the confirmation.
2. Create or reuse a pending `payments` row and call `createCheckout` through `POST /api/payments/create`.
3. Render the page: left, the **summary** (what is being paid for, date, guests, tier, vehicle add-on, amount in MUR with the converted display amount as information, deposit and balance dates); right, the **`PaymentPanel`** (embedded form, or the **Pay securely** button in redirect mode). Under it: "Payments are processed securely. We never see or store your card details." and **Speak to a Planner**.
4. When the vendor reports completion in the browser, `PaymentPanel` polls `GET /api/payments/status?reference=` every 2 seconds for up to 60 seconds. **The webhook is the source of truth**: only the webhook marks a payment paid. If the webhook has not arrived after 60 seconds, show "We are confirming your payment. You will receive an email shortly" (never "failed").
5. On `paid`: show the confirmation screen (`TicketStub`), send the email with the invoice, and confirm the booking.

`src/components/payment/PaymentPanel.tsx` (skeleton; the vendor-specific mounting is a TODO until a vendor is chosen. Do not guess vendor scripts):

```tsx
"use client";
import { useEffect, useRef } from "react";
import type { CheckoutSession } from "@/lib/payments/provider";

type Props = { session: CheckoutSession; title: string; payLabel: string; onSettled: () => void };

export function PaymentPanel({ session, title, payLabel, onSettled }: Props) {
  const mount = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (session.kind !== "embedded" || !session.embed.scriptUrl) return;
    const el = document.createElement("script");
    el.src = session.embed.scriptUrl;
    el.async = true;
    el.dataset.token = session.embed.token;
    el.onload = () => {
      // TODO(vendor): mount the vendor widget into mount.current, then call onSettled() when it reports completion.
    };
    document.body.appendChild(el);
    return () => el.remove();
  }, [session, onSettled]);

  if (session.kind === "redirect") {
    return <a className="btn-primary" href={session.redirectUrl}>{payLabel}</a>;
  }
  if (session.embed.iframeUrl) {
    return <iframe title={title} src={session.embed.iframeUrl} className="payment-frame" allow="payment" />;
  }
  return <div ref={mount} className="payment-mount" aria-live="polite" />;
}
```

**Rules:**

- `mock.ts` is the default in development and tests. In `embedded` mode it renders a fake card form on `/checkout/mock` that submits paid or failed; in `redirect` mode it redirects there and back. Playwright tests use it.
- `mips.ts` and `mobipaid.ts` are stubs with `TODO` markers until the owner selects a vendor and supplies credentials and API documentation. **Do not guess endpoints, script URLs or field names.**
- Amounts are charged in MUR unless the vendor supports other currencies. The site displays other currencies for information only.
- Webhook at `/api/webhooks/payments`: verify the signature, make the handler **idempotent** (keyed by `providerRef`), then mark the `payments` row `paid`, confirm the booking or service order, send the email and invoice.
- Deposit rule (default): 30 percent at booking, balance 7 days before; configurable per experience. Service and vehicle payments are full amount unless a planner sets a deposit when confirming.
- **Never store card data and never post card numbers to our server.** Use only the vendor's embedded fields, iframe or hosted page.
- Failure paths: a declined or abandoned payment returns to the same page with a clear message and a retry button. An `instant` booking left in `pending-payment` is released after 30 minutes. Every failure screen offers **Send as a request instead** and **Speak to a Planner** (never a dead end).
- Refunds are issued from the planner back office through `refund()` and recorded on the `payments` row.
- Security headers: the Content-Security-Policy allows the payment vendor's domain in `script-src` and `frame-src` only once the vendor is chosen (15.4).

**Questions for each vendor (ask in writing, section 18):** Do you offer an embedded or hosted-fields checkout (not only a redirect)? A test account and API documentation? Fees (setup, monthly, per transaction) for Mauritius? Which cards and local methods, and which currencies besides MUR? Webhooks with signatures? Refunds and partial refunds by API? Payment links?

Vendor notes gathered so far (from public pages, to be confirmed in writing): MIPS publishes monthly plans from Rs 730 to Rs 2,200 per month (cheaper on 12 and 24 month terms); MobiPaid's pricing page that was readable lists no setup or monthly fees but was the Zimbabwe version, so Mauritius pricing is unconfirmed.

### 13.4 Vehicle add-on pop-up

Every activity with `supportsVehicleAddOn: true` has a **vehicle** add-on card in chapter 12 and in step 2 of the reserve flow. Selecting it opens the pop-up. The Transport page opens the same pop-up.

**Fields (in this order):**

| Field | Control | Rules |
|---|---|---|
| Vehicle | Visual picker of `vehicle` cards (photo, name, seats, luggage, "from" price). One selected. Preselected when opened from a vehicle card | Required. Disable vehicles whose `seats` is less than the party size |
| Hotel | Combobox: type to search our **Stays**, or choose **"Another hotel or address"** and type it | Required. Stores `stayId` when chosen from the list, plus the display name |
| Dates | Date range: **From** and **To** (default: the activity date for both, a single-day transfer) | Required. From must not be in the past. To must not be before From |
| Pickup time | Time select, 15-minute steps | Optional. Defaults to the activity's pickup time minus 30 minutes |
| Notes | Textarea | Optional (child seats, flight number, luggage) |

**Behaviour:**

- Opens as a centred dialog on desktop and a bottom sheet on phones. Focus moves to the first field; `Esc` closes; focus returns to the add-on card.
- Backdrop `abyss` at 55 percent; panel `paper` with the gold inner frame; title in script "Add a private vehicle".
- Live summary at the bottom: vehicle, hotel, dates, and "from Rs x" (per transfer or per day, from the vehicle data). Text: "A planner confirms availability and the final price."
- Buttons: **Add to my booking** (primary) and **Cancel**. When opened from the Transport page without an activity the primary button reads **Send request** and asks for name, email and phone as well.
- On add, the add-on card shows a tick, the vehicle name and **Edit**; the reserve panel total shows the price as "from" with a note.

**Data shape:**

```ts
import { z } from "zod";

export const vehicleAddOnSchema = z.object({
  vehicleSlug: z.string().min(1),
  stayId: z.string().optional(),
  hotelName: z.string().min(2, "Tell us where you are staying"),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pickupTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  notes: z.string().max(500).optional(),
}).refine((v) => v.dateTo >= v.dateFrom, { path: ["dateTo"], message: "The end date cannot be before the start date" });

export type VehicleAddOnInput = z.infer<typeof vehicleAddOnSchema>;
```

**Component skeleton** (`src/components/booking/VehicleAddOnDialog.tsx`, uses Radix Dialog, react-hook-form and the schema above):

```tsx
"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { vehicleAddOnSchema, type VehicleAddOnInput } from "@/lib/booking/vehicle";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicles: { slug: string; name: string; seats: number; luggage: number; photo: string; fromMur: number }[];
  stays: { id: string; name: string }[];
  partySize: number;
  defaultDate?: string;
  initialVehicleSlug?: string;
  initialStayId?: string;
  standalone?: boolean;                 // true on /transport: adds contact fields and sends a request
  onSubmit: (value: VehicleAddOnInput) => void | Promise<void>;
};

export function VehicleAddOnDialog(p: Props) {
  const form = useForm<VehicleAddOnInput>({
    resolver: zodResolver(vehicleAddOnSchema),
    defaultValues: {
      vehicleSlug: p.initialVehicleSlug ?? "",
      stayId: p.initialStayId,
      hotelName: p.stays.find((s) => s.id === p.initialStayId)?.name ?? "",
      dateFrom: p.defaultDate ?? "",
      dateTo: p.defaultDate ?? "",
    },
  });
  return (
    <Dialog.Root open={p.open} onOpenChange={p.onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-panel" aria-describedby="vehicle-help">
          <Dialog.Title className="t-h3">Add a private vehicle</Dialog.Title>
          <p id="vehicle-help" className="t-small">Choose a vehicle, tell us where you are staying and for which dates. A planner confirms availability and the final price.</p>
          <form onSubmit={form.handleSubmit(p.onSubmit)} className="grid gap-5">
            {/* 1. VehiclePicker  2. HotelCombobox  3. DateRange  4. PickupTime  5. Notes  6. Summary */}
            <div className="flex gap-3">
              <button type="submit" className="btn-primary">{p.standalone ? "Send request" : "Add to my booking"}</button>
              <Dialog.Close className="btn-secondary" type="button">Cancel</Dialog.Close>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

Translate all strings with `next-intl` (do not leave English literals in the final component).

**API:** `POST /api/vehicle-request` validates with `vehicleAddOnSchema` (plus contact when standalone), writes `vehicle_requests`, emails the guest and planners. When attached to a booking, the add-on travels inside `BookingInput.vehicleAddOn` and is written to `vehicle_requests` with the `bookingId`.

### 13.5 Gallery links

- The Home gallery renders `galleryTile` documents. Each tile is a single `<a>` to the target's page (activity or stay); the caption names the target. The CMS requires a target (9.6).
- A Playwright test loads Home and fails if any gallery tile lacks an `href` or leads to a 404.

### 13.6 Today in Mauritius (weather and sea)

Use Open-Meteo (free, no key for non-commercial use; check the terms and plan for commercial use). Mauritius is at about latitude -20.35, longitude 57.55.

`src/lib/weather.ts`:

```ts
const LAT = -20.35, LON = 57.55, TZ = "Indian/Mauritius";

export async function getToday() {
  const forecast = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,wind_speed_10m,wind_direction_10m,weather_code&daily=sunrise,sunset&timezone=${encodeURIComponent(TZ)}&forecast_days=1`;
  const marine = `https://marine-api.open-meteo.com/v1/marine?latitude=${LAT}&longitude=${LON}&current=wave_height,wave_period&timezone=${encodeURIComponent(TZ)}`;
  const [f, m] = await Promise.all([fetch(forecast, { next: { revalidate: 900 } }), fetch(marine, { next: { revalidate: 900 } })]);
  if (!f.ok) throw new Error("forecast failed");
  const fj = await f.json();
  const mj = m.ok ? await m.json() : null;
  return {
    tempC: fj.current.temperature_2m as number,
    windKmh: fj.current.wind_speed_10m as number,
    windDir: fj.current.wind_direction_10m as number,
    sunrise: fj.daily.sunrise[0] as string,
    sunset: fj.daily.sunset[0] as string,
    waveM: (mj?.current?.wave_height ?? null) as number | null,
    wavePeriodS: (mj?.current?.wave_period ?? null) as number | null,
  };
}
```

Expose through `/api/weather` (cache 15 minutes). Verify the parameter names against the live Open-Meteo documentation when implementing. Sea-state words: wave height under 0.5 m "calm", 0.5 to 1.2 m "gentle", above 1.2 m "lively". The words are labels for guests, not safety advice; the planners decide on trips.

### 13.7 Find your day

Three questions, one per screen, large tiles: **Who is coming** (couple, family with children, friends, solo), **Mood** (Calm, Thrill, Romance, Celebrate, Family, Discover), **Which day** (date picker or "flexible"). Result: three experiences that animate into place as invitation cards, each with **Book now**.

Scoring (client-side, from CMS data): filter out experiences that do not suit the party (minimum age, group size, bookingMode vs date lead time); score = 3 × mood match (via `moments` and tags) + 2 × season (best month) + 1 × popularity; return the top three with diverse collections (at most two from the same collection). If fewer than three match, relax the mood.

### 13.8 Discovery features

| Feature | Behaviour |
|---|---|
| Island Atlas | Section 6.3. Hover or tap a dot: a side panel lists experiences there with small animated scenes. On phones the map sits above a bottom sheet |
| Season bar | A months strip: best (`reef` fill), good (`glass`), avoid (`rule`, striped). Site-wide **Best this month** on Home and collection pages |
| Compare | Heart-style "Compare" toggle on cards; a bottom drawer shows 2 or 3 experiences side by side (price, duration, intensity, included) |
| My Journey | Hearts save experiences; a board arranges them into days; notes; share link; send to planner. Local storage first, database when signed in |
| Search | Command-style search with suggestions across experiences, stays, guides, services (Postgres full text) |
| Currency | MUR base; display EUR, GBP, USD, ZAR using daily rates from `/api/fx` (cache 24 hours). Always show the MUR amount on the checkout |
| Language | `/en` and `/fr`, language switch keeps the page; `hreflang` set |

### 13.9 SEO and structured data

- Per-page title and description from the CMS `seo` fields (localised); fall back to name and tagline.
- JSON-LD: `TouristTrip` or `Product` plus `Offer` on activity pages; `LodgingBusiness` on stays; `Service` on service pages; `Product` on vehicle pages; `VideoObject` on a details page only when the owner has supplied the video's upload date; `AggregateRating` and `Review` only when real verified reviews exist; `Organization` and `WebSite` on Home.
- `sitemap.ts` lists every published route in both languages; `robots.ts` blocks `/studio`, `/trip`, `/checkout`, `/pay`, `/api`.
- Canonical URL and `hreflang` alternates on every page. Open Graph image from `opengraph-image.tsx`.
- Image `alt` text in the active language.

### 13.10 Guest account and communications

- Passwordless email sign-in (magic link). No passwords.
- **My Trip:** upcoming bookings, itinerary timeline, vouchers, invoices (PDF), planner contact, pre-arrival checklist, day-of status ("your host is on the way" set manually by planners).
- Emails (React Email, English and French): request received, booking confirmed, payment link, reminder 3 days before with the pack list, weather Plan B notice, thank-you with review request.
- WhatsApp: click-to-chat links with a prefilled message including the page and chosen options (for example: "Hello, I would like to book Private Catamaran Day on 14 Nov for 4 guests"). The Business Cloud API comes later.

### 13.11 Weather Plan B (operations)

Planners can mark a departure as **weather hold**. The guest then sees on My Trip and receives an email with the proposed alternative (another day, another coast, or a land experience of equal value, or a full refund). Accepting is one tap.

### 13.12 Languages

- All visible strings in `messages/en.json` and `messages/fr.json`; CMS fields are `{ en, fr }`.
- Date, number and currency formatting through `Intl` with the active locale.
- Never hard-code English in components. A test fails if a message key exists in one language and not the other.
- French copy is written by a French speaker, not machine-translated, before launch. Until then mark French fields as draft.

### 13.13 Watch section (YouTube video on every details page)

**Where:** activity pages (chapter 5), stay pages, vehicle pages and service pages. One video per page, supplied by the owner as a YouTube link in the CMS (`youtubeVideo`, 9.7). A French link (`urlFr`) is used on `/fr` when present.

**How it behaves:**

- The section shows a framed 16:9 **facade**: our poster image, a gold play ring, the video title, and the small line "Plays from YouTube". **No request goes to YouTube until the guest presses play.** This keeps the page fast and privacy-friendly.
- On press, the facade is replaced by an iframe on `youtube-nocookie.com` with autoplay (allowed because the press is a user action), captions language and interface language set from the site language, related videos limited to the same channel.
- If the CMS has no link, or `pending` is true, **the section is not rendered at all** (no empty box). The content check reports it (9.9).
- The facade is a real button with an accessible name; the iframe has a `title`. Reduced motion: no scale animation on the ring.
- Never auto-play on load, never loop, never overlay our own controls on the player.

`src/lib/youtube.ts`:

```ts
const ID = /^[A-Za-z0-9_-]{11}$/;

/** Returns the 11-character YouTube video id from any common link, or null. */
export function parseYouTubeId(input: string): string | null {
  try {
    const u = new URL(input.trim());
    const host = u.hostname.replace(/^(www|m)\./, "");
    let id: string | null = null;
    if (host === "youtu.be") {
      id = u.pathname.slice(1).split("/")[0] || null;
    } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else id = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/)?.[1] ?? null;
    }
    return id && ID.test(id) ? id : null;
  } catch {
    return null;
  }
}
```

`src/components/media/YouTubeEmbed.tsx`:

```tsx
"use client";
import { useState } from "react";
import Image from "next/image";

type Props = {
  videoId: string; title: string; locale: "en" | "fr";
  posterUrl?: string; startSeconds?: number; playLabel: string; noteLabel: string;
};

export function YouTubeEmbed({ videoId, title, locale, posterUrl, startSeconds, playLabel, noteLabel }: Props) {
  const [playing, setPlaying] = useState(false);
  const params = new URLSearchParams({
    autoplay: "1", rel: "0", modestbranding: "1", playsinline: "1", hl: locale, cc_lang_pref: locale,
  });
  if (startSeconds) params.set("start", String(Math.floor(startSeconds)));
  const src = `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;

  return (
    <div className="video-frame">
      {playing ? (
        <iframe
          src={src}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button type="button" className="video-facade" onClick={() => setPlaying(true)} aria-label={`${playLabel}: ${title}`}>
          {posterUrl ? <Image src={posterUrl} alt="" fill sizes="(min-width: 1100px) 1100px, 100vw" className="object-cover" /> : null}
          <span className="video-play" aria-hidden="true" />
          <span className="video-note">{noteLabel}</span>
        </button>
      )}
    </div>
  );
}
```

`src/components/media/WatchSection.tsx` (server component; used by every details page):

```tsx
import { parseYouTubeId } from "@/lib/youtube";
import { YouTubeEmbed } from "./YouTubeEmbed";
import { ScriptHeading } from "@/components/motion/ScriptHeading";
import { urlFor } from "@/lib/sanity/image";

type Video = { url?: string; urlFr?: string; title?: { en?: string; fr?: string }; summary?: { en?: string; fr?: string }; poster?: any; startSeconds?: number; pending?: boolean };

export function WatchSection({ video, locale, heading, playLabel, noteLabel }: {
  video?: Video; locale: "en" | "fr"; heading: string; playLabel: string; noteLabel: string;
}) {
  if (!video || video.pending) return null;
  const link = locale === "fr" && video.urlFr ? video.urlFr : video.url;
  const id = link ? parseYouTubeId(link) : null;
  if (!id) return null;
  const title = video.title?.[locale] ?? video.title?.en ?? heading;
  return (
    <section aria-labelledby="watch-h" className="on-navy bg-abyss text-cream">
      <div className="mx-auto max-w-[1200px] px-4 py-[clamp(56px,9vw,120px)]">
        <p className="t-kicker" style={{ color: "var(--gold)" }}>WATCH</p>
        <ScriptHeading as="h2" id="watch-h" tone="cream">{heading}</ScriptHeading>
        {video.summary?.[locale] ? <p className="mt-3 max-w-[65ch]">{video.summary[locale]}</p> : null}
        <div className="mt-8">
          <YouTubeEmbed
            videoId={id} title={title} locale={locale} startSeconds={video.startSeconds}
            posterUrl={video.poster ? urlFor(video.poster).width(1600).height(900).url() : undefined}
            playLabel={playLabel} noteLabel={noteLabel}
          />
        </div>
      </div>
    </section>
  );
}
```

Styles (tokens only; add to `globals.css`):

```css
.video-frame { position: relative; aspect-ratio: 16 / 9; background: var(--abyss); box-shadow: 0 0 0 6px var(--paper), 0 0 0 7px var(--gold); }
.video-facade { position: absolute; inset: 0; display: grid; place-items: center; cursor: pointer; background: transparent; border: 0; }
.video-play { position: relative; width: 76px; height: 76px; border: 1px solid var(--gold); border-radius: 50%; background: color-mix(in srgb, var(--abyss) 55%, transparent); transition: transform var(--dur-base) var(--ease-out), border-color var(--dur-base) var(--ease-out); }
.video-play::after { content: ""; position: absolute; left: 31px; top: 23px; border-left: 20px solid var(--cream); border-top: 14px solid transparent; border-bottom: 14px solid transparent; }
.video-facade:hover .video-play, .video-facade:focus-visible .video-play { transform: scale(1.06); border-color: var(--lagoon); }
.video-note { position: absolute; left: 16px; bottom: 12px; color: var(--cream); font-size: 1rem; }
@media (prefers-reduced-motion: reduce) { .video-play { transition: none; } .video-facade:hover .video-play { transform: none; } }
```

**Content rules for the owner (put in the Studio field help):** keep each film under about 2 minutes; set captions on YouTube; use a title that says what the film shows; supply a still frame as the poster; one video per page. Allow embedding in the video's YouTube settings or the player will refuse to play it.

**Video links still needed from the owner:** see section 18. Until a link is supplied the item uses `video.pending: true` and its Watch section stays hidden.

---

## 14. Component inventory

Build in this order of reuse. Props shown are the contract; add optional props only if needed.

| Component | Props (main) | Notes |
|---|---|---|
| `Button` | `variant: "primary" \| "secondary" \| "gold"`, `href?`, `onClick?`, `size` | Styles in 7.5. Renders `<a>` or `<button>` correctly |
| `ScriptHeading` | `as`, `children`, `tone: "reef" \| "cream"` | Write-on reveal (7.6) |
| `Kicker` | `children` | `.t-kicker` |
| `Reveal` | `children`, `delay?` | Fade up on enter (`useReveal`) |
| `Plate` | `children`, `framed?` | Paper card with gold inner frame |
| `Divider` | `kind: "sun" \| "rays" \| "waves"` | Plates in Appendix A |
| `ExperienceCard` | `experience`, `showBookNow = true` | Spec in 12.3. Two buttons: Discover and Book now |
| `StayCard` | `stay` | 12.5 |
| `VehicleCard` | `vehicle`, `onChoose` | 12.6. Buttons Details and Choose vehicle |
| `ServiceCard` | `service` | 12.7. Photo, category kicker, script name, tagline, "From Rs x", View service and Book / Request / Enquire |
| `WatchSection` | `video`, `locale`, `heading` | 13.13. Server component; renders nothing without a valid link. Used on activity, stay, vehicle and service pages |
| `YouTubeEmbed` | `videoId`, `title`, `posterUrl?`, `startSeconds?` | 13.13. Facade first; iframe on `youtube-nocookie.com` only after press |
| `GalleryGrid` | `tiles` | Each tile is one link (13.5) |
| `AtlasMap` | `hotspots`, `onSelect`, `interactive` | 6.3. Keyboard accessible dots (buttons) |
| `ActivityStamp` | `kind`, `size` | Emblems in Appendix A |
| `SkyStrip` | `stage` | Plate 6 |
| `SkyTimeline` | `steps` | Chapter 3 with `bindSkyStages` |
| `TierCompare` | `tiers`, `value`, `onChange` | Chapter 7 |
| `PackYourBag` | `items` | Chapter 8; send by email or WhatsApp |
| `WeatherPlanB` | `text`, `months`, `today` | Chapter 9 |
| `RouteMap` | `svgPath`, `pickupAreas` | Chapter 10; uses `.draw` |
| `AddOns` | `addOns`, `value`, `onChange`, `onVehicle` | Chapter 12 |
| `ReservePanel` | `experience`, `defaultOpen` | 13.1. Ends by sending the guest to the on-site checkout |
| `PaymentPanel` | `session`, `title`, `payLabel`, `onSettled` | 13.3. Embedded card form, or the Pay securely button in redirect mode |
| `CheckoutSummary` | `order` | 13.3. What is being paid for, amounts in MUR with converted display amount |
| `PaymentStatus` | `reference` | 13.3. Polls the status route; shows paid, confirming or failed with retry |
| `Calendar` | `days`, `value`, `onChange` | Open dates glow; keyboard grid navigation |
| `VehicleAddOnDialog` | see 13.4 | |
| `FindYourDay` | `experiences` | 13.7 |
| `SeasonBar` | `best`, `good`, `avoid` | 13.8 |
| `TodayStrip` | `data` | 12.1 section 5 |
| `CompareDrawer` | none (context) | 13.8 |
| `JourneyBoard` | none (context) | My Journey |
| `Header`, `Footer`, `MobileNav`, `FloatingContact` | | Section 11 |
| `LocaleSwitch`, `CurrencySwitch` | | |
| `TicketStub`, `PostcardStamp` | `booking` | Confirmation screen, voucher |
| `PauseAnimation` | `targetId` | Pause button for animated scenes |

---

## 15. Quality, accessibility and performance

### 15.1 Accessibility

- WCAG 2.2 AA. Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page.
- All interactive art (Atlas dots, gallery tiles, tier cards, calendar days) is reachable by keyboard with a visible focus ring and an accessible name.
- Decorative illustrations have `aria-hidden="true"`; meaningful ones have `role="img"` and an `aria-label` (see the board).
- Dialogs trap focus, close on `Esc`, restore focus. The vehicle pop-up is a dialog.
- Do not rely on colour alone (season bar uses fill plus label; calendar uses a ring plus text).
- Respect `prefers-reduced-motion` and provide **Pause animation** for any looping scene.
- Forms: visible labels, inline error messages, `autocomplete` attributes, no placeholder-only labels.
- Video: the facade is a real `<button>` with an accessible name that includes the video title; the iframe has a `title`; captions are set on the YouTube video. The payment panel is reachable by keyboard and announces status changes (`aria-live`).

### 15.2 Performance budget

- Largest Contentful Paint under 2.5 s on a mid-range phone on 4G; no layout shift from late images (always set width and height or aspect ratio); Interaction to Next Paint under 200 ms.
- Hero film: under 3 MB, muted, `preload="metadata"`, poster shown first, replaced by the poster on slow connections or reduced motion.
- Images through the CMS CDN with `next/image`, AVIF or WebP, responsive `sizes`.
- GSAP and Lenis load only on pages that use them; below-the-fold plates are lazy.
- A Lighthouse CI step fails the build if Performance drops below 90 on Home, a collection page, an activity page.

### 15.3 Tests

| Layer | Tool | Covers |
|---|---|---|
| Unit | Vitest | `money.ts` (conversion, rounding), vehicle schema, availability mapping, scoring in Find your day, `parseYouTubeId` (watch, youtu.be, shorts, embed, live, `m.` and `www.` hosts, bad hosts, wrong id length), webhook idempotency |
| Component | Vitest + Testing Library | `ExperienceCard`, `VehicleAddOnDialog` validation and focus, `Calendar` keyboard |
| End to end | Playwright | Home gallery tiles all link and resolve; card **Book now** opens the reserve panel; every item in the sitemap has a details page that loads; full booking flow with **on-site payment** using the mock provider in both `embedded` and `redirect` modes, including a failed payment and retry; a request-to-book payment link `/pay/[token]` works once and then expires; vehicle pop-up adds to booking; a service with `bookingMode: instant` reaches checkout; the Watch section shows the facade, makes **no request to YouTube before the press**, then loads an iframe whose host is `www.youtube-nocookie.com`; language switch; reduced-motion pages show finished state |
| Accessibility | axe in Playwright | Home, collection, activity, stays, stay details, transport, vehicle details, services, service details, checkout |
| Visual | Playwright screenshots at 390 and 1440 | Home, collection, activity |
| CMS | script (`check:content`, 9.9) | Fails if a published document has `placeholder: true`, a gallery tile has no target, a text field is missing French, or a video link is invalid or has no title. Warns (fails with `--strict` before launch) when a published activity, stay, vehicle or service has no video |

### 15.4 Security and privacy

- No card data stored. Webhooks verified and idempotent. Rate-limit form endpoints; honeypot field on public forms.
- Supplier cost (`supplierCostMur`) is never returned by public queries.
- Cookie consent before any analytics; analytics off by default in the EU.
- Privacy policy and terms pages exist before launch. Data export and deletion on request for signed-in guests.
- `/studio` and planner pages protected by role.
- Content-Security-Policy: `frame-src` allows `https://www.youtube-nocookie.com` and, once chosen, the payment vendor's domain; `script-src` allows the vendor's script domain only if the embedded mode needs one; `img-src` allows the CMS image CDN (video posters come from the CMS, so the YouTube thumbnail host is not needed).
- `/checkout` and `/pay` pages are `noindex`, never cached, and send `Referrer-Policy: no-referrer`. Payment-link tokens are random, single purpose, stored hashed and expire.

---

## 16. Build phases

Each phase ends with something that can be shown and tested. Check the boxes in the pull request description.

### Phase 0: Foundations

- [ ] Repository, Next.js App Router, TypeScript, ESLint, Prettier, Vitest, Playwright, Lighthouse CI, Vercel project.
- [ ] Tokens, fonts, type scale (sections 3 and 4) and a `/design` route (unlinked) showing colours, type, buttons and the illustration plates.
- [ ] `Logo`, `Seal`, favicon, OG image (section 5).
- [ ] Sanity Studio with all document types and the shared `youtubeVideo` object (section 9), the French/English helper, seed content (section 17), and `npm run check:content` (9.9).
- [ ] next-intl with `/en` and `/fr`, `messages/*.json`.
- [ ] `MotionProvider`, `useReveal`, reduced-motion handling.
- [ ] Database schema and migrations; mock payment provider; custom booking provider stub.

**Done when:** `/design` renders all tokens and plates correctly in both languages; CI is green; the Studio edits an experience that appears on a test route.

### Phase 1: Core site (browse and request)

- [ ] Header, footer, mobile nav, floating WhatsApp (section 11).
- [ ] Home with all 11 sections, including the gallery whose every tile links (12.1, 13.5).
- [ ] Three collection pages with `ExperienceCard` (**Book now** and **Discover**) and filters (12.3).
- [ ] Immersive activity page with all 14 chapters (including Watch) and the sticky reserve bar (12.4), sky stages (7.4).
- [ ] Stays listing and detail (12.5). Transport listing and **vehicle detail pages** (12.6).
- [ ] **Services index and service detail pages** (12.7) and the Home "Also from PrimaLuxGo" row.
- [ ] **`WatchSection` and `YouTubeEmbed`** (13.13) on every activity, stay, vehicle and service page.
- [ ] **On-site checkout** `/checkout/[reference]` with `PaymentPanel`, working end to end with the **mock provider** in embedded and redirect modes (13.3).
- [ ] `VehicleAddOnDialog` and `/api/vehicle-request` (13.4).
- [ ] Request-to-book flow end to end with the custom booking layer (13.1, 13.2) and emails.
- [ ] About, Contact, FAQ, legal pages, 404.
- [ ] SEO basics and structured data (13.9).

**Done when:** a guest on a phone can browse Home, open a collection, open an activity, play its video, add a vehicle, open a service page, pay through the on-site checkout (mock provider) or send a booking request, and receive a confirmation email in their language.

### Phase 2: Payments and confirmation

- [ ] Select the payment vendor (section 18), implement its adapter (embedded if the vendor allows it, otherwise redirect with automatic return), webhook and refunds.
- [ ] Deposit and balance rules, on-site payment links `/pay/[token]` for confirmed requests and balances, confirmation screen with `TicketStub`.
- [ ] Planner back office: departures calendar, confirm or decline requests and vehicle requests, mark weather hold.
- [ ] Invoices (PDF) and vouchers.

**Done when:** a guest can pay a deposit or the full amount **on our own checkout page** for an instant activity or service, and later through a payment link for a confirmed request; a refund works; planners manage everything without a developer.

### Phase 3: Discovery and account

- [ ] Island Atlas on `/experiences` and Home (6.3).
- [ ] Find your day, season bar, Today strip, Compare, search.
- [ ] My Journey (local, then database) and My Trip with passwordless sign-in.
- [ ] Reviews with verification, journal articles, tailor-made page and form.
- [ ] Wildlife scenes on About and 404 with the pause control.

**Done when:** browsing is the signature experience on a phone and on desktop, and signed-in guests see their trip.

### Phase 4: Growth

- [ ] Italian and German; gift vouchers; split payment links; advisor portal; VIP membership; ambient sound; 360 views; finished commissioned illustrations replacing sketches.

---

## 17. Seed content (placeholders)

Use this to build and test before real content exists. Every item carries `placeholder: true`. Prices are placeholders from the business plan, not offers. Do not publish them. No real YouTube links exist yet: every item in the seed has `"video": { "pending": true }` (the three samples below omit it to stay short; add it when seeding). Use any public test video only on a local build, never in the seed.

```json
{
  "experiences": [
    {
      "placeholder": true,
      "slug": "private-catamaran-ile-aux-cerfs",
      "collection": "ocean",
      "subCategory": "Cruises and Charters",
      "name": { "en": "Private Catamaran Day", "fr": "Journée privée en catamaran" },
      "tagline": { "en": "The lagoon, privately yours", "fr": "Le lagon, rien que pour vous" },
      "area": "east",
      "quickFacts": { "durationMinutes": 420, "maxGuests": 6, "pickupIncluded": true, "languages": ["en", "fr"], "bookingMode": "request", "confirmWithinHours": 4, "freeCancellationHours": 72 },
      "feeling": { "en": "You step aboard before the harbour wakes. The lagoon turns from slate to glass, and breakfast arrives on deck as the sun clears the hills.", "fr": "Vous montez à bord avant que le port ne s'éveille. Le lagon passe de l'ardoise au verre, et le petit déjeuner est servi sur le pont quand le soleil franchit les collines." },
      "timeline": [
        { "time": "08:30", "title": { "en": "Pickup from your hotel", "fr": "Prise en charge à votre hôtel" }, "skyMood": "dawn" },
        { "time": "09:30", "title": { "en": "Welcome drink and boarding", "fr": "Boisson de bienvenue et embarquement" }, "skyMood": "morning" },
        { "time": "10:15", "title": { "en": "The waterfall by boat", "fr": "La cascade en bateau" }, "skyMood": "morning" },
        { "time": "11:30", "title": { "en": "Snorkelling over the reef", "fr": "Snorkeling sur le récif" }, "skyMood": "midday" },
        { "time": "13:00", "title": { "en": "Lunch on board, anchored in the lagoon", "fr": "Déjeuner à bord, au mouillage dans le lagon" }, "skyMood": "midday" },
        { "time": "14:30", "title": { "en": "Free time on the island beach", "fr": "Temps libre sur la plage de l'île" }, "skyMood": "golden" },
        { "time": "16:00", "title": { "en": "Return and drive back to your hotel", "fr": "Retour et trajet vers votre hôtel" }, "skyMood": "golden" }
      ],
      "tiers": [
        { "name": "signature", "pricePerGroupMur": 62000 },
        { "name": "private", "pricePerGroupMur": 78000 },
        { "name": "prestige", "pricePerGroupMur": 98000 }
      ],
      "supportsVehicleAddOn": true,
      "status": "draft"
    },
    {
      "placeholder": true,
      "slug": "le-morne-sunrise-hike",
      "collection": "island",
      "subCategory": "Nature and Adventure",
      "name": { "en": "Le Morne Sunrise Hike", "fr": "Randonnée au lever du soleil au Morne" },
      "tagline": { "en": "Dawn from the summit", "fr": "L'aube depuis le sommet" },
      "area": "le-morne",
      "quickFacts": { "durationMinutes": 240, "maxGuests": 8, "pickupIncluded": true, "languages": ["en", "fr"], "bookingMode": "instant", "freeCancellationHours": 48 },
      "supportsVehicleAddOn": true,
      "status": "draft"
    },
    {
      "placeholder": true,
      "slug": "helicopter-scenic-flight",
      "collection": "sky",
      "subCategory": "Helicopter",
      "name": { "en": "Helicopter Scenic Flight", "fr": "Vol panoramique en hélicoptère" },
      "tagline": { "en": "The island from above", "fr": "L'île vue du ciel" },
      "area": "south-west",
      "quickFacts": { "durationMinutes": 45, "maxGuests": 3, "pickupIncluded": false, "languages": ["en", "fr"], "bookingMode": "request", "confirmWithinHours": 4, "freeCancellationHours": 72 },
      "supportsVehicleAddOn": true,
      "status": "draft"
    }
  ],
  "stays": [
    { "placeholder": true, "slug": "sample-resort-north", "type": "resort", "area": "north", "name": { "en": "Sample Resort North", "fr": "Sample Resort Nord" } },
    { "placeholder": true, "slug": "sample-villa-le-morne", "type": "villa", "area": "le-morne", "name": { "en": "Sample Villa Le Morne", "fr": "Sample Villa Le Morne" } }
  ],
  "vehicles": [
    { "placeholder": true, "slug": "sample-saloon", "class": "saloon", "seats": 3, "luggage": 3, "driver": "chauffeur", "priceFromMurPerTransfer": 3500, "name": { "en": "Chauffeur saloon", "fr": "Berline avec chauffeur" } },
    { "placeholder": true, "slug": "sample-suv", "class": "suv", "seats": 5, "luggage": 4, "driver": "chauffeur", "priceFromMurPerTransfer": 4800, "name": { "en": "Chauffeur SUV", "fr": "SUV avec chauffeur" } },
    { "placeholder": true, "slug": "sample-minivan", "class": "minivan", "seats": 7, "luggage": 6, "driver": "chauffeur", "priceFromMurPerTransfer": 6200, "name": { "en": "Chauffeur minivan", "fr": "Minivan avec chauffeur" } }
  ],
  "services": [
    { "placeholder": true, "slug": "private-guides", "category": "guides", "bookingMode": "request",
      "name": { "en": "Private Guides", "fr": "Guides privés" },
      "tagline": { "en": "Someone who knows the island, only for you", "fr": "Quelqu'un qui connaît l'île, rien que pour vous" },
      "video": { "pending": true }, "status": "draft" },
    { "placeholder": true, "slug": "concierge", "category": "concierge", "bookingMode": "enquiry",
      "name": { "en": "Concierge", "fr": "Conciergerie" },
      "tagline": { "en": "Tables, tickets and little surprises, arranged", "fr": "Tables, billets et petites surprises, organisés" },
      "video": { "pending": true }, "status": "draft" },
    { "placeholder": true, "slug": "chauffeur-transfers", "category": "chauffeur", "bookingMode": "instant", "priceFromMur": 3500,
      "name": { "en": "Chauffeur Transfers", "fr": "Transferts avec chauffeur" },
      "tagline": { "en": "Arrive and depart in comfort", "fr": "Arrivez et repartez en toute sérénité" },
      "video": { "pending": true }, "status": "draft" }
  ],
  "galleryTiles": [
    { "placeholder": true, "target": "private-catamaran-ile-aux-cerfs", "size": "wide", "caption": { "en": "Private Catamaran Day", "fr": "Journée privée en catamaran" } },
    { "placeholder": true, "target": "le-morne-sunrise-hike", "size": "tall", "caption": { "en": "Le Morne Sunrise Hike", "fr": "Randonnée au Morne" } },
    { "placeholder": true, "target": "helicopter-scenic-flight", "size": "small", "caption": { "en": "Helicopter Scenic Flight", "fr": "Vol en hélicoptère" } }
  ]
}
```

Prices above are placeholders (Signature tier price from the business plan sample). Use real supplier rates once signed.

### 17.1 Launch content target

Launch with **15 to 20 finished activity pages**, not 40 thin ones, **plus every service, stay and vehicle that is shown**, each with its own details page and Watch section (1.2). Full catalogue of experiences by collection (sub-categories and ideas) is below. Mark anything that needs a licensed partner as `coming-soon` until the partner is signed.

| Collection | Sub-category | Experiences |
|---|---|---|
| **Ocean** | Cruises and Charters | Private catamaran day (east coast island) · Private catamaran (north islets) · Private sunset cruise with champagne · Cataspeed or speedboat day · Private luxury yacht charter (half or full day) · Private islet picnic and beach lunch |
| | Thrills on the Water | Private parasailing · Tube riding · Jet ski tours · Water-ski and wakeboard · Kite surfing lessons (Le Morne, Anse La Raie) · Stand-up paddle and kayak lagoon tour · E-foil lesson |
| | Beneath the Surface | Private snorkelling (Blue Bay Marine Park) · Scuba diving (try-dive and certified) · Undersea walk · Submarine or semi-submarine trip · Glass-bottom boat |
| | Wildlife and Fishing | Ethical dolphin watching (compliant operators only) · Big-game deep-sea fishing charter · Sunrise fishing with a local fisherman |
| **Island** | Private Journeys | Chauffeur-guide day: south and south-west (Chamarel, Seven Coloured Earth, Grand Bassin) · North tour (Port Louis, Pamplemousses Garden, Cap Malheureux) · Tea and rum route · Bespoke day with your own guide |
| | Nature and Adventure | Le Morne sunrise hike · Black River Gorges hike · Pieter Both or Lion Mountain climb · Waterfall and canyoning trek · Quad or buggy off-road · Zip-line · Horse riding on the beach · Île aux Aigrettes nature reserve |
| | Taste of Mauritius | Private rum distillery tasting · Street-food tour in Port Louis · Cooking class with a local family · Private chef dinner at your villa · Fine-dining reservation and table service |
| | Wellness and Leisure | Couple's spa ritual · Sunrise yoga on the beach · Golf with transfers |
| | Culture and Heritage | Aapravasi Ghat and Le Morne heritage sites · Colonial house and sugar estate visit · Local artisans and market visit |
| **Sky** | Helicopter | Scenic flight 15 min · 30 to 45 min island tour · Private helicopter transfer airport to resort · Helicopter plus private picnic |
| | Adrenaline | Tandem skydive over the lagoon · Tandem paragliding (where partners exist) |
| | Also from the air | Parasailing (cross-listed from Ocean) · Seaplane flight (only if a licensed partner exists) |

Signature Moments (occasion pages that group experiences): **Romance, Family, Celebrations, Adventure.**

**Services at launch** (each has its own page at `/services/[service]`; confirm the list and the prices with the owner, section 18):

| Service | Category | Booking mode | Notes |
|---|---|---|---|
| Private Guides | guides | `request` | Chauffeur-guides and specialist guides for the Island day tours; also referenced by Island activities |
| Concierge | concierge | `enquiry` | Restaurant tables, tickets, celebrations, special requests |
| Chauffeur Transfers | chauffeur | `instant` (fixed airport and hotel prices) | Links to the vehicles at `/transport` |
| Photographer and film (optional) | photography | `request` | Also sold as an add-on inside activities. Include only if the owner offers it as a stand-alone service |
| Trip planning (optional) | planning | `enquiry` | The Tailor-made form can feed this page. Include only if the owner offers paid planning |

**Stays** and **vehicles** are listed with their own pages too: use the real partner hotels and the real fleet once the owner supplies them (placeholders until then).

---

## 18. Open decisions and defaults

Do not block on these. Use the default, log it in `docs/decisions.md`, and flag it in the pull request.

| Decision | Owner action | Default until answered |
|---|---|---|
| Payment vendor: **MIPS** or **MobiPaid** (fees and API to confirm; MIPS shows monthly plans from Rs 730; MobiPaid's readable pricing page was the Zimbabwe version) | Ask both for a Mauritius quote and a test account, and ask the questions at the end of 13.3 | `PAYMENT_PROVIDER=mock`; adapters are stubs |
| Gateway inside the site: **embedded** card form or **redirect** with automatic return | Ask each vendor whether it offers an embedded or hosted-fields checkout. The owner wants payment inside the website, so embedded wins when available | `PAYMENT_MODE=embedded` on the mock; real vendor falls back to `redirect` if it cannot embed, logged in `docs/decisions.md` |
| Booking engine (hosted tour-booking service) vs the custom request layer | Score candidates on API, deposits, request-to-book, supplier availability, French, payment gateway fit | Custom request layer (13.2) |
| Developer or agency | Choose, or ask for a brief | This document is the brief |
| Web budget for the first version | State a range so Phases 1 and 2 can be sized | None |
| Which 15 to 20 experiences launch first | Pick from 17.1 | The three seed experiences |
| **YouTube link for every details page** (each activity, stay, vehicle and service) | Upload the films to the PrimaLuxGo YouTube channel, allow embedding, add captions, send one link per item | Watch section hidden (`video.pending`) until a link exists; embeds use the privacy domain and load only after play |
| Which services PrimaLuxGo sells, with prices and booking mode | Confirm the list in 17.1 (guides, concierge, chauffeur transfers, and whether photographer and trip planning are stand-alone) | The three services in the seed |
| Which things can be paid online | Confirm 13.3: activities and fixed-price services pay on the site; vehicles and other services pay by on-site link after a planner confirms | As written in 13.3; stays are enquiry only |
| Deposit rule | Confirm 30 percent at booking and the balance 7 days before | 30 percent and 7 days, per-experience override |
| Stays: own detail page per stay | Confirm | Yes, each stay gets a detail page |
| Vehicle prices: shown as "from", planner confirms every request | Confirm | Yes |
| Book now on a card opens the activity page with the reserve panel open | Confirm | Yes |
| Real WhatsApp number and planner names | Provide | Placeholder from env var |
| Domain name and email sender | Provide | Vercel preview URL |
| Licence number, insurance details, terms and cancellation policy | Provide (legal review) | Placeholder text, flagged |
| Seaplane and paragliding | Need licensed partners | `coming-soon` or hidden |
| Island Atlas at launch or later | Decide | Phase 3 |

---

## 19. Kick-off prompt for Claude Code

Paste this to start the build:

> Read `docs/BUILD_PLAN.md` completely. Then start **Phase 0**. Create the repository structure from section 8.2, add the tokens, fonts and type scale from sections 3 and 4, build `Logo` and `Seal` from section 5, a `/design` route that shows every token and the illustration plates, the Sanity schemas from section 9 with the seed content from section 17, next-intl for English and French, and the `MotionProvider`. Keep a running `docs/decisions.md`. Open one pull request per feature, run lint, typecheck, tests and Lighthouse before each. Do not invent business facts; mark placeholders. When Phase 0 is done, stop and summarise what exists and what you need from me.

---

## Appendix A: Illustration board (complete source)

This is the complete, working HTML of the illustration board. Save it as `reference/illustration-board.html` and open it in a browser. It is the exact source for every plate in section 6: SVG, CSS animation classes (`.wing`, `.step`, `.reach`, `.peck`, `.draw` and others) and the page that shows them. Port each plate into the matching component under `components/art/`, replacing hard-coded colours with the tokens from section 3 and keeping geometry and class names.

Notes for porting:
- The `gold-ink` colour in the board is `#8A6A2A`; the build uses `#7A5C22` (section 3) for better contrast. Use the build value.
- The board loads fonts from Google Fonts; the site uses `next/font` (section 4).
- Shared parts live in the hidden `<svg>` at the top (`#isle`, `#ship`, `#rav`, `#hib`, `#cane`, `#wv`, `#wvA`, `#sceneclip`, `#ringpath`). Make them React components or a shared `<ArtDefs />` rendered once in the layout.
- IDs inside inline SVGs must be unique per page. When a plate appears twice, generate ids with `useId()`.

```html
<title>PrimaLuxGo Illustration Board</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Cormorant+SC:wght@500;600&family=Pinyon+Script&display=swap">
<style>
/* Layout: one centred column of plates. Each plate is a framed engraving with a caption saying where it is used on the site. */
:root {
  --paper: #F7F1E6;
  --surface: #FFFDF8;
  --ink: #0A1F2B;
  --reef: #0E5A6E;
  --aqua: #5CC3C0;
  --glass: #CDE8E4;
  --sand: #EFE6D6;
  --gold: #C8A25B;
  --gold-ink: #8A6A2A;
  --rule: #D9CDB5;
  --muted: #3E5A66;
  --script: 'Pinyon Script', 'Snell Roundhand', cursive;
  --caps: 'Cormorant SC', 'Cormorant Garamond', Georgia, serif;
  --serif: 'Cormorant Garamond', Georgia, 'Times New Roman', serif;
  color-scheme: light;
}
* { box-sizing: border-box; }
body { background: var(--paper); color: var(--ink); font-family: var(--serif); font-size: 1.12rem; line-height: 1.5; padding-inline: 16px; padding-block: 0 64px; }
.wrap { max-width: 1040px; margin-inline: auto; display: grid; gap: 56px; }

.top { text-align: center; padding: 52px 16px 40px; margin-inline: -16px; border-bottom: 3px double var(--gold); }
.top .t1 { font-family: var(--script); font-size: clamp(2.8rem, 9vw, 4.6rem); line-height: 1.1; color: var(--reef); margin: 0; }
.top .t2 { font-family: var(--caps); font-weight: 600; letter-spacing: .32em; font-size: .9rem; color: var(--gold-ink); margin: 6px 0 0; padding-left: .32em; }
.top p.lead { max-width: 60ch; margin: 22px auto 0; color: var(--muted); }

.sec { display: grid; gap: 18px; min-width: 0; }
.sec h2 { margin: 0; font-family: var(--caps); font-weight: 600; letter-spacing: .2em; font-size: 1rem; color: var(--ink); text-transform: uppercase; }
.sec .use { margin: 0; color: var(--muted); max-width: 70ch; }
.plate { background: var(--surface); border: 1px solid var(--rule); outline: 1px solid var(--gold); outline-offset: -7px; padding: clamp(16px, 3vw, 28px); min-width: 0; }
.plate svg { display: block; width: 100%; height: auto; max-width: 100%; }
.grid { display: grid; gap: 18px; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); }
.grid .plate { display: grid; gap: 10px; justify-items: center; align-content: start; }
.grid .plate svg { max-width: 220px; }
.cap { font-family: var(--caps); font-weight: 600; letter-spacing: .22em; font-size: .78rem; text-transform: uppercase; text-align: center; margin: 0; padding-left: .22em; }
.cap small { display: block; font-family: var(--serif); font-weight: 400; letter-spacing: 0; text-transform: none; font-size: 1rem; color: var(--muted); margin-top: 2px; }

/* drawing vocabulary: navy line, gold accent, paper fills */
.l { fill: none; stroke: var(--ink); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.t { fill: none; stroke: var(--ink); stroke-width: .8; stroke-linecap: round; stroke-linejoin: round; }
.g { fill: none; stroke: var(--gold); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.r { fill: none; stroke: var(--reef); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.fi { fill: var(--ink); stroke: var(--ink); stroke-width: 1; stroke-linejoin: round; }
.fg { fill: var(--gold); stroke: var(--gold-ink); stroke-width: 1; stroke-linejoin: round; }
.fp { fill: var(--surface); stroke: var(--ink); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.fs { fill: var(--glass); stroke: var(--ink); stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.dash { stroke-dasharray: 2 6; }
.dash2 { stroke-dasharray: 7 5; }
.lab { font-family: var(--caps); font-weight: 600; font-size: 11px; letter-spacing: .16em; fill: var(--ink); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; stroke-linejoin: round; }
.scr { font-family: var(--script); fill: var(--reef); }
.sc { font-family: var(--caps); font-weight: 600; letter-spacing: .2em; fill: var(--ink); }

/* line drawing animation (plate 9) */
.draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 2.8s ease-out forwards; }
.draw.d2 { animation-delay: .5s; }
.draw.d3 { animation-delay: 1.1s; }
@keyframes draw { to { stroke-dashoffset: 0; } }
.replay { font-family: var(--caps); font-weight: 600; letter-spacing: .22em; font-size: .8rem; text-transform: uppercase; background: var(--reef); color: var(--paper); border: 1px solid var(--reef); padding: 10px 22px; cursor: pointer; justify-self: center; margin-top: 8px; }
.replay:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { .draw { animation: none; stroke-dashoffset: 0; } }
.two { display: grid; gap: 18px; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
.two .plate svg { max-width: 460px; margin-inline: auto; }
.foot { text-align: center; color: var(--muted); font-size: 1rem; margin: 0; }

/* wildlife animation */
.grid.anim { grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
.grid.anim .plate svg { max-width: 100%; }
.leg-note { display: none; }
.legp { fill: none; stroke: var(--gold-ink); stroke-width: 4.5; stroke-linecap: round; }
.toe { fill: none; stroke: var(--gold-ink); stroke-width: 2.6; stroke-linecap: round; }
.wing { animation: wing .85s ease-in-out infinite alternate; }
.wing.far { animation-delay: -.08s; }
@keyframes wing { from { transform: rotate(8deg); } to { transform: rotate(-92deg); } }
.bob { animation: bob .85s ease-in-out infinite alternate; }
@keyframes bob { from { transform: translateY(4px); } to { transform: translateY(-6px); } }
.tailsw { animation: tailsw 1.7s ease-in-out infinite alternate; }
@keyframes tailsw { from { transform: rotate(-3deg); } to { transform: rotate(4deg); } }
.cloud { animation: cloud 11s ease-in-out infinite alternate; }
.cloud.slow { animation-duration: 17s; }
@keyframes cloud { from { transform: translateX(0); } to { transform: translateX(-26px); } }
.waves { animation: waves 2.6s linear infinite; }
@keyframes waves { from { transform: translateX(0); } to { transform: translateX(-40px); } }
.ground { animation: ground 1.8s linear infinite; }
@keyframes ground { from { transform: translateX(0); } to { transform: translateX(-60px); } }
.step.a { animation: step .9s ease-in-out infinite alternate; }
.step.b { animation: step .9s ease-in-out infinite alternate-reverse; }
@keyframes step { from { transform: rotate(-22deg); } to { transform: rotate(22deg); } }
.dbob { animation: dbob .9s ease-in-out infinite alternate; }
@keyframes dbob { from { transform: translateY(0); } to { transform: translateY(-4px); } }
.dhead { animation: dhead 1.8s ease-in-out infinite; }
@keyframes dhead { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(7px); } }
.tleg.f { animation: tstep 4s ease-in-out infinite alternate; }
.tleg.b { animation: tstep 4s ease-in-out infinite alternate-reverse; }
@keyframes tstep { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }
.reach { animation: reach 5s ease-in-out infinite; }
@keyframes reach { 0%, 100% { transform: translate(0, 0); } 35%, 70% { transform: translate(12px, 12px); } }
.jaw { animation: chew .45s ease-in-out infinite alternate; }
@keyframes chew { from { transform: rotate(0); } to { transform: rotate(14deg); } }
.peck { animation: peck 2.6s ease-in-out infinite; }
@keyframes peck { 0%, 50%, 100% { transform: translate(0, 0) rotate(0); } 60%, 66% { transform: translate(10px, 10px) rotate(70deg); } 72% { transform: translate(0, 0) rotate(0); } 80% { transform: translate(10px, 10px) rotate(70deg); } 86% { transform: translate(0, 0) rotate(0); } }
#wildlife.paused * { animation-play-state: paused !important; }
@media (prefers-reduced-motion: reduce) { .wing, .bob, .tailsw, .cloud, .waves, .ground, .step, .dbob, .dhead, .tleg, .reach, .jaw, .peck { animation: none; } }
</style>

<!-- shared drawing parts -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <path id="isle" d="M403.3 81.2 L399.1 79.5 L394.1 79.1 L390.7 75.8 L387.3 77.0 L382.7 77.0 L377.7 72.4 L377.2 69.5 L376.0 68.2 L365.1 64.0 L360.9 66.1 L353.7 67.4 L347.4 72.8 L344.9 78.3 L341.1 78.3 L333.1 74.9 L330.2 76.2 L331.5 85.8 L325.2 97.6 L323.1 99.7 L315.9 102.6 L314.2 104.3 L310.1 115.7 L310.1 124.9 L306.3 127.8 L305.4 129.9 L306.3 132.5 L310.5 137.5 L310.5 140.9 L302.5 143.8 L297.0 150.9 L297.0 155.1 L299.1 158.9 L302.5 161.9 L302.9 166.1 L299.1 166.5 L294.5 164.8 L287.8 171.5 L286.5 174.9 L282.8 174.9 L278.6 173.2 L258.0 180.8 L242.4 194.2 L241.2 203.9 L236.1 205.5 L232.4 208.9 L226.5 222.8 L226.5 230.3 L218.5 243.3 L216.0 249.6 L217.2 263.5 L223.9 270.2 L223.9 273.6 L219.8 275.7 L216.8 278.6 L214.3 288.7 L214.7 291.2 L217.7 295.4 L217.7 299.6 L214.7 306.3 L219.3 315.6 L219.3 319.4 L216.8 322.3 L213.0 333.6 L205.1 342.9 L197.1 342.5 L193.7 338.7 L191.6 339.5 L182.8 359.3 L184.9 361.8 L187.8 361.8 L191.6 357.6 L199.6 358.0 L201.7 359.7 L209.2 372.7 L212.2 374.0 L218.9 374.4 L220.2 376.1 L231.9 381.5 L242.4 388.2 L250.4 390.3 L255.4 390.3 L258.4 389.1 L262.2 385.3 L265.5 385.3 L279.4 394.1 L282.3 395.0 L292.0 394.1 L296.6 396.6 L302.5 396.6 L308.4 400.0 L319.3 396.6 L325.2 393.3 L339.0 392.9 L347.4 386.1 L353.7 384.9 L361.7 380.7 L375.1 378.2 L390.3 371.0 L398.2 364.7 L399.5 360.9 L407.9 355.5 L410.0 349.2 L414.6 349.6 L416.7 348.3 L420.1 348.3 L423.0 345.8 L424.3 342.5 L423.9 337.0 L421.4 334.1 L416.7 331.5 L415.1 324.4 L409.2 320.6 L409.2 316.8 L412.1 311.8 L412.1 303.0 L412.9 302.1 L416.7 302.1 L418.4 306.3 L420.9 308.0 L429.3 305.5 L432.3 303.0 L438.6 294.2 L448.2 292.1 L449.9 290.0 L450.3 285.8 L454.1 285.8 L457.5 283.2 L453.3 280.3 L453.3 274.8 L458.3 271.1 L459.6 268.1 L459.6 265.6 L457.5 261.8 L457.5 258.5 L463.8 258.5 L466.7 256.4 L466.7 250.5 L470.9 247.1 L470.1 241.7 L472.2 239.1 L471.8 237.0 L467.5 233.7 L467.1 228.2 L471.8 227.0 L475.5 223.6 L477.2 223.6 L477.2 220.2 L475.1 219.8 L465.4 204.7 L459.6 198.4 L457.5 185.0 L453.3 182.9 L452.4 179.5 L449.1 177.8 L446.6 179.9 L443.2 179.9 L439.0 177.4 L439.8 172.8 L438.1 171.1 L438.1 167.7 L443.6 166.5 L445.3 164.8 L446.6 159.3 L448.2 156.8 L444.9 149.3 L441.5 145.5 L435.6 143.0 L428.1 142.1 L426.4 140.0 L420.9 138.3 L420.9 132.0 L415.1 127.4 L415.1 124.1 L407.1 115.2 L405.4 110.2 L406.6 101.8 L404.1 93.0 L404.1 87.5 L405.4 83.7 Z"/>
    <g id="ship">
      <path class="fp" d="M-14 0 H14 L10 7 H-10 Z"/>
      <path class="l" d="M0 0 V-27"/>
      <path class="fp" d="M-1 -25 L-1 -3 L-13 -3 Z"/>
      <path class="fp" d="M2 -21 L2 -3 L13 -3 Z"/>
      <path class="l" d="M0 -27 L6 -25"/>
    </g>
    <g id="rav">
      <path class="l" d="M0 0 V70"/>
      <path class="l" d="M0 70 C-6 72 -12 74 -18 80 M0 70 C6 72 12 74 18 80"/>
      <g class="leafset">
        <g transform="rotate(-84)"><path class="fs" d="M0 0 C-7 -20 -7 -52 0 -80 C7 -52 7 -20 0 0Z"/><path class="t" d="M0 -4 V-74"/></g>
        <g transform="rotate(-63)"><path class="fs" d="M0 0 C-7 -20 -7 -52 0 -84 C7 -52 7 -20 0 0Z"/><path class="t" d="M0 -4 V-78"/></g>
        <g transform="rotate(-42)"><path class="fs" d="M0 0 C-7 -20 -7 -54 0 -88 C7 -54 7 -20 0 0Z"/><path class="t" d="M0 -4 V-82"/></g>
        <g transform="rotate(-21)"><path class="fs" d="M0 0 C-7 -20 -7 -56 0 -90 C7 -56 7 -20 0 0Z"/><path class="t" d="M0 -4 V-84"/></g>
        <g transform="rotate(0)"><path class="fs" d="M0 0 C-7 -22 -7 -58 0 -94 C7 -58 7 -22 0 0Z"/><path class="t" d="M0 -4 V-88"/></g>
        <g transform="rotate(21)"><path class="fs" d="M0 0 C-7 -20 -7 -56 0 -90 C7 -56 7 -20 0 0Z"/><path class="t" d="M0 -4 V-84"/></g>
        <g transform="rotate(42)"><path class="fs" d="M0 0 C-7 -20 -7 -54 0 -88 C7 -54 7 -20 0 0Z"/><path class="t" d="M0 -4 V-82"/></g>
        <g transform="rotate(63)"><path class="fs" d="M0 0 C-7 -20 -7 -52 0 -84 C7 -52 7 -20 0 0Z"/><path class="t" d="M0 -4 V-78"/></g>
        <g transform="rotate(84)"><path class="fs" d="M0 0 C-7 -20 -7 -52 0 -80 C7 -52 7 -20 0 0Z"/><path class="t" d="M0 -4 V-74"/></g>
      </g>
    </g>
    <g id="hib">
      <g transform="rotate(0)"><path class="fp" d="M0 0 C-16 -10 -20 -34 0 -42 C20 -34 16 -10 0 0Z"/><path class="t" d="M0 -6 V-34"/></g>
      <g transform="rotate(72)"><path class="fp" d="M0 0 C-16 -10 -20 -34 0 -42 C20 -34 16 -10 0 0Z"/><path class="t" d="M0 -6 V-34"/></g>
      <g transform="rotate(144)"><path class="fp" d="M0 0 C-16 -10 -20 -34 0 -42 C20 -34 16 -10 0 0Z"/><path class="t" d="M0 -6 V-34"/></g>
      <g transform="rotate(216)"><path class="fp" d="M0 0 C-16 -10 -20 -34 0 -42 C20 -34 16 -10 0 0Z"/><path class="t" d="M0 -6 V-34"/></g>
      <g transform="rotate(288)"><path class="fp" d="M0 0 C-16 -10 -20 -34 0 -42 C20 -34 16 -10 0 0Z"/><path class="t" d="M0 -6 V-34"/></g>
      <circle r="5" class="fg"/>
      <path class="g" d="M0 0 C4 -14 12 -22 22 -26"/>
      <circle cx="22" cy="-26" r="2.6" class="fg"/><circle cx="17" cy="-22" r="2" class="fg"/><circle cx="12" cy="-17" r="2" class="fg"/>
    </g>
    <g id="cane">
      <path class="l" d="M-14 0 C-14 -40 -16 -80 -18 -118"/>
      <path class="l" d="M0 0 C0 -40 0 -86 0 -126"/>
      <path class="l" d="M14 0 C14 -40 16 -80 18 -118"/>
      <path class="t" d="M-17 -30 h6 M-17 -60 h6 M-18 -90 h6 M-3 -26 h6 M-3 -58 h6 M-3 -92 h6 M11 -30 h6 M12 -60 h6 M13 -90 h6"/>
      <path class="fs" d="M-18 -118 C-40 -126 -56 -118 -70 -98 C-50 -106 -34 -108 -18 -104Z"/>
      <path class="fs" d="M0 -126 C-16 -150 -34 -156 -50 -152 C-34 -146 -18 -138 0 -112Z"/>
      <path class="fs" d="M0 -126 C16 -150 34 -156 50 -152 C34 -146 18 -138 0 -112Z"/>
      <path class="fs" d="M18 -118 C40 -126 56 -118 70 -98 C50 -106 34 -108 18 -104Z"/>
    </g>
    <pattern id="wv" width="30" height="14" patternUnits="userSpaceOnUse">
      <path d="M0 7 q7.5 -9 15 0 t15 0" fill="none" stroke="#C8A25B" stroke-width="1.2" stroke-linecap="round"/>
    </pattern>
    <clipPath id="sceneclip"><rect x="14" y="14" width="272" height="192" rx="6"/></clipPath>
    <pattern id="wvA" width="40" height="12" patternUnits="userSpaceOnUse"><path d="M0 6 q10 -8 20 0 t20 0" fill="none" stroke="#0A1F2B" stroke-width=".9" stroke-linecap="round" opacity=".7"/></pattern>
    <path id="ringpath" d="M70 70 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0"/>
  </defs>
</svg>

<main>
  <header class="top">
    <p class="t1">The Illustration Board</p>
    <p class="t2">PRIVATE MAURITIUS</p>
    <p class="lead">Nine ideas for hand-drawn art on the PrimaLuxGo website, shown as rough sketches in our colours: navy ink, small touches of gold, on cream. On the live site one illustrator redraws all of it in a single engraved style.</p>
  </header>

  <div class="wrap">

    <!-- 1 ATLAS -->
    <section class="sec">
      <h2>1 · Island Atlas map</h2>
      <p class="use">Used on the Experiences page and a teaser on Home. Each place on the chart opens the activities for that area.</p>
      <div class="plate">
        <svg viewBox="0 0 640 440" role="img" aria-label="Engraved chart of Mauritius with ripples, a reef line, a compass rose, ships and place names">
          <rect x="5" y="5" width="630" height="430" class="g"/>
          <rect x="13" y="13" width="614" height="414" class="t"/>
          <g transform="translate(330 232) scale(1.14) translate(-330 -232)"><use href="#isle" class="t" style="opacity:.22"/></g>
          <g transform="translate(330 232) scale(1.1) translate(-330 -232)"><use href="#isle" class="g dash2"/></g>
          <g transform="translate(330 232) scale(1.07) translate(-330 -232)"><use href="#isle" class="t" style="opacity:.4"/></g>
          <g transform="translate(330 232) scale(1.035) translate(-330 -232)"><use href="#isle" class="t" style="opacity:.65"/></g>
          <use href="#isle" class="fs" style="stroke-width:1.8"/>
          <g class="l" style="stroke-width:1.1"><path d="M288.4 224.8 l7 -11 l7 11 M315.6 203.8 l7 -11 l7 11 M340.8 245.8 l7 -11 l7 11 M303.0 277.3 l7 -11 l7 11 M353.4 300.4 l7 -11 l7 11 M275.8 187.0 l7 -11 l7 11"/></g>
          <g class="t" style="opacity:.8">
            <path d="M96 196 q4 -5 8 0 t8 0 M70 262 q4 -5 8 0 t8 0 M540 190 q4 -5 8 0 t8 0 M572 246 q4 -5 8 0 t8 0 M120 392 q4 -5 8 0 t8 0 M500 404 q4 -5 8 0 t8 0 M96 330 q4 -5 8 0 t8 0 M520 300 q4 -5 8 0 t8 0"/>
          </g>
          <circle cx="253.4" cy="312.2" r="3.5" class="fg"/><text x="263.4" y="316.2" class="lab">CHAMAREL</text>
          <circle cx="190.4" cy="352.1" r="3.5" class="fg"/><text x="180.4" y="356.1" class="lab" text-anchor="end">LE MORNE</text>
          <circle cx="298.7" cy="153.5" r="3.5" class="fg"/><text x="288.7" y="157.5" class="lab" text-anchor="end">PORT LOUIS</text>
          <circle cx="357.5" cy="76.2" r="3.5" class="fg"/><text x="367.5" y="80.2" class="lab">GRAND BAIE</text>
          <circle cx="415.0" cy="337.4" r="3.5" class="fg"/><text x="425.0" y="353.4" class="lab">BLUE BAY</text>
          <circle cx="224.0" cy="240.8" r="3.5" class="fg"/><text x="214.0" y="244.8" class="lab" text-anchor="end">FLIC EN FLAC</text>
          <use href="#ship" transform="translate(96 150)"/>
          <use href="#ship" transform="translate(556 340) scale(.9)"/>
          <use href="#ship" transform="translate(104 392) scale(.75)"/>
          <g transform="translate(556 100)">
            <circle r="36" class="t"/>
            <circle r="30" class="g" style="stroke-width:.8"/>
            <path class="fp" d="M0 -46 L7 -7 L46 0 L7 7 L0 46 L-7 7 L-46 0 L-7 -7Z"/>
            <path class="fg" d="M0 -46 L7 -7 L-7 -7Z"/>
            <path class="t" d="M0 0 L26 -26 M0 0 L26 26 M0 0 L-26 26 M0 0 L-26 -26"/>
            <text y="-54" text-anchor="middle" class="sc" style="font-size:12px">N</text>
          </g>
          <g>
            <rect x="30" y="30" width="170" height="64" class="fp"/>
            <rect x="35" y="35" width="160" height="54" class="g" style="stroke-width:.8"/>
            <text x="115" y="64" text-anchor="middle" class="scr" style="font-size:28px">Île Maurice</text>
            <text x="115" y="81" text-anchor="middle" class="sc" style="font-size:8px">A CHART OF THE ISLAND</text>
          </g>
        </svg>
      </div>
    </section>

    <!-- 2 WILDLIFE -->
    <section class="sec" id="wildlife">
      <h2>2 · Wildlife vignettes, animated</h2>
      <p class="use">Small living scenes for the About page, the Journal and loading screens. Each animal does one thing: the tropicbird flies, the dodo walks, the giant tortoise eats and the pink pigeon pecks for seeds.</p>
      <div><button class="replay" type="button" id="pauseAnim" aria-pressed="false">Pause animation</button></div>
      <div class="grid anim">

        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 300 220" role="img" aria-label="Animated red-tailed tropicbird flapping its wings over the sea in front of a flat-topped mountain">
            <rect x="6" y="6" width="288" height="208" class="g"/><rect x="12" y="12" width="276" height="196" class="t"/>
            <g clip-path="url(#sceneclip)">
              <rect x="14" y="14" width="272" height="192" fill="#CDE8E4"/>
              <circle cx="236" cy="50" r="15" class="fg"/>
              <path class="g" style="stroke-width:1" d="M236 28 V20 M216 36 L210 30 M256 36 L262 30 M208 50 H198 M264 50 H274"/>
              <g class="cloud"><path class="fp" d="M40 64 q4 -12 18 -9 q6 -10 18 -3 q12 -2 14 10 H40Z"/></g>
              <g class="cloud slow"><path class="fp" d="M170 92 q4 -10 16 -7 q6 -9 16 -2 q10 -2 12 9 H170Z"/></g>
              <path class="fs" d="M14 168 L44 150 L60 118 L64 104 L106 104 L112 118 L132 150 L164 168Z" style="fill:#EFE6D6"/>
              <path class="t" d="M70 110 V150 M80 110 V158 M90 110 V160 M100 112 V150 M60 128 V150 M110 128 V148"/>
              <rect x="14" y="160" width="272" height="46" fill="#FFFDF8"/>
              <path class="r" d="M14 160 H286"/>
              <g class="waves"><rect x="-40" y="166" width="400" height="40" fill="url(#wvA)"/></g>
              <g transform="translate(26 6)">
                <g class="bob">
                  <g transform="translate(150 94)"><g class="wing far"><path class="fs" style="fill:#EFE6D6" d="M0 0 C-7 -22 -20 -42 -44 -60 C-26 -58 -8 -48 8 -30 C14 -20 18 -10 18 0Z"/><path class="t" d="M-44 -60 L10 -8 M-32 -56 L12 -12 M-20 -48 L14 -14"/></g></g>
                  <g transform="translate(94 114)"><g class="tailsw"><path class="r" style="stroke:#B4503F; stroke-width:2.2" d="M0 0 C-30 8 -60 16 -88 24"/><path class="r" style="stroke:#B4503F; stroke-width:1.6" d="M2 2 C-26 14 -54 26 -80 38"/></g></g>
                  <path class="fp" d="M92 114 C110 96 138 88 166 90 C182 90 196 94 200 100 C198 108 186 114 168 116 C140 120 108 120 92 114Z"/>
                  <path class="t" d="M110 108 q12 -6 26 -4 M120 114 q18 -4 36 0 M150 108 q10 -2 18 2"/>
                  <path class="fi" d="M184 94 Q192 90 200 95 Q192 100 184 97Z"/>
                  <path class="fp" style="fill:#B4503F" d="M200 97 L224 104 L200 105Z"/>
                  <circle cx="193" cy="95" r="1.2" style="fill:#FFFDF8"/>
                  <path class="l" d="M122 118 l-8 5 M126 118 l-6 6"/>
                  <g transform="translate(142 96)"><g class="wing"><path class="fp" d="M0 0 C-8 -26 -24 -50 -52 -70 C-30 -68 -8 -56 10 -34 C18 -22 22 -10 22 0Z"/><path class="t" d="M-52 -70 L4 -6 M-38 -64 L10 -10 M-26 -56 L14 -12 M-14 -46 L16 -14"/><path class="fi" d="M-52 -70 C-46 -66 -40 -62 -34 -56 L-40 -62Z"/></g></g>
                </g>
              </g>
            </g>
          </svg>
          <figcaption class="cap">Red-tailed tropicbird<small>Flying: wings beat, long red tail streams behind</small></figcaption>
        </figure>

        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 300 220" role="img" aria-label="Animated dodo walking along a path with hills behind it">
            <rect x="6" y="6" width="288" height="208" class="g"/><rect x="12" y="12" width="276" height="196" class="t"/>
            <g clip-path="url(#sceneclip)">
              <rect x="14" y="14" width="272" height="192" fill="#EFE6D6"/>
              <circle cx="46" cy="52" r="13" class="fg"/>
              <path class="fs" d="M14 156 L58 122 L86 142 L128 100 L172 140 L212 116 L286 156 V170 H14Z"/>
              <path class="t" d="M128 100 V138 M120 108 V140 M136 108 V140 M212 116 V148 M204 122 V148 M58 122 V148"/>
              <g transform="translate(262 80) scale(.5)"><use href="#rav"/></g>
              <rect x="14" y="170" width="272" height="36" fill="#FFFDF8"/>
              <path class="l" d="M14 170 H286"/>
              <g class="ground">
                <path class="t" d="M20 190 l-4 -9 M20 190 l1 -11 M20 190 l5 -8 M80 196 l-4 -9 M80 196 l1 -11 M80 196 l5 -8 M140 188 l-4 -9 M140 188 l1 -11 M140 188 l5 -8 M200 196 l-4 -9 M200 196 l1 -11 M200 196 l5 -8 M260 190 l-4 -9 M260 190 l1 -11 M260 190 l5 -8 M320 196 l-4 -9 M320 196 l1 -11 M320 196 l5 -8 M380 188 l-4 -9 M380 188 l1 -11 M380 188 l5 -8 M440 196 l-4 -9 M440 196 l1 -11 M440 196 l5 -8"/>
              </g>
              <g transform="translate(-8 -4)">
                <g transform="translate(150 158)"><g class="step a"><path class="legp" d="M0 0 C3 12 -1 24 -2 34"/><path class="toe" d="M-2 34 l-11 6 M-2 34 l1 9 M-2 34 l11 5"/></g></g>
                <g transform="translate(178 160)"><g class="step b"><path class="legp" d="M0 0 C3 12 -1 24 -2 34"/><path class="toe" d="M-2 34 l-11 6 M-2 34 l1 9 M-2 34 l11 5"/></g></g>
                <g class="dbob">
                  <path class="l" d="M94 114 C80 100 66 104 68 116 C70 122 78 122 82 120 M92 122 C78 116 64 124 72 132 M96 130 C84 130 78 138 88 142"/>
                  <path class="fp" d="M92 112 C80 144 108 170 150 170 C192 170 218 148 212 118 C208 96 180 82 148 84 C122 86 100 94 92 112Z"/>
                  <path class="t" d="M110 150 q20 14 52 14 M120 140 q24 14 58 8 M124 126 q10 -6 22 -2 M146 100 q12 -8 24 -2 M122 108 q10 -8 22 -4 M176 112 q10 -4 18 2"/>
                  <path class="fp" d="M128 118 C146 108 176 112 186 132 C170 130 148 134 128 118Z"/>
                  <path class="t" d="M140 122 l30 8 M146 118 l30 10 M134 120 l22 6"/>
                  <g class="dhead">
                    <path class="fp" d="M184 98 C192 84 196 70 206 62 L230 68 C224 84 216 100 210 112 C202 108 192 104 184 98Z"/>
                    <path class="t" d="M196 90 q8 -2 14 2 M200 80 q8 -2 14 2"/>
                    <ellipse cx="220" cy="60" rx="17" ry="15" class="fp"/>
                    <path class="fp" style="fill:#B6C7C9" d="M232 50 C254 44 270 56 266 72 C264 82 254 86 246 80 C252 74 252 68 244 66 C238 64 232 68 228 72Z"/>
                    <path class="t" d="M244 66 C250 66 256 68 256 74"/>
                    <circle cx="221" cy="55" r="5" class="fp"/><circle cx="221.5" cy="55" r="2.6" class="fi"/>
                  </g>
                </g>
              </g>
            </g>
          </svg>
          <figcaption class="cap">Dodo<small>Walking: legs alternate, body rocks, the ground slides past</small></figcaption>
        </figure>

        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 300 220" role="img" aria-label="Animated giant tortoise stretching its neck to eat a hibiscus flower">
            <rect x="6" y="6" width="288" height="208" class="g"/><rect x="12" y="12" width="276" height="196" class="t"/>
            <g clip-path="url(#sceneclip)">
              <rect x="14" y="14" width="272" height="192" fill="#CDE8E4"/>
              <circle cx="60" cy="52" r="14" class="fg"/>
              <path class="fp" d="M150 60 q4 -10 16 -7 q6 -9 16 -2 q10 -2 12 9 H150Z"/>
              <rect x="14" y="188" width="272" height="18" fill="#FFFDF8"/>
              <path class="l" d="M14 188 H286"/>
              <path class="t" d="M30 198 H60 M90 200 H130 M160 198 H190 M214 200 H250"/>
              <g transform="translate(278 190)">
                <path class="l" d="M0 0 C-2 -8 -4 -14 -6 -20"/>
                <path class="fs" d="M-6 -12 C-18 -16 -26 -10 -28 -2 C-18 -2 -10 -6 -6 -12Z M-4 -6 C6 -10 14 -6 16 2 C8 2 0 0 -4 -6Z"/>
                <g transform="translate(-6 -22) scale(.36)" style="transform-origin:0 0"><use href="#hib"/></g>
              </g>
              <g transform="translate(-30 4)">
                <g transform="translate(70 160)"><g class="tleg b"><path class="fp" d="M-14 0 C-16 12 -18 22 -20 28 H8 C6 20 6 10 6 0Z"/><path class="t" d="M-18 24 h6 M-8 26 h6"/></g></g>
                <g transform="translate(204 160)"><g class="tleg f"><path class="fp" d="M-14 0 C-14 12 -14 22 -12 28 H16 C14 20 14 10 12 0Z"/><path class="t" d="M-10 24 h6 M0 26 h6"/></g></g>
                <path class="fp" d="M52 160 C50 104 94 70 146 70 C200 70 236 108 234 160Z"/>
                <path class="t" d="M86 100 C94 122 96 146 92 160 M130 78 C134 108 134 138 132 160 M174 78 C176 108 178 138 180 160 M210 92 C208 120 208 142 212 160 M60 138 C110 126 190 126 232 138 M70 112 C120 100 180 100 226 112"/>
                <path class="t" d="M104 124 q8 -5 16 0 M146 116 q8 -5 16 0 M188 124 q8 -5 16 0 M104 148 q8 -5 16 0 M146 144 q8 -5 16 0 M188 148 q8 -5 16 0"/>
                <path class="t" d="M214 112 L226 120 M216 126 L230 132 M214 140 L230 146 M220 100 L232 108"/>
                <path class="l" style="stroke-width:2" d="M50 162 H236"/>
                <g class="reach">
                  <path class="fp" d="M228 118 C246 114 258 124 262 138 C264 148 262 158 254 160 C244 158 234 152 228 150Z"/>
                  <path class="t" d="M236 124 q6 -2 10 2 M236 136 q6 -2 10 2 M236 146 q6 -2 10 2"/>
                  <path class="fp" d="M246 132 C258 124 276 130 280 144 C281 152 274 156 266 156 C256 156 248 150 246 142Z"/>
                  <circle cx="266" cy="140" r="4" class="fp"/><circle cx="267" cy="140" r="2" class="fi"/>
                  <path class="l" style="stroke-width:1.1" d="M276 146 l3 1"/>
                  <g transform="translate(268 154)"><g class="jaw"><path class="fp" d="M-18 0 C-10 8 2 10 10 4 C6 -2 -10 -2 -18 0Z"/></g></g>
                </g>
              </g>
            </g>
          </svg>
          <figcaption class="cap">Giant tortoise<small>Eating: the neck stretches out and the jaw chews</small></figcaption>
        </figure>

        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 300 220" role="img" aria-label="Animated pink pigeon pecking seeds from the ground">
            <rect x="6" y="6" width="288" height="208" class="g"/><rect x="12" y="12" width="276" height="196" class="t"/>
            <g clip-path="url(#sceneclip)">
              <rect x="14" y="14" width="272" height="192" fill="#EFE6D6"/>
              <g transform="translate(60 120) scale(.7)"><use href="#rav"/></g>
              <circle cx="244" cy="50" r="13" class="fg"/>
              <rect x="14" y="172" width="272" height="34" fill="#FFFDF8"/>
              <path class="l" d="M14 172 H286"/>
              <path class="t" d="M30 186 l-3 -8 M30 186 l1 -10 M30 186 l4 -7 M96 192 l-3 -8 M96 192 l1 -10 M96 192 l4 -7 M270 190 l-3 -8 M270 190 l1 -10 M270 190 l4 -7"/>
              <ellipse cx="236" cy="175" rx="3" ry="1.6" class="fg"/><ellipse cx="248" cy="177" rx="3" ry="1.6" class="fg"/><ellipse cx="228" cy="178" rx="2.6" ry="1.4" class="fg"/>
              <g transform="translate(0 -8)">
                <path class="l" style="stroke:#B4503F; stroke-width:2" d="M140 156 L138 178 M138 178 l-8 4 M138 178 l1 5 M138 178 l8 3 M158 156 L157 178 M157 178 l-8 4 M157 178 l1 5 M157 178 l8 3"/>
                <path class="fp" style="fill:#C9A894" d="M102 132 L46 150 L40 144 L98 122Z"/>
                <path class="t" d="M98 128 L50 147 M100 132 L56 152 M96 124 L46 144"/>
                <path class="fp" style="fill:#F3D3CF" d="M100 134 C94 112 118 98 148 100 C172 102 188 114 186 130 C184 148 160 158 132 156 C114 154 104 146 100 134Z"/>
                <path class="t" d="M120 142 q14 8 34 6 M130 150 q12 4 24 2"/>
                <path class="fp" style="fill:#D6B7A4" d="M112 120 C132 108 160 112 174 128 C156 136 130 138 112 120Z"/>
                <path class="t" d="M122 122 l40 6 M128 118 l38 8"/>
                <g class="fi"><circle cx="128" cy="122" r=".9"/><circle cx="138" cy="118" r=".9"/><circle cx="148" cy="120" r=".9"/><circle cx="158" cy="124" r=".9"/><circle cx="134" cy="126" r=".9"/><circle cx="146" cy="128" r=".9"/><circle cx="160" cy="130" r=".9"/></g>
                <g transform="translate(184 126)"><g class="peck">
                  <circle cx="2" cy="0" r="14" style="fill:#F3D3CF; stroke:none"/>
                  <path class="fp" style="fill:#F3D3CF" d="M-6 -10 C4 -22 12 -30 18 -36 L30 -30 C26 -18 20 -4 12 8Z"/>
                  <circle cx="25" cy="-38" r="11" class="fp" style="fill:#F3D3CF"/>
                  <circle cx="29" cy="-40" r="4.6" class="fp" style="fill:#FFFDF8; stroke:#B4503F"/><circle cx="29.5" cy="-40" r="2" class="fi"/>
                  <path class="fp" style="fill:#8E9AA0" d="M35 -38 L50 -34 L35 -30Z"/>
                  <path class="t" d="M12 -22 q6 -2 10 2 M8 -12 q6 -2 10 2"/>
                </g></g>
              </g>
            </g>
          </svg>
          <figcaption class="cap">Pink pigeon<small>Eating: bobs down to peck seeds, then looks up</small></figcaption>
        </figure>

      </div>
    </section>

    <!-- 3 ARCHES -->
    <section class="sec">
      <h2>3 · Three arch doorways</h2>
      <p class="use">The Home page entrance to Ocean, Island and Sky, and the header image of each collection page.</p>
      <div class="grid">
        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 180 270" role="img" aria-label="Arch doorway showing a sailboat on the sea at sunrise">
            <defs><clipPath id="clipO"><path d="M20 254 V112 A70 70 0 0 1 160 112 V254Z"/></clipPath></defs>
            <path class="g" d="M12 258 V112 A78 78 0 0 1 168 112 V258Z"/>
            <g clip-path="url(#clipO)">
              <rect x="10" y="30" width="160" height="230" fill="#CDE8E4"/>
              <circle cx="90" cy="150" r="30" class="fg"/>
              <path class="g" style="stroke-width:1" d="M90 108 V96 M60 118 L52 110 M120 118 L128 110 M48 140 H34 M132 140 H146"/>
              <rect x="10" y="150" width="160" height="110" fill="#FFFDF8"/>
              <path class="r" d="M10 150 H170"/>
              <path class="t" d="M10 164 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 M10 180 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 M10 198 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 M10 218 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 M10 240 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0"/>
              <path class="fp" d="M70 176 H112 L104 188 H78Z"/>
              <path class="l" d="M90 176 V128"/>
              <path class="fp" d="M89 130 L89 174 L64 174Z"/>
              <path class="fp" d="M93 140 L93 174 L112 174Z"/>
            </g>
            <path class="l" d="M20 254 V112 A70 70 0 0 1 160 112 V254Z"/>
            <text x="90" y="266" text-anchor="middle" class="sc" style="font-size:0">Ocean</text>
          </svg>
          <figcaption class="cap">Ocean<small>Sunrise over the lagoon</small></figcaption>
        </figure>
        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 180 270" role="img" aria-label="Arch doorway showing a flat-topped mountain and palm trees">
            <defs><clipPath id="clipI"><path d="M20 254 V112 A70 70 0 0 1 160 112 V254Z"/></clipPath></defs>
            <path class="g" d="M12 258 V112 A78 78 0 0 1 168 112 V258Z"/>
            <g clip-path="url(#clipI)">
              <rect x="10" y="30" width="160" height="230" fill="#EFE6D6"/>
              <circle cx="132" cy="78" r="13" class="fg"/>
              <path class="fs" d="M14 226 L46 200 L62 164 L66 142 L112 142 L118 164 L140 200 L172 226Z"/>
              <path class="t" d="M70 148 V196 M80 148 V204 M90 148 V206 M100 148 V204 M110 150 V196 M60 170 V198 M120 172 V198"/>
              <rect x="10" y="222" width="160" height="40" fill="#FFFDF8"/>
              <path class="r" d="M10 222 H170"/>
              <path class="t" d="M10 236 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 M10 250 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0"/>
              <path class="l" d="M34 224 C36 206 34 190 30 176"/>
              <path class="fs" d="M30 176 C20 166 12 168 8 176 C16 172 24 174 30 176Z M30 176 C28 164 32 156 40 152 C38 162 36 170 30 176Z M30 176 C42 168 52 170 58 178 C48 176 38 176 30 176Z"/>
              <path class="l" d="M150 224 C148 210 150 196 154 184"/>
              <path class="fs" d="M154 184 C144 174 138 176 134 184 C142 180 148 182 154 184Z M154 184 C152 172 156 164 164 160 C162 170 160 178 154 184Z M154 184 C166 176 174 178 178 186 C170 184 162 184 154 184Z"/>
            </g>
            <path class="l" d="M20 254 V112 A70 70 0 0 1 160 112 V254Z"/>
          </svg>
          <figcaption class="cap">Island<small>Le Morne and the palms</small></figcaption>
        </figure>
        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 180 270" role="img" aria-label="Arch doorway showing clouds and a paraglider">
            <defs><clipPath id="clipS"><path d="M20 254 V112 A70 70 0 0 1 160 112 V254Z"/></clipPath></defs>
            <path class="g" d="M12 258 V112 A78 78 0 0 1 168 112 V258Z"/>
            <g clip-path="url(#clipS)">
              <rect x="10" y="30" width="160" height="230" fill="#CDE8E4"/>
              <path class="fp" d="M24 196 q4 -16 22 -12 q8 -16 26 -6 q18 -8 22 10 q16 -2 16 8 H24Z"/>
              <path class="fp" d="M96 228 q6 -14 22 -10 q8 -14 24 -6 q16 -4 20 10 q12 0 12 6 H96Z"/>
              <path class="fp" d="M10 232 q8 -12 22 -8 q8 -10 20 -4 q12 -2 16 8 H10Z"/>
              <path class="fp" d="M58 100 C64 78 116 78 122 100 C108 92 72 92 58 100Z"/>
              <path class="t" d="M72 90 V96 M84 86 V94 M96 86 V94 M108 88 V95"/>
              <path class="t" d="M60 100 L88 136 M122 100 L92 136 M72 94 L89 136 M110 94 L91 136"/>
              <circle cx="90" cy="140" r="4" class="fi"/>
              <path class="l" d="M90 144 V158 M90 150 l-6 8 M90 150 l6 8 M90 158 l-5 8 M90 158 l5 8"/>
              <path class="l" d="M36 70 q5 -6 10 0 q5 -6 10 0 M130 56 q4 -5 8 0 q4 -5 8 0"/>
              <circle cx="132" cy="150" r="10" class="fg" style="opacity:.6"/>
            </g>
            <path class="l" d="M20 254 V112 A70 70 0 0 1 160 112 V254Z"/>
          </svg>
          <figcaption class="cap">Sky<small>Clouds and a paraglider</small></figcaption>
        </figure>
      </div>
    </section>

    <!-- 4 STAMPS -->
    <section class="sec">
      <h2>4 · Activity stamps</h2>
      <p class="use">One emblem per activity: on the activity cards, in the filters, and as the icons in each page's "what to bring" and "good to know" lists.</p>
      <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr))">
        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 120 120" role="img" aria-label="Catamaran emblem">
            <circle cx="60" cy="60" r="56" class="g"/><circle cx="60" cy="60" r="50" class="l"/>
            <path class="fp" d="M30 78 L38 71 H82 L90 78Z"/><path class="l" d="M36 85 H84"/>
            <path class="l" d="M60 71 V32"/><path class="fp" d="M59 34 L59 68 L40 68Z"/><path class="fp" d="M63 42 L63 68 L82 68Z"/>
            <path class="t" d="M26 94 q5 -5 10 0 t10 0 t10 0 t10 0 t10 0 t10 0"/>
          </svg>
          <figcaption class="cap">Catamaran</figcaption>
        </figure>
        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 120 120" role="img" aria-label="Helicopter emblem">
            <circle cx="60" cy="60" r="56" class="g"/><circle cx="60" cy="60" r="50" class="l"/>
            <ellipse cx="56" cy="66" rx="20" ry="12" class="fp"/>
            <path class="fp" d="M44 62 C44 56 52 54 58 56 V66 H44Z"/>
            <path class="l" d="M74 63 L96 57 M96 52 V62"/>
            <path class="l" d="M30 46 H86 M56 54 V46"/>
            <path class="l" d="M38 82 H74 M46 78 V82 M66 78 V82"/>
          </svg>
          <figcaption class="cap">Helicopter</figcaption>
        </figure>
        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 120 120" role="img" aria-label="Hike emblem">
            <circle cx="60" cy="60" r="56" class="g"/><circle cx="60" cy="60" r="50" class="l"/>
            <path class="fp" d="M26 86 L52 44 L66 66 L76 54 L96 86Z"/>
            <path class="t" d="M44 58 L52 50 L58 58 M70 62 L76 58 L82 64"/>
            <path class="l" d="M52 44 V30"/><path class="fg" d="M52 30 L64 34 L52 38Z"/>
            <path class="g dash" d="M38 86 C46 78 60 80 66 72"/>
          </svg>
          <figcaption class="cap">Hike</figcaption>
        </figure>
        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 120 120" role="img" aria-label="Sunset cruise emblem">
            <circle cx="60" cy="60" r="56" class="g"/><circle cx="60" cy="60" r="50" class="l"/>
            <path class="fg" d="M38 70 A22 22 0 0 1 82 70Z"/>
            <path class="g" style="stroke-width:1.1" d="M60 36 V28 M42 44 L36 38 M78 44 L84 38 M32 58 H24 M88 58 H96"/>
            <path class="l" d="M24 70 H96"/>
            <path class="t" d="M30 80 H90 M38 88 H82 M46 96 H74"/>
            <path class="fp" d="M54 70 L58 64 H70 L74 70Z"/>
          </svg>
          <figcaption class="cap">Sunset cruise</figcaption>
        </figure>
        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 120 120" role="img" aria-label="Chauffeur emblem">
            <circle cx="60" cy="60" r="56" class="g"/><circle cx="60" cy="60" r="50" class="l"/>
            <path class="fp" d="M26 74 H94 V64 L84 60 L74 46 H48 L38 60 L26 64Z"/>
            <path class="t" d="M50 50 H72 L80 60 H44Z M60 50 V60"/>
            <circle cx="42" cy="76" r="8" class="fp"/><circle cx="42" cy="76" r="2.5" class="fi"/>
            <circle cx="80" cy="76" r="8" class="fp"/><circle cx="80" cy="76" r="2.5" class="fi"/>
            <path class="g" d="M26 68 H34"/>
          </svg>
          <figcaption class="cap">Chauffeur</figcaption>
        </figure>
        <figure class="plate" style="margin:0">
          <svg viewBox="0 0 120 120" role="img" aria-label="Snorkel emblem">
            <circle cx="60" cy="60" r="56" class="g"/><circle cx="60" cy="60" r="50" class="l"/>
            <path class="fp" d="M30 62 C44 44 70 44 82 62 C70 80 44 80 30 62Z"/>
            <path class="fp" d="M82 62 L98 48 V76Z"/>
            <path class="t" d="M52 50 C48 62 52 74 58 78 M62 48 C58 60 62 72 68 76"/>
            <circle cx="42" cy="58" r="2.4" class="fi"/>
            <circle cx="30" cy="40" r="3" class="t"/><circle cx="38" cy="32" r="2" class="t"/><circle cx="26" cy="30" r="1.6" class="t"/>
          </svg>
          <figcaption class="cap">Snorkel</figcaption>
        </figure>
      </div>
    </section>

    <!-- 5 DIVIDERS -->
    <section class="sec">
      <h2>5 · Wave and sun-ray dividers</h2>
      <p class="use">Thin gold line art between page sections, and a wave texture behind the seal.</p>
      <div class="plate" style="display:grid; gap:22px">
        <svg viewBox="0 0 640 60" role="img" aria-label="Divider: a line with a small sun over waves">
          <path class="g" d="M10 34 H262 M378 34 H630"/>
          <path class="fg" d="M300 34 A20 20 0 0 1 340 34Z"/>
          <path class="g" style="stroke-width:1.1" d="M320 6 V0 M298 14 L292 8 M342 14 L348 8 M284 28 H274 M356 28 H366"/>
          <path class="g" d="M284 42 q9 -8 18 0 t18 0 t18 0 t18 0"/>
        </svg>
        <svg viewBox="0 0 640 70" role="img" aria-label="Divider: a fan of sun rays">
          <path class="g" d="M10 62 H250 M390 62 H630"/>
          <g class="g" style="stroke-width:1.2">
            <path d="M320 62 L252 62 M320 62 L258 40 M320 62 L274 22 M320 62 L298 8 M320 62 L320 4 M320 62 L342 8 M320 62 L366 22 M320 62 L382 40 M320 62 L388 62" style="opacity:.0"/>
            <path d="M270 58 L254 58 M274 48 L260 42 M284 38 L272 28 M298 30 L290 16 M320 26 V10 M342 30 L350 16 M356 38 L368 28 M366 48 L380 42 M370 58 L386 58"/>
          </g>
          <path class="fg" d="M300 62 A20 20 0 0 1 340 62Z"/>
        </svg>
        <svg viewBox="0 0 640 40" role="img" aria-label="Divider: a band of repeating waves">
          <rect x="0" y="4" width="640" height="14" fill="url(#wv)"/>
          <g transform="translate(15 0)"><rect x="-15" y="20" width="655" height="14" fill="url(#wv)"/></g>
        </svg>
      </div>
      <div class="plate" style="display:grid; justify-items:center; gap:10px">
        <svg viewBox="0 0 140 140" style="max-width:200px" role="img" aria-label="Seal with a wave texture, a script P and ring text">
          <circle cx="70" cy="70" r="66" class="fp"/>
          <circle cx="70" cy="70" r="66" class="g"/>
          <clipPath id="sealclip"><circle cx="70" cy="70" r="42"/></clipPath>
          <g clip-path="url(#sealclip)" style="opacity:.8"><rect x="20" y="20" width="100" height="100" fill="url(#wv)"/></g>
          <circle cx="70" cy="70" r="42" class="l"/>
          <circle cx="70" cy="70" r="53" class="t"/>
          <text class="sc" style="font-size:8px; letter-spacing:0"><textPath href="#ringpath" startOffset="0" textLength="284" lengthAdjust="spacing">PRIMALUXGO · PRIVATE MAURITIUS ·</textPath></text>
          <circle cx="70" cy="70" r="22" fill="#FFFDF8" stroke="#0A1F2B" stroke-width="1.2"/>
          <text x="70" y="84" text-anchor="middle" class="scr" style="font-size:40px">P</text>
        </svg>
        <p class="cap">The seal with a wave texture<small>Also the stamp at the bottom of every page</small></p>
      </div>
    </section>

    <!-- 6 SKY STRIP -->
    <section class="sec">
      <h2>6 · Dawn to dusk sky strip</h2>
      <p class="use">A thin strip at the top of each activity page. As the guest scrolls through the day's timeline, the strip moves from dawn to dusk.</p>
      <div class="plate">
        <svg viewBox="0 0 900 200" role="img" aria-label="Five small scenes: dawn, morning, midday, golden hour and dusk">
          <defs>
            <clipPath id="p0"><rect x="0" y="20" width="168" height="130"/></clipPath>
            <clipPath id="p1"><rect x="183" y="20" width="168" height="130"/></clipPath>
            <clipPath id="p2"><rect x="366" y="20" width="168" height="130"/></clipPath>
            <clipPath id="p3"><rect x="549" y="20" width="168" height="130"/></clipPath>
            <clipPath id="p4"><rect x="732" y="20" width="168" height="130"/></clipPath>
          </defs>
          <!-- dawn -->
          <g clip-path="url(#p0)">
            <rect x="0" y="20" width="168" height="130" fill="#F0D8BE"/>
            <circle cx="36" cy="110" r="16" class="fg"/>
            <path class="g" style="stroke-width:1.1" d="M36 84 V72 M14 92 L6 84 M58 92 L66 84 M8 110 H-4 M64 110 H76"/>
            <rect x="0" y="110" width="168" height="40" fill="#FFFDF8"/><path class="r" d="M0 110 H168"/>
            <path class="t" d="M0 122 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 M0 136 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0"/>
          </g>
          <rect x="0" y="20" width="168" height="130" class="l"/>
          <!-- morning -->
          <g clip-path="url(#p1)">
            <rect x="183" y="20" width="168" height="130" fill="#E3F0EA"/>
            <circle cx="231" cy="66" r="14" class="fg"/>
            <path class="g" style="stroke-width:1.1" d="M231 44 V36 M213 52 L207 46 M249 52 L255 46 M205 66 H197 M257 66 H265"/>
            <rect x="183" y="110" width="168" height="40" fill="#FFFDF8"/><path class="r" d="M183 110 H351"/>
            <path class="t" d="M183 122 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 M183 136 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0"/>
          </g>
          <rect x="183" y="20" width="168" height="130" class="l"/>
          <!-- midday -->
          <g clip-path="url(#p2)">
            <rect x="366" y="20" width="168" height="130" fill="#BFE3E1"/>
            <circle cx="450" cy="50" r="14" class="fg"/>
            <path class="g" style="stroke-width:1.1" d="M450 28 V20 M432 36 L426 30 M468 36 L474 30 M424 50 H416 M476 50 H484"/>
            <path class="fp" d="M384 90 q4 -10 16 -7 q6 -9 18 -3 q12 -3 14 8 H384Z"/>
            <rect x="366" y="110" width="168" height="40" fill="#FFFDF8"/><path class="r" d="M366 110 H534"/>
            <path class="t" d="M366 122 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 M366 136 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0"/>
          </g>
          <rect x="366" y="20" width="168" height="130" class="l"/>
          <!-- golden hour -->
          <g clip-path="url(#p3)">
            <rect x="549" y="20" width="168" height="130" fill="#EFD8A6"/>
            <circle cx="677" cy="86" r="15" class="fg"/>
            <path class="g" style="stroke-width:1.1" d="M677 62 V52 M657 70 L650 63 M697 70 L704 63 M650 86 H640 M704 86 H714"/>
            <rect x="549" y="110" width="168" height="40" fill="#FFFDF8"/><path class="r" d="M549 110 H717"/>
            <path class="g" d="M664 116 H690 M668 122 H686 M672 128 H682"/>
            <path class="t" d="M549 124 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 M549 138 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0"/>
          </g>
          <rect x="549" y="20" width="168" height="130" class="l"/>
          <!-- dusk -->
          <g clip-path="url(#p4)">
            <rect x="732" y="20" width="168" height="130" fill="#2A4B63"/>
            <circle cx="846" cy="60" r="14" fill="#F7F1E6"/>
            <circle cx="853" cy="55" r="12" fill="#2A4B63"/>
            <path style="stroke:#F7F1E6;stroke-width:1.2;stroke-linecap:round;fill:none" d="M770 46 h6 M773 43 v6 M806 74 h5 M808.5 71.5 v5 M880 90 h5 M882.5 87.5 v5 M752 80 h4 M754 78 v4"/>
            <rect x="732" y="110" width="168" height="40" fill="#163447"/><path style="stroke:#C8A25B;stroke-width:1.4" d="M732 110 H900"/>
            <path style="stroke:#F7F1E6;stroke-width:.8;fill:none;opacity:.6" d="M732 124 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 M732 138 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0"/>
            <path style="stroke:#C8A25B;stroke-width:1.2;fill:none" d="M846 114 V150"/>
          </g>
          <rect x="732" y="20" width="168" height="130" class="l"/>
          <text x="84" y="176" text-anchor="middle" class="sc" style="font-size:12px">DAWN</text>
          <text x="267" y="176" text-anchor="middle" class="sc" style="font-size:12px">MORNING</text>
          <text x="450" y="176" text-anchor="middle" class="sc" style="font-size:12px">MIDDAY</text>
          <text x="633" y="176" text-anchor="middle" class="sc" style="font-size:12px">GOLDEN HOUR</text>
          <text x="816" y="176" text-anchor="middle" class="sc" style="font-size:12px">DUSK</text>
          <path class="g dash" d="M84 14 C220 -6 330 -6 450 14 C570 34 700 -6 816 14" style="opacity:.0"/>
        </svg>
      </div>
    </section>

    <!-- 7 BOTANICAL -->
    <section class="sec">
      <h2>7 · Botanical corners</h2>
      <p class="use">Drawn into the corners of the invitation-style cards and under section headings. Ravenala palm, hibiscus and sugar cane.</p>
      <div class="two">
        <div class="plate">
          <svg viewBox="0 0 380 260" role="img" aria-label="Invitation card with a ravenala palm in one corner and a hibiscus in the other">
            <rect x="6" y="6" width="368" height="248" class="fp"/>
            <rect x="14" y="14" width="352" height="232" class="g" style="stroke-width:1"/>
            <g transform="translate(70 102) scale(.7)"><use href="#rav"/></g>
            <g transform="translate(312 206) scale(.9)"><use href="#hib"/></g>
            <g transform="translate(40 232) scale(.34)"><use href="#cane"/></g>
            <text x="190" y="100" text-anchor="middle" class="sc" style="font-size:10px; fill:#8A6A2A">OCEAN COLLECTION</text>
            <text x="190" y="140" text-anchor="middle" class="scr" style="font-size:32px">Catamaran at Dawn</text>
            <text x="190" y="166" text-anchor="middle" class="sc" style="font-size:9px">4 HOURS · UP TO 8 GUESTS</text>
          </svg>
        </div>
        <div class="plate" style="display:grid; gap:14px; align-content:center">
          <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; align-items:end">
            <svg viewBox="-100 -100 200 200" role="img" aria-label="Ravenala palm"><g transform="translate(0 20)"><use href="#rav"/></g></svg>
            <svg viewBox="-60 -60 120 120" role="img" aria-label="Hibiscus flower"><use href="#hib"/></svg>
            <svg viewBox="-80 -170 160 190" role="img" aria-label="Sugar cane"><use href="#cane"/></svg>
          </div>
          <p class="cap">Ravenala · hibiscus · sugar cane</p>
        </div>
      </div>
    </section>

    <!-- 8 STAMP AND TICKET -->
    <section class="sec">
      <h2>8 · Postcard stamp and ticket stub</h2>
      <p class="use">The "booking confirmed" screen, the confirmation email header and the digital gift voucher.</p>
      <div class="two">
        <div class="plate" style="display:grid; justify-items:center">
          <svg viewBox="0 0 280 230" role="img" aria-label="Postage stamp with a sailboat and a round postmark">
            <g transform="translate(40 14)">
              <rect x="8" y="8" width="150" height="190" fill="#FFFDF8" stroke="#0A1F2B" stroke-width="8" stroke-linecap="round" stroke-dasharray="0 11"/>
              <rect x="14" y="14" width="138" height="178" class="fp"/>
              <rect x="21" y="21" width="124" height="164" class="g" style="stroke-width:1"/>
              <rect x="27" y="27" width="112" height="100" fill="#CDE8E4" stroke="#0A1F2B" stroke-width="1"/>
              <circle cx="83" cy="86" r="14" class="fg"/>
              <rect x="27" y="88" width="112" height="39" fill="#FFFDF8" stroke="#0A1F2B" stroke-width="1"/>
              <path class="t" d="M28 99 q7 -5 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 M28 112 q7 -5 14 0 t14 0 t14 0 t14 0 t14 0 t14 0"/>
              <path class="fp" d="M62 98 H100 L94 108 H68Z"/><path class="l" d="M81 98 V62"/>
              <path class="fp" d="M80 64 L80 96 L60 96Z"/><path class="fp" d="M84 72 L84 96 L98 96Z"/>
              <text x="83" y="152" text-anchor="middle" class="scr" style="font-size:24px">Maurice</text>
              <text x="83" y="174" text-anchor="middle" class="sc" style="font-size:9px">PRIMALUXGO</text>
            </g>
            <g transform="translate(196 74) rotate(-14)" style="opacity:.92">
              <circle r="38" class="r" style="stroke-width:1.4"/>
              <circle r="31" class="r" style="stroke-width:.8"/>
              <text y="-4" text-anchor="middle" class="sc" style="font-size:10px; fill:#0E5A6E">PORT LOUIS</text>
              <text y="12" text-anchor="middle" class="sc" style="font-size:9px; fill:#0E5A6E">07 OCT 2026</text>
              <path class="r" d="M40 -10 q8 -6 16 0 t16 0 M40 2 q8 -6 16 0 t16 0 M40 14 q8 -6 16 0 t16 0" style="stroke-width:1.2"/>
            </g>
          </svg>
        </div>
        <div class="plate" style="display:grid; align-content:center">
          <svg viewBox="0 0 380 170" role="img" aria-label="Ticket stub with a perforated edge for a booked activity">
            <path d="M12 6 H368 V66 A14 14 0 0 0 368 94 V160 H12 V94 A14 14 0 0 0 12 66 Z" fill="#FFFDF8" stroke="#0A1F2B" stroke-width="1.4"/>
            <path d="M18 12 H362 V66 A8 8 0 0 0 362 90 V154 H18 V90 A8 8 0 0 0 18 66 Z" class="g" style="stroke-width:.9"/>
            <path class="g dash" d="M278 14 V152"/>
            <text x="40" y="38" class="sc" style="font-size:9px; fill:#8A6A2A">ADMIT ONE · PRIVATE CHARTER</text>
            <text x="40" y="82" class="scr" style="font-size:30px">Catamaran at Dawn</text>
            <text x="40" y="108" class="sc" style="font-size:9px">4 HOURS · UP TO 8 GUESTS</text>
            <text x="40" y="136" style="font-family:var(--serif); font-size:13px; fill:#3E5A66">Reference PLG-0412 · example only</text>
            <g transform="translate(322 84)">
              <circle r="24" class="fp"/><circle r="19" class="g" style="stroke-width:.9"/>
              <path class="r" d="M-12 6 q4 -5 8 0 t8 0 t8 0" style="stroke-width:1.2"/>
              <text y="-3" text-anchor="middle" class="scr" style="font-size:20px">P</text>
              <text y="44" text-anchor="middle" class="sc" style="font-size:7px">DAWN TO DUSK</text>
            </g>
          </svg>
        </div>
      </div>
    </section>

    <!-- 9 ANIMATION -->
    <section class="sec">
      <h2>9 · Line-drawing animation</h2>
      <p class="use">Map routes, the seal and section dividers draw themselves in as they scroll into view. With reduced motion switched on, they simply appear.</p>
      <div class="plate" style="display:grid; gap:6px">
        <svg id="anim" viewBox="0 0 640 200" role="img" aria-label="A seal and a map route drawing themselves with fine lines">
          <g transform="translate(110 112)">
            <circle r="70" class="g draw" pathLength="1"/>
            <circle r="58" class="l draw d2" pathLength="1"/>
            <circle r="40" class="t draw d3" pathLength="1"/>
            <path class="r draw d3" pathLength="1" d="M-26 12 q6.5 -9 13 0 t13 0 t13 0 t13 0"/>
            <path class="g draw d3" pathLength="1" d="M-22 -4 A22 22 0 0 1 22 -4"/>
          </g>
          <g transform="translate(300 8)">
            <use href="#isle" class="l draw" pathLength="1" transform="translate(-82.4 -18.8) scale(.45)"/>
            <path class="g draw d2" pathLength="1" d="M4 139 C26 126 38 112 42 90 C46 66 62 56 70 22" style="stroke-width:1.6"/>
            <circle cx="4" cy="139" r="3.6" class="fg"/>
            <circle cx="70" cy="22" r="3.6" class="fg"/>
          </g>
        </svg>
        <button class="replay" type="button" id="replay">Replay</button>
      </div>
    </section>

    <p class="foot">Sketches only, to show the direction. Names such as Le Morne and Chamarel are real places; the chart shape is simplified and not to scale.</p>
  </div>
</main>

<script>
(function () {
  var btn = document.getElementById('replay');
  var svg = document.getElementById('anim');
  if (!btn || !svg) return;
  btn.addEventListener('click', function () {
    var els = svg.querySelectorAll('.draw');
    els.forEach(function (el) { el.classList.remove('draw'); });
    void svg.getBoundingClientRect();
    els.forEach(function (el) { el.classList.add('draw'); });
  });
  var pb = document.getElementById('pauseAnim');
  var wl = document.getElementById('wildlife');
  if (pb && wl) {
    pb.addEventListener('click', function () {
      var on = wl.classList.toggle('paused');
      pb.setAttribute('aria-pressed', on ? 'true' : 'false');
      pb.textContent = on ? 'Play animation' : 'Pause animation';
    });
  }
})();
</script>
```

## Appendix B: Files to commit with this document

| File | Source | Destination |
|---|---|---|
| This document | `PRIMALUXGO_BUILD_PLAN.md` | `docs/BUILD_PLAN.md` |
| Illustration board | Appendix A | `reference/illustration-board.html` |
| Logo masters (6 SVG files) | `brand/` folder delivered with this document | `public/brand/` |
| Mauritius outline | Section 6.3 | `public/art/mauritius-outline.svg` |

End of document.
