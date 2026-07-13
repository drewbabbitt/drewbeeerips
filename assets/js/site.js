/* DREWBEEE RIPS — shared site config + card/gallery rendering */

const SITE = {
  // TODO(Drew): confirm real handles/URLs — placeholders below.
  // NOTE: the same placeholder URLs are baked into the href attributes across all
  // pages as no-JS fallbacks — update them there too when the real handles land.
  whatnot: "https://www.whatnot.com/user/drewbeeerips",
  instagram: "https://www.instagram.com/drewbeeerips",
  ebay: "https://www.ebay.com/usr/drewbeeerips",
  // TODO(Drew): MUST CHANGE BEFORE LAUNCH — this is Spark Alliance's real inbox,
  // not a DREWBEEE RIPS address. Customer mail will route to the wrong company.
  email: "serviceteam@sparkallianceinc.com",
  shipFrom: "USA",
};

/* Wire any element with data-site-link="whatnot|instagram|ebay|email" */
document.querySelectorAll("[data-site-link]").forEach((el) => {
  const key = el.getAttribute("data-site-link");
  if (key === "email") el.href = "mailto:" + SITE.email;
  else if (SITE[key]) el.href = SITE[key];
});

/* ---------- Singles inventory rendering ---------- */

async function loadCards() {
  // no-store: inventory changes mid-stream — visitors must never see the
  // 10-minute-stale copy GitHub Pages' cache headers would otherwise allow
  const res = await fetch("data/cards.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load cards.json");
  return res.json();
}

function money(n) {
  return "$" + (Number.isInteger(n) ? n : n.toFixed(2));
}

/* Escape card/gallery strings before interpolating into HTML */
function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function initials(name) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function buyLabel(url) {
  if (!url) return "DM to Buy";
  try {
    const host = new URL(url).hostname;
    if (host.includes("ebay")) return "Buy on eBay";
    if (host.includes("whatnot")) return "Buy on Whatnot";
  } catch (_) {}
  return "Buy Now";
}

/* Comp strip: shown when we know what this card last sold for elsewhere.
   card.comp = last sold price (manual, entered when listing)
   card.compUrl = link to sold comps (eBay sold search / 130point)
   card.marketLow = lowest current ask found by the nightly refresh (optional) */
function compStrip(card) {
  const hasComp = typeof card.comp === "number" && card.comp > 0;
  const hasMarket = typeof card.marketLow === "number" && card.marketLow > 0;
  if (!hasComp && !hasMarket) return "";
  const parts = [];
  if (hasComp) {
    if (card.comp > card.price) {
      // strikethrough + savings only when there's a real discount to show
      parts.push(`<span class="comp-was">comp ${money(card.comp)}</span>`);
      const save = Math.round((1 - card.price / card.comp) * 100);
      if (save >= 5) parts.push(`<b class="comp-save">save ${save}%</b>`);
    } else {
      parts.push(`<span>last sold ${money(card.comp)}</span>`);
    }
    if (card.compUrl)
      parts.push(
        `<a class="comp-link" href="${esc(card.compUrl)}" target="_blank" rel="noopener">sold comps</a>`
      );
  } else if (hasMarket) {
    parts.push(`<span>market low ${money(card.marketLow)}</span>`);
    if (card.marketLowUrl)
      parts.push(
        `<a class="comp-link" href="${esc(card.marketLowUrl)}" target="_blank" rel="noopener">view listing</a>`
      );
  }
  return `<p class="comp-strip">${parts.join(" · ")}</p>`;
}

/* Tiny price-history sparkline (single series — purple line, gold end dot).
   card.history = [{ d: "2026-06-01", p: 9.5 }, ...] oldest → newest (sold comps over time) */
function sparkline(card) {
  const h = card.history;
  if (!Array.isArray(h) || h.length < 3) return "";
  const W = 96, H = 26, PAD = 3;
  const prices = h.map((pt) => pt.p);
  const min = Math.min(...prices), max = Math.max(...prices);
  const span = max - min || 1;
  const x = (i) => PAD + (i * (W - PAD * 2)) / (h.length - 1);
  const y = (p) => (max === min ? H / 2 : H - PAD - ((p - min) / span) * (H - PAD * 2));
  const pts = prices.map((p, i) => `${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const last = prices[prices.length - 1];
  const first = prices[0];
  const dir = last > first ? "up" : last < first ? "down" : "flat";
  const title = esc(`Sold comps, ${h[0].d} to ${h[h.length - 1].d}: ${money(first)} → ${money(last)} (low ${money(min)}, high ${money(max)})`);
  return `
    <div class="spark-row" title="${title}">
      <svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${title}">
        <polyline points="${pts}" fill="none" stroke="var(--purple-hot)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${x(h.length - 1).toFixed(1)}" cy="${y(last).toFixed(1)}" r="3" fill="var(--gold)"/>
      </svg>
      <span class="spark-note">comps ${dir === "up" ? "trending up" : dir === "down" ? "cooling off" : "steady"}</span>
    </div>`;
}

function cardTile(card) {
  const sold = card.status === "sold";
  const pending = card.status === "pending";
  const chip = sold
    ? '<span class="chip chip-sold">Sold</span>'
    : pending
      ? '<span class="chip chip-pending">Pending</span>'
      : '<span class="chip chip-available">Available</span>';

  const phCard = `<div class="card-placeholder" role="img" aria-label="${esc(card.player)} card — photo coming soon"><span>${esc(initials(card.player))}</span></div>`;
  const media = card.image
    ? `<img src="${esc(card.image)}" alt="${esc(`${card.year} ${card.set} ${card.player}`)} card" loading="lazy" onerror="this.outerHTML=this.dataset.ph" data-ph="${phCard.replace(/"/g, "&quot;")}">`
    : phCard;

  const setline = [card.year, card.set, card.cardNumber ? "#" + card.cardNumber : "", card.variant]
    .filter(Boolean)
    .map(esc)
    .join(" · ");

  const gradeline = card.grade && card.grade.toLowerCase() !== "raw" ? ` <strong>${esc(card.grade)}</strong>` : "";

  const buyHref = esc(card.buyUrl || SITE.instagram);
  const buy = sold
    ? ""
    : `<div class="card-buy"><a class="btn ${card.buyUrl ? "btn-gold" : "btn-ghost"}" href="${buyHref}" target="_blank" rel="noopener">${buyLabel(card.buyUrl)}</a></div>`;

  return `
  <article class="card-tile${sold ? " is-sold" : ""}" data-sport="${esc(card.sport)}" data-status="${esc(card.status)}">
    <div class="card-media">${media}</div>
    <div class="card-body">
      <h3 class="card-player">${esc(card.player)}</h3>
      <p class="card-setline">${setline}${card.team ? " · " + esc(card.team) : ""}${gradeline}</p>
      ${sold ? "" : compStrip(card)}
      ${sold ? "" : sparkline(card)}
      <div class="card-meta">
        <span class="card-price">${money(card.price)}</span>
        ${chip}
      </div>
      ${buy}
    </div>
  </article>`;
}

/**
 * Render cards into a container.
 * opts: { featuredOnly, limit, sport ("all" ok), includeSold (default true) }
 */
async function renderCards(containerId, opts = {}) {
  const el = document.getElementById(containerId);
  if (!el) return;
  try {
    let cards = await loadCards();
    if (opts.featuredOnly) cards = cards.filter((c) => c.featured);
    if (opts.sport && opts.sport !== "all") cards = cards.filter((c) => c.sport === opts.sport);
    if (opts.includeSold === false) cards = cards.filter((c) => c.status !== "sold");
    // available first, then pending, then sold; cheap heat: featured first within groups
    const rank = { available: 0, pending: 1, sold: 2 };
    cards.sort((a, b) => rank[a.status] - rank[b.status] || (b.featured === true) - (a.featured === true));
    if (opts.limit) cards = cards.slice(0, opts.limit);
    el.innerHTML = cards.length
      ? cards.map(cardTile).join("")
      : '<p class="dim">Fresh inventory loading — check back soon or catch the next live rip.</p>';
    el.dispatchEvent(new CustomEvent("cards:rendered", { detail: { count: cards.length } }));
  } catch (err) {
    el.innerHTML = `<p class="dim">Couldn&rsquo;t load the wall — refresh the page, or <a href="${SITE.instagram}" target="_blank" rel="noopener">DM on Instagram</a> to see what&rsquo;s available.</p>`;
  }
}

/* ---------- Galleria rendering ---------- */

function galleryTile(item) {
  const platform =
    item.platform === "ebay" ? "eBay" : item.platform === "whatnot" ? "Whatnot" : "—";
  const phGal = `<div class="g-ph" role="img" aria-label="${esc(item.title)} — photo coming soon"><span>${esc(initials(item.title))}</span></div>`;
  const media = item.image
    ? `<img class="g-img" src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" onerror="this.outerHTML=this.dataset.ph" data-ph="${phGal.replace(/"/g, "&quot;")}">`
    : phGal;
  // No listing URL and no platform → keep the buyer on-site (the singles wall)
  // rather than implying an eBay/Whatnot listing that doesn't exist.
  let href, external;
  if (item.href) {
    href = item.href;
    external = true;
  } else if (item.platform === "whatnot" || item.platform === "ebay") {
    href = item.platform === "whatnot" ? SITE.whatnot : SITE.ebay;
    external = true;
  } else {
    href = "singles.html";
    external = false;
  }
  return `
  <a class="g-tile" href="${esc(href)}"${external ? ' target="_blank" rel="noopener"' : ""} data-platform="${esc(item.platform || "none")}">
    ${media}
    <div class="g-overlay">
      <span class="g-badge">${platform}</span>
      <span class="g-title">${esc(item.title)}</span>
      ${item.subtitle ? `<span class="g-sub">${esc(item.subtitle)}</span>` : ""}
    </div>
  </a>`;
}

async function renderGallery(containerId, opts = {}) {
  const el = document.getElementById(containerId);
  if (!el) return;
  try {
    const res = await fetch("data/gallery.json", { cache: "no-store" });
    if (!res.ok) throw new Error("Could not load gallery.json");
    let items = await res.json();
    if (opts.limit) items = items.slice(0, opts.limit);
    el.innerHTML = items.length
      ? items.map(galleryTile).join("")
      : `<div class="gallery-empty"><p><strong>The wall opens with the first pulls.</strong></p><p class="dim">Every hit ripped on stream and every card shot in-hand lands here — linked straight to its live listing. <a href="live.html">Watch the first rips</a> and help us christen it.</p></div>`;
    el.dispatchEvent(new CustomEvent("gallery:rendered", { detail: { count: items.length } }));
  } catch (err) {
    el.innerHTML = `<div class="gallery-empty"><p class="dim">Couldn&rsquo;t load the wall — refresh, or catch everything live on <a href="${SITE.whatnot}" target="_blank" rel="noopener">Whatnot</a>.</p></div>`;
  }
}

/* Current year in footer */
document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = new Date().getFullYear();
});
