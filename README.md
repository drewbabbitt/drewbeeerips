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
| `comp` | `9` | last SOLD price you saw when listing — shows "comp $9 · save 44%" |
| `compUrl` | eBay sold-search URL | "sold comps" link on the tile |
| `history` | `[{"d":"2026-06-01","p":8}, …]` | ≥3 points → tiny trend sparkline on the tile |
| `marketLow` / `marketLowUrl` / `marketCheckedAt` | auto | written by the nightly Action — don't edit by hand |

Live inventory ships empty (`cards.json` = `[]`); `data/cards.sample.json` shows the shape, including the analytics fields.

## Galleria (`gallery.html` + `data/gallery.json`)

Photo wall of hits + inventory, every tile links out. Add entries like `data/gallery.sample.json`: `id, title, subtitle, image (assets/img/gallery/…), href (listing URL), platform ("ebay"|"whatnot"|"none")`. Same workflow: tell Claude "put the Skenes /99 on the wall with this photo and eBay link."

## Nightly market refresh (GitHub Action)

`.github/workflows/refresh-comps.yml` runs daily and writes each unsold card's **current market low** (lowest active eBay Buy-It-Now) to `marketLow`. It is dormant until two repo secrets exist:

1. Create a free account at developer.ebay.com → create a **production keyset**
2. Repo → Settings → Secrets and variables → Actions → add `EBAY_CLIENT_ID` and `EBAY_CLIENT_SECRET`
3. Test with Actions tab → "Refresh market comps" → Run workflow
4. Note: the nightly cron only registers once this workflow file is on the **default branch** (merge PR #1); until then use Run workflow manually. It checks out/pushes `SITE_BRANCH` (currently `build`) — change that env in the workflow to `main` after the merge + Pages switch.

**Honesty note:** eBay's true sold-price API (Marketplace Insights) is invite-only, so automation covers *asking* prices. The `comp` field (what it actually last sold for) is entered manually when you list a card and stays the headline number.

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
