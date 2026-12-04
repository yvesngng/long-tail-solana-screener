// Solana pool screener with a decision log — Long Tail Hackathon, trading track.
// Data: CoinGecko on-chain APIs, network=solana.
//  - With COINGECKO_API_KEY: keyed endpoint api.coingecko.com/api/v3/onchain/...
//  - Without: public on-chain endpoint api.geckoterminal.com/api/v2/... (same data, lower limit).
// Read-only: no wallet, no transactions. Node 20+, no dependencies.
import { writeFileSync, mkdirSync } from "node:fs";

const OUT = new URL("../out/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const key = process.env.COINGECKO_API_KEY?.trim() || "";
const source = key
  ? { name: "coingecko-keyed", url: "https://api.coingecko.com/api/v3/onchain/networks/solana/trending_pools" }
  : { name: "geckoterminal-public", url: "https://api.geckoterminal.com/api/v2/networks/solana/trending_pools" };

const headers = key ? { "x-cg-demo-api-key": key, accept: "application/json" } : { accept: "application/json" };
const res = await fetch(source.url, { headers });
if (!res.ok) throw new Error(`fetch failed: ${res.status} ${res.statusText} (${source.name})`);
const { data } = await res.json();

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const logScore = (v, max) => (v > 0 ? clamp(Math.log10(v) / max, 0, 1) : 0);

function scorePool(item) {
  const a = item.attributes ?? {};
  const dex = item.relationships?.dex?.data?.id ?? "unknown";
  const liq = parseFloat(a.reserve_in_usd ?? 0);
  const vol = parseFloat(a.volume_usd?.h24 ?? 0);
  const chg = parseFloat(a.price_change_percentage?.h24 ?? 0);
  const liquidity = Math.round(40 * logScore(liq, 7));
  const activity = Math.round(35 * logScore(vol, 7));
  const momentum = Math.round(12.5 + clamp(chg, -50, 50) / 4);
  const total = liquidity + activity + momentum;
  const ageH = (Date.now() - new Date(a.pool_created_at).getTime()) / 3.6e6;
  let verdict = total >= 70 ? "Watch" : total >= 45 ? "Monitor" : "Skip";
  if (ageH < 24 && verdict === "Watch") verdict = "Monitor";
  const reason = [
    `liquidity $${Math.round(liq).toLocaleString()} (${liquidity}/40)`,
    `24h volume $${Math.round(vol).toLocaleString()} (${activity}/35)`,
    `24h ${chg >= 0 ? "+" : ""}${chg.toFixed(1)}% (${momentum}/25)`,
    ageH < 24 ? `pool only ${ageH.toFixed(1)}h old — capped at Monitor` : `pool ${Math.round(ageH / 24)}d old`,
  ].join("; ");
  return {
    pool: a.name, address: a.address, dex,
    price_usd: a.base_token_price_usd, fdv_usd: a.fdv_usd,
    liquidity_usd: liq, volume_24h_usd: vol, change_24h_pct: chg,
    pool_created_at: a.pool_created_at,
    score: { liquidity, activity, momentum, total },
    verdict, reason,
  };
}

const ranked = data.map(scorePool).sort((x, y) => y.score.total - x.score.total);
const stamp = new Date().toISOString();
const board = { generated_at: stamp, source: source.name, network: "solana", count: ranked.length, pools: ranked };
const log = {
  generated_at: stamp, source: source.name, network: "solana",
  method: "liquidity 40 + activity 35 + momentum 25; Watch>=70, Monitor>=45, else Skip; pools <24h capped at Monitor",
  decisions: ranked.map((p) => ({ pool: p.pool, address: p.address, score: p.score.total, verdict: p.verdict, reason: p.reason })),
};
writeFileSync(`${OUT}pools.json`, JSON.stringify(board, null, 2));
writeFileSync(`${OUT}decision-log.json`, JSON.stringify(log, null, 2));
console.log(`source=${source.name} pools=${ranked.length} top=${ranked[0]?.pool} (${ranked[0]?.score.total}) verdicts=${JSON.stringify(ranked.reduce((m, p) => ((m[p.verdict] = (m[p.verdict] || 0) + 1), m), {}))}`);
