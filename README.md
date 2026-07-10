# DREWBEEE RIPS — drewbeeerips.github.io site

Sports card singles + live rip streams. Static site on GitHub Pages.

**Live URL:** https://drewbabbitt.github.io/drewbeeerips/

## Adding cards (the normal workflow)

Tell Claude something like:

> add 2024 Topps Chrome Jackson Holliday RC #180, Orioles, $3, raw — here's the eBay link and a photo

Claude will:
1. Add an entry to `data/cards.json` (photo goes in `assets/img/cards/` if provided)
2. Commit and push — the site updates in ~1 minute

To mark sold: "mark the Skenes sold". To feature on the homepage: `"featured": true`.

### Card fields (`data/cards.json`)

| field | example | notes |
|---|---|---|
| `id` | `"card-014"` | unique, any string |
| `player` | `"Paul Skenes"` | also used for placeholder initials |
| `year` / `set` / `cardNumber` / `variant` | `2024` / `"Topps Update"` / `"US1"` / `"RC"` | shown as one line |
| `sport` | `baseball` \| `football` \| `basketball` \| `pokemon` \| `other` | drives shop filter |
| `team` | `"Pirates"` | optional |
| `price` | `6` | USD number |
| `grade` | `"Raw"` or `"PSA 9"` | |
| `status` | `available` \| `pending` \| `sold` | |
| `image` | `"assets/img/cards/skenes.jpg"` or `null` | null → branded placeholder |
| `buyUrl` | eBay/Whatnot listing URL or `null` | null → "DM to Buy" button |
| `featured` | `true` | shows on homepage |

**The 8 starter cards are SAMPLES** (`notes` says so) — replace them as real inventory goes up.

## TODOs Drew needs to confirm

- Real **Whatnot / Instagram / eBay** handles → `assets/js/site.js` `SITE` config (placeholders say `drewbeeerips`)
- Contact email in the same config
- Stream schedule on `live.html`

## Structure

- `index.html` home · `singles.html` shop · `live.html` streams/schedule · `faq.html` · `about.html`
- `assets/css/base.css` design system (see `DESIGN.md`) + one CSS file per page
- `assets/js/site.js` config + card grid renderer
- `data/cards.json` inventory

## Deploy

Push to `main` → GitHub Pages serves it. No build step.
