/**
 * Nightly market refresh for data/cards.json.
 *
 * For every card that isn't sold, queries the eBay Browse API for the lowest
 * current fixed-price listing matching the card and stores it as:
 *   marketLow        (number)  — lowest current ask found
 *   marketLowUrl     (string)  — link to that listing
 *   marketCheckedAt  (string)  — ISO date of this check
 *
 * NOTE: this is the CURRENT MARKET LOW (active listings), not sold comps.
 * True sold-price data lives behind eBay's invite-only Marketplace Insights
 * API. The manually entered `comp` (last sold) stays the headline number on
 * the site; `marketLow` is the automated supplement.
 *
 * Requires repo secrets EBAY_CLIENT_ID and EBAY_CLIENT_SECRET (production
 * keyset from developer.ebay.com). Exits cleanly if they're absent so the
 * workflow stays green before keys are configured.
 */

import { readFileSync, writeFileSync } from "node:fs";

const CLIENT_ID = process.env.EBAY_CLIENT_ID;
const CLIENT_SECRET = process.env.EBAY_CLIENT_SECRET;
const CARDS_PATH = "data/cards.json";

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.log("EBAY_CLIENT_ID / EBAY_CLIENT_SECRET not set — skipping market refresh.");
  console.log("Add production keys from developer.ebay.com as repo secrets to activate.");
  process.exit(0);
}

const cards = JSON.parse(readFileSync(CARDS_PATH, "utf8"));
if (!Array.isArray(cards) || cards.length === 0) {
  console.log("No cards in inventory — nothing to refresh.");
  process.exit(0);
}

async function getToken() {
  const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization:
        "Basic " + Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64"),
    },
    body: "grant_type=client_credentials&scope=" +
      encodeURIComponent("https://api.ebay.com/oauth/api_scope"),
  });
  if (!res.ok) throw new Error(`OAuth failed: ${res.status} ${await res.text()}`);
  return (await res.json()).access_token;
}

async function marketLow(token, card) {
  const q = [card.year, card.set, card.player, card.cardNumber, card.variant]
    .filter(Boolean)
    .join(" ");
  const url =
    "https://api.ebay.com/buy/browse/v1/item_summary/search?" +
    new URLSearchParams({
      q,
      limit: "10",
      sort: "price",
      filter: "buyingOptions:{FIXED_PRICE},priceCurrency:USD",
    });
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
    },
  });
  if (!res.ok) {
    console.warn(`  search failed for "${q}": ${res.status}`);
    return null;
  }
  const data = await res.json();
  const items = (data.itemSummaries || []).filter(
    (i) => i.price && i.price.currency === "USD"
  );
  if (!items.length) return null;
  const cheapest = items[0];
  return {
    price: Math.round(parseFloat(cheapest.price.value) * 100) / 100,
    url: cheapest.itemWebUrl,
  };
}

const token = await getToken();
const today = new Date().toISOString().slice(0, 10);
let changed = 0;

for (const card of cards) {
  if (card.status === "sold") continue;
  try {
    const low = await marketLow(token, card);
    if (low) {
      // only touch the file when the market actually moved — keeps the nightly
      // commit (and Pages redeploy) from firing on identical data
      if (card.marketLow !== low.price || card.marketLowUrl !== low.url) {
        card.marketLow = low.price;
        card.marketLowUrl = low.url;
        card.marketCheckedAt = today;
        // accumulate the ask track for the detail-modal price chart
        if (!Array.isArray(card.marketHistory)) card.marketHistory = [];
        const last = card.marketHistory[card.marketHistory.length - 1];
        if (!last || last.d !== today) card.marketHistory.push({ d: today, p: low.price });
        else last.p = low.price;
        if (card.marketHistory.length > 90) card.marketHistory.splice(0, card.marketHistory.length - 90);
        changed++;
      }
      console.log(`  ${card.player} ${card.year} ${card.set}: market low $${low.price}`);
    } else {
      console.log(`  ${card.player} ${card.year} ${card.set}: no match found`);
    }
  } catch (err) {
    console.warn(`  ${card.player}: ${err.message}`);
  }
  await new Promise((r) => setTimeout(r, 500)); // gentle on rate limits
}

if (changed > 0) writeFileSync(CARDS_PATH, JSON.stringify(cards, null, 2) + "\n");
console.log(`Done — ${changed} card(s) updated.`);
