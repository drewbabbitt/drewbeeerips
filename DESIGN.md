# DREWBEEE RIPS — Design System

The single source of truth for every page on this site. Read fully before writing any HTML/CSS.

## Brand

- **Name:** DREWBEEE RIPS (always this spelling: DREWBEEE, three E's, then RIPS)
- **Tagline:** CARDS • DEALS • HITS
- **Mascot:** cartoon bee wearing a backwards black cap and sunglasses, fanning trading cards (see `assets/img/logo.jpeg`)
- **Voice:** hype, confident, fun, hobby-native. Short punchy sentences. "Pull big. Win bigger." "Chase. Pull. Repeat." "Tune in. Let's rip!" Never corporate, never sloppy. All-caps for headline words, period-separated punch phrases.
- **Trust pillars (from brand art, reuse verbatim):** CHASE. PULL. / FAIR DEALS. / TRUSTED SELLER. / HUGE HITS.
- **Business model:** cheap singles sold via eBay/Whatnot links or DM, plus live pack-rip streams on Whatnot.

## Assets

| File | What | Use |
|---|---|---|
| `assets/img/logo.jpeg` | 886×886 round emblem logo on black | hero, about |
| `assets/img/frame.jpeg` | 886×886 purple-lightning frame w/ logo top, dark center panel | decorative background/promo blocks |
| `assets/img/flyer.png` | 916×1717 promo flyer (LIVE stream ad) | live page promo |
| `assets/img/logo-512.png`, `apple-touch-icon.png`, `favicon.png` | icons | `<head>` |

All asset/page URLs must be **relative** (`assets/img/logo.jpeg`, `singles.html`) — the site deploys under `/drewbeeerips/`. Never use a leading `/`.

## Color tokens (defined in `assets/css/base.css` — use the variables, never raw hex)

- `--bg` #0B0713 — page background (near-black with purple cast)
- `--bg-raised` #160E24 — cards, panels
- `--bg-panel` #1E1430 — hover/raised states
- `--purple` #8B31E8 — primary brand purple
- `--purple-hot` #A855F7 — glows, borders, lightning accents
- `--purple-deep` #4C1D95 — deep fills
- `--gold` #FFB400 — primary accent (RIPS gold), prices, CTAs
- `--gold-hot` #FFC72C — hovers, highlights
- `--ink` #F5F2FA — primary text (soft white)
- `--ink-dim` #B9AECB — secondary text
- `--live` #E5233D — LIVE badges only
- Glow shadows: `--glow-purple`, `--glow-gold` (box-shadows)

Rule of thumb from the brand art: **black canvas, purple energy, gold payoff, white voice.** Purple is atmosphere (borders, glows, lightning); gold is money/action (prices, buy buttons, key words); white is headline text. Red appears ONLY on LIVE indicators.

## Typography (loaded in base.css via Google Fonts)

- **Display / headlines:** `Anton` — all caps, tight, used via `.display`
- **Accent / brush words:** `Permanent Marker` — used via `.marker` for single hype words (RIPS-style gold words, "Let's rip!", section kickers). Use sparingly — one marker word per section max.
- **Body / UI:** `Inter` — everything else.
- Headline pattern mirrors the logo: white Anton line + gold marker word. e.g. `PULL BIG. <span class="marker gold">WIN BIGGER.</span>`

## Shared components (already built in base.css — use, don't reinvent)

- `.site-header` sticky nav: logo mark + wordmark left, links right, red-dot "LIVE ON WHATNOT" pill (class `.btn-live`) far right — red per the "red = LIVE only" rule. Mobile: hamburger (`.nav-toggle` checkbox pattern, no JS required; the checkbox stays visually hidden but keyboard-focusable, with `aria-label="Menu"` and no `aria-hidden`).
- `.btn` variants: `.btn-gold` (primary CTA), `.btn-ghost` (purple outline), `.btn-live` (red-dot live pill)
- `.trust-row` — 4-up icon strip of the trust pillars (🎯 CHASE. PULL. / 🤝 FAIR DEALS. / 🛡️ TRUSTED SELLER. / 🏆 HUGE HITS.)
- `.card-grid` + `.card-tile` — product tiles for singles: image area, player name, set/year line, gold price, status chip, buy button
- `.section` / `.section-head` — standard section spacing with kicker + headline
- `.site-footer` — 3-column footer: brand blurb, quick links, socials; bottom bar with © and "Prices in USD • Ships from the USA"
- `.chip` status chips: `.chip-available` (gold), `.chip-sold` (dim, strikethrough price), `.chip-pending` (purple)
- `.comp-strip` — market context on card tiles: struck-through last-sold comp, gold "save N%", "sold comps" link. Rendered by site.js when `comp`/`marketLow` present; never shown on sold cards.
- `.spark-row` — tiny single-series price-history sparkline (purple 2px line, gold end dot, dim caption). Rendered when `history` has ≥3 points. Text stays in ink tokens, never series color.
- `.g-tile` / `.gallery-grid` — Galleria photo tiles (see gallery.html + assets/css/gallery.css): permanent bottom scrim with title, platform badge (gold = eBay, purple = Whatnot), whole tile links out.
- `.lightning-divider` — thin purple gradient hr with glow

## Page furniture required on EVERY page

1. Same `<head>` block: charset, viewport, title `<Page> — DREWBEEE RIPS`, meta description, favicon links, Google Fonts, `assets/css/base.css`, then the page's own `assets/css/<page>.css`, theme-color `#0B0713`.
2. Identical `.site-header` nav markup (copy exactly from the snippet in the base.css header comment): Home / Shop Singles / Galleria / Live Rips / FAQ / About + live pill. Mark the current page's link with `class="active"` and `aria-current="page"`.
3. Identical `.site-footer`.
4. `assets/js/site.js` at end of body (provides SITE config + card rendering helpers).

## Data

- `data/cards.json` — the singles inventory (ships empty `[]` until real inventory exists; the honest "fresh inventory loading" empty-state renders instead of fake cards). `data/cards.sample.json` holds example entries showing the shape — never serve samples as live inventory. Rendered client-side by `renderCards()` from site.js. Fields per card: `id, player, year, set, cardNumber, variant, sport, team, price, grade, status (available|pending|sold), image (nullable), buyUrl (nullable), featured, notes`.
- When `image` is null → site.js renders a branded placeholder (honeycomb gradient panel with player initials).
- When `buyUrl` is null → button says "DM TO BUY" and links to the Instagram URL from SITE config; otherwise "BUY ON EBAY"/"BUY ON WHATNOT" (detected by hostname).
- SITE config (whatnot/instagram/ebay URLs, email) lives at the top of `assets/js/site.js`. Placeholder handles are marked TODO — never invent different ones.

## Design bar

This must NOT look like a template. Every section earns its place. Specifics:
- Honor the brand art: lightning borders, subtle honeycomb texture (CSS gradient hex pattern at low opacity is fine), splatter energy — but with restraint. Dark, premium, electric; not clown-loud. Big whitespace between sections.
- Real hobby credibility: correct terminology (singles, raw, RC, /99, parallels, PYT, rip), realistic shipping talk (PWE vs BMWT), condition honesty.
- Mobile-first: card grid 2-up on phones, 4-up desktop. Nav collapses. Test at 375px mentally.
- Accessibility: real alt text, focus states, contrast ≥ 4.5:1 for body text, semantic headings in order.
- No lorem ipsum anywhere. No stock-photo look. No external images except Google Fonts.
