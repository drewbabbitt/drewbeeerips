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

/* Trend read on the sold-comp history: % move from first to latest point.
   Used as the tile's sales hook and echoed in the detail modal. */
function trend(card) {
  const h = card.history;
  if (!Array.isArray(h) || h.length < 2) return null;
  // no badge off stale data — if nothing sold in 3 weeks, say nothing
  const latest = +new Date(h[h.length - 1].d);
  if (Date.now() - latest > 21 * 864e5) return null;
  // judge the move over the last 30 days when enough points exist there
  const win = h.filter((pt) => latest - +new Date(pt.d) <= 30 * 864e5);
  const use = win.length >= 2 ? win : h;
  // median of the first/last 3 points — one fluke sale shouldn't set the badge
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const k = Math.min(3, Math.floor(use.length / 2)) || 1;
  const first = med(use.slice(0, k).map((p) => p.p));
  const last = med(use.slice(-k).map((p) => p.p));
  if (!first) return null;
  const pct = Math.round(((last - first) / first) * 100);
  if (pct > 75) return { cls: "trend-up", label: "▲ heating up fast" };
  if (pct >= 3) return { cls: "trend-up", label: `▲ trending up ${pct}%` };
  if (pct <= -3) return { cls: "trend-down", label: `▼ down ${-pct}% — buy the dip` };
  return { cls: "trend-flat", label: "→ holding steady" };
}

/* Tiny price-history sparkline (single series — purple line, gold end dot)
   plus the trend badge. Needs 2+ points.
   card.history = [{ d: "2026-06-01", p: 9.5 }, ...] oldest → newest (sold comps over time) */
function sparkline(card) {
  const h = card.history;
  if (!Array.isArray(h) || !h.length) return "";
  if (h.length === 1) {
    return `<div class="spark-row"><span class="spark-note dim">1 sale tracked (${money(h[0].p)}) — chart builds as sales land</span></div>`;
  }
  const W = 96, H = 26, PAD = 3;
  const prices = h.map((pt) => pt.p);
  const min = Math.min(...prices), max = Math.max(...prices);
  const span = max - min || 1;
  const x = (i) => PAD + (i * (W - PAD * 2)) / (h.length - 1);
  const y = (p) => (max === min ? H / 2 : H - PAD - ((p - min) / span) * (H - PAD * 2));
  const pts = prices.map((p, i) => `${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const last = prices[prices.length - 1];
  const t = trend(card);
  const title = esc(`Sold comps, ${h[0].d} to ${h[h.length - 1].d}: ${money(prices[0])} → ${money(last)} (low ${money(min)}, high ${money(max)})`);
  return `
    <div class="spark-row" title="${title}">
      <svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${title}">
        <polyline points="${pts}" fill="none" stroke="var(--purple-hot)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${x(h.length - 1).toFixed(1)}" cy="${y(last).toFixed(1)}" r="3" fill="var(--gold)"/>
      </svg>
      ${t ? `<span class="spark-note trend ${t.cls}">${t.label}</span>` : ""}
    </div>`;
}

/* ---------- Card detail modal + price history chart ---------- */

/* Chart series colors are contrast/CVD-validated against --bg-panel (#1E1430);
   they are darker steps of the brand hues on purpose — don't swap in --gold. */
const CHART = { sold: "#BB8400", ask: "#A855F7" };

const CARD_INDEX = {}; // id -> card, filled on render, read by the modal

function fmtDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${M[m - 1]} ${d}`;
}

/* Price-over-time chart. Series: sold comps (card.history) and the nightly
   market-low track (card.marketHistory). Handles 0, 1, or many points. */
function priceChart(card) {
  const series = [
    { key: "sold", name: "Sold comps", color: CHART.sold, pts: Array.isArray(card.history) ? card.history : [] },
    { key: "ask", name: "Market low ask", color: CHART.ask, pts: Array.isArray(card.marketHistory) ? card.marketHistory : [] },
  ].filter((s) => s.pts.length);
  if (!series.length) {
    return '<p class="chart-empty dim">No price history yet — tracking builds automatically with each nightly market refresh.</p>';
  }
  const all = series.flatMap((s) => s.pts);
  const dates = all.map((p) => +new Date(p.d));
  let d0 = Math.min(...dates), d1 = Math.max(...dates);
  if (d0 === d1) { d0 -= 7 * 864e5; d1 += 7 * 864e5; } // single day: pad a week each way
  const prices = all.map((p) => p.p);
  let p0 = Math.min(...prices), p1 = Math.max(...prices);
  const pad = Math.max((p1 - p0) * 0.25, p1 * 0.12, 0.25);
  p0 = Math.max(0, p0 - pad); p1 += pad;

  const W = 560, H = 220, L = 46, R = 104, T = 14, B = 30;
  const x = (t) => L + ((t - d0) / (d1 - d0)) * (W - L - R);
  const y = (p) => T + (1 - (p - p0) / (p1 - p0)) * (H - T - B);

  // ~4 nice y ticks
  const span = p1 - p0;
  const step = [0.25, 0.5, 1, 2, 5, 10, 25, 50].find((s) => span / s <= 4.5) || 100;
  const ticks = [];
  for (let v = Math.ceil(p0 / step) * step; v <= p1 + 1e-9; v += step) ticks.push(+v.toFixed(2));

  let g = "";
  for (const v of ticks) {
    g += `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="chart-grid"/>` +
         `<text x="${L - 8}" y="${(y(v) + 4).toFixed(1)}" class="chart-tick" text-anchor="end">${money(v)}</text>`;
  }
  const xt = d0 === d1 ? [d0] : [d0, (d0 + d1) / 2, d1];
  for (const t of xt) {
    g += `<text x="${x(t).toFixed(1)}" y="${H - 8}" class="chart-tick" text-anchor="middle">${fmtDate(new Date(t).toISOString().slice(0, 10))}</text>`;
  }
  for (const s of series) {
    const pts = [...s.pts].sort((a, b) => +new Date(a.d) - +new Date(b.d));
    if (pts.length > 1) {
      const path = pts.map((p) => `${x(+new Date(p.d)).toFixed(1)},${y(p.p).toFixed(1)}`).join(" ");
      g += `<polyline points="${path}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    for (const p of pts) {
      const cx = x(+new Date(p.d)).toFixed(1), cy = y(p.p).toFixed(1);
      g += `<circle cx="${cx}" cy="${cy}" r="4" fill="${s.color}" stroke="var(--bg-panel)" stroke-width="2"/>` +
           `<circle cx="${cx}" cy="${cy}" r="12" fill="transparent" class="chart-hit" data-tip="${esc(`${fmtDate(p.d)} · ${money(p.p)} · ${s.name}`)}"/>`;
    }
    const last = pts[pts.length - 1];
    g += `<text x="${(x(+new Date(last.d)) + 10).toFixed(1)}" y="${(y(last.p) + 4).toFixed(1)}" class="chart-endlabel">${money(last.p)} ${s.key === "sold" ? "sold" : "ask"}</text>`;
  }

  const legend = series.length > 1
    ? `<div class="chart-legend">${series.map((s) => `<span class="chart-legend-item"><span class="chart-swatch" style="background:${s.color}"></span>${s.name}</span>`).join("")}</div>`
    : `<p class="chart-solo dim">${series[0].name}</p>`;

  const rows = series.flatMap((s) =>
    [...s.pts].sort((a, b) => +new Date(a.d) - +new Date(b.d))
      .map((p) => `<tr><td>${esc(p.d)}</td><td>${money(p.p)}</td><td>${s.name}</td></tr>`)
  ).join("");

  return `
    ${legend}
    <div class="chart-wrap">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Price history for ${esc(card.player)}">${g}</svg>
      <div class="chart-tip" hidden></div>
    </div>
    <details class="chart-table">
      <summary>View as table</summary>
      <table><thead><tr><th>Date</th><th>Price</th><th>Series</th></tr></thead><tbody>${rows}</tbody></table>
    </details>`;
}

let modalOpener = null;

function closeCardModal() {
  const m = document.getElementById("card-modal");
  if (m) m.remove();
  document.body.classList.remove("modal-open");
  if (modalOpener) { modalOpener.focus(); modalOpener = null; }
}

function openCardModal(card, opener) {
  closeCardModal();
  modalOpener = opener || null;
  const sold = card.status === "sold";
  const setline = [card.year, card.set, card.cardNumber ? "#" + card.cardNumber : "", card.variant]
    .filter(Boolean).map(esc).join(" · ");
  const chip = sold ? '<span class="chip chip-sold">Sold</span>'
    : card.status === "pending" ? '<span class="chip chip-pending">Pending</span>'
    : '<span class="chip chip-available">Available</span>';
  const media = card.image
    ? `<img src="${esc(card.image)}" alt="${esc(`${card.year} ${card.set} ${card.player}`)} card">`
    : `<div class="card-placeholder"><span>${esc(initials(card.player))}</span></div>`;
  const buyHref = esc(card.buyUrl || SITE.instagram);
  const links = [];
  if (!sold) links.push(`<a class="btn ${card.buyUrl ? "btn-gold" : "btn-ghost"}" href="${buyHref}" target="_blank" rel="noopener">${buyLabel(card.buyUrl)}</a>`);
  if (card.compUrl) links.push(`<a class="btn btn-ghost" href="${esc(card.compUrl)}" target="_blank" rel="noopener">Sold comps ↗</a>`);
  if (card.marketLowUrl) links.push(`<a class="btn btn-ghost" href="${esc(card.marketLowUrl)}" target="_blank" rel="noopener">Cheapest listing ↗</a>`);

  const facts = [
    ["Team", card.team], ["Grade", card.grade || "Raw"],
    ["Last sold", typeof card.comp === "number" ? money(card.comp) : null],
    ["Market low", typeof card.marketLow === "number" ? money(card.marketLow) + (card.marketCheckedAt ? ` <span class="dim">(${esc(card.marketCheckedAt)})</span>` : "") : null],
  ].filter(([, v]) => v);

  const el = document.createElement("div");
  el.id = "card-modal";
  el.innerHTML = `
    <div class="modal-backdrop"></div>
    <div class="modal-panel" role="dialog" aria-modal="true" aria-label="${esc(card.player)} card details">
      <button type="button" class="modal-close" aria-label="Close">×</button>
      <div class="modal-grid">
        <div class="modal-media">${media}</div>
        <div class="modal-body">
          <h3 class="display modal-player">${esc(card.player)}</h3>
          <p class="card-setline">${setline}${card.team ? " · " + esc(card.team) : ""}</p>
          <div class="modal-pricerow"><span class="card-price">${money(card.price)}</span>${chip}${(() => { const t = trend(card); return t ? `<span class="trend ${t.cls}">${t.label}</span>` : ""; })()}</div>
          ${card.notes ? `<p class="modal-notes dim">${esc(card.notes)}</p>` : ""}
          <dl class="modal-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
          <div class="modal-links">${links.join("")}</div>
        </div>
      </div>
      <div class="modal-chart">
        <h4 class="modal-chart-title">Price history</h4>
        ${priceChart(card)}
      </div>
    </div>`;
  document.body.appendChild(el);
  document.body.classList.add("modal-open");
  el.querySelector(".modal-backdrop").addEventListener("click", closeCardModal);
  el.querySelector(".modal-close").addEventListener("click", closeCardModal);
  el.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCardModal(); });
  const tip = el.querySelector(".chart-tip");
  if (tip) {
    el.querySelectorAll(".chart-hit").forEach((c) => {
      c.addEventListener("mouseenter", () => {
        tip.textContent = c.dataset.tip;
        const wrap = c.closest(".chart-wrap").getBoundingClientRect();
        const dot = c.getBoundingClientRect();
        tip.hidden = false;
        tip.style.left = Math.min(dot.left - wrap.left + 14, wrap.width - 150) + "px";
        tip.style.top = (dot.top - wrap.top - 34) + "px";
      });
      c.addEventListener("mouseleave", () => { tip.hidden = true; });
    });
  }
  el.querySelector(".modal-close").focus();
}

/* Open the modal from a tile click/keypress (but never hijack real links) */
function wireTileModals(container) {
  container.addEventListener("click", (e) => {
    if (e.target.closest("a")) return;
    const tile = e.target.closest(".card-tile[data-card-id]");
    if (tile) openCardModal(CARD_INDEX[tile.dataset.cardId], tile);
  });
  container.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const tile = e.target.closest(".card-tile[data-card-id]");
    if (tile) { e.preventDefault(); openCardModal(CARD_INDEX[tile.dataset.cardId], tile); }
  });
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

  if (card.id) CARD_INDEX[card.id] = card;
  return `
  <article class="card-tile${sold ? " is-sold" : ""}" data-sport="${esc(card.sport)}" data-status="${esc(card.status)}"${card.id ? ` data-card-id="${esc(card.id)}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="${esc(card.player)} — details and price history"` : ""}>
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
    if (!el.dataset.modalWired) { wireTileModals(el); el.dataset.modalWired = "1"; }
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
