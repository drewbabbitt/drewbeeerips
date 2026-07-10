/* DREWBEEE RIPS — shared site config + card rendering */

const SITE = {
  // TODO(Drew): confirm real handles/URLs — placeholders below.
  // NOTE: the same placeholder URLs are baked into the href attributes across all
  // five pages as no-JS fallbacks — update them there too when the real handles land.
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
  const res = await fetch("data/cards.json");
  if (!res.ok) throw new Error("Could not load cards.json");
  return res.json();
}

function money(n) {
  return "$" + (Number.isInteger(n) ? n : n.toFixed(2));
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

function cardTile(card) {
  const sold = card.status === "sold";
  const pending = card.status === "pending";
  const chip = sold
    ? '<span class="chip chip-sold">Sold</span>'
    : pending
      ? '<span class="chip chip-pending">Pending</span>'
      : '<span class="chip chip-available">Available</span>';

  const media = card.image
    ? `<img src="${card.image}" alt="${card.year} ${card.set} ${card.player} card" loading="lazy">`
    : `<div class="card-placeholder" role="img" aria-label="${card.player} card — photo coming soon"><span>${initials(card.player)}</span></div>`;

  const setline = [card.year, card.set, card.cardNumber ? "#" + card.cardNumber : "", card.variant]
    .filter(Boolean)
    .join(" · ");

  const gradeline = card.grade && card.grade.toLowerCase() !== "raw" ? ` <strong>${card.grade}</strong>` : "";

  const buyHref = card.buyUrl || SITE.instagram;
  const buy = sold
    ? ""
    : `<div class="card-buy"><a class="btn ${card.buyUrl ? "btn-gold" : "btn-ghost"}" href="${buyHref}" target="_blank" rel="noopener">${buyLabel(card.buyUrl)}</a></div>`;

  return `
  <article class="card-tile${sold ? " is-sold" : ""}" data-sport="${card.sport}" data-status="${card.status}">
    <div class="card-media">${media}</div>
    <div class="card-body">
      <h3 class="card-player">${card.player}</h3>
      <p class="card-setline">${setline}${card.team ? " · " + card.team : ""}${gradeline}</p>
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

/* Current year in footer */
document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = new Date().getFullYear();
});
