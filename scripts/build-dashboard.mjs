// Builds dashboard/index.html from out/pools.json (the latest screener run).
// The dashboard is a single self-contained file: the ranked board is embedded
// as JSON, so it works from any static host (incl. GitHub Pages) with no build
// step and no backend. Re-run after each `npm run screen` to refresh the data.
// Usage: node scripts/build-dashboard.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const board = JSON.parse(readFileSync(new URL("../out/pools.json", import.meta.url), "utf8"));
const dataJson = JSON.stringify(board, null, 2);

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Solana Pool Screener — Long Tail Hackathon</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #0d1117; color: #e6edf3; }
  header { padding: 28px 20px 8px; max-width: 1080px; margin: 0 auto; }
  h1 { font-size: 22px; margin: 0 0 6px; }
  p.sub { color: #8b949e; margin: 0 0 4px; font-size: 14px; }
  p.warn { color: #f0b429; font-size: 13px; margin: 10px 0 0; }
  .meta { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .chip { background: #161b22; border: 1px solid #30363d; border-radius: 999px; padding: 4px 12px; font-size: 13px; }
  .filters { max-width: 1080px; margin: 16px auto 0; padding: 0 20px; display: flex; gap: 8px; flex-wrap: wrap; }
  .filters button { background: #161b22; color: #e6edf3; border: 1px solid #30363d; border-radius: 8px; padding: 6px 14px; cursor: pointer; font-size: 13px; }
  .filters button.active { background: #1f6feb; border-color: #1f6feb; }
  main { max-width: 1080px; margin: 0 auto; padding: 12px 20px 32px; }
  table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  th, td { text-align: left; padding: 9px 8px; border-bottom: 1px solid #21262d; vertical-align: top; }
  th { color: #8b949e; font-weight: 600; white-space: nowrap; }
  td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  th.num { text-align: right; }
  .pill { display: inline-block; border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 600; }
  .Watch { background: #1a4d2e; color: #7ee2a8; }
  .Monitor { background: #4d3d1a; color: #f0c674; }
  .Skip { background: #3d2222; color: #f0887a; }
  .bar { display: inline-block; width: 90px; height: 8px; background: #21262d; border-radius: 4px; vertical-align: middle; margin-right: 6px; overflow: hidden; }
  .bar i { display: block; height: 100%; background: #1f6feb; }
  .reason { color: #8b949e; font-size: 12.5px; }
  .addr { color: #8b949e; font-size: 12px; font-family: ui-monospace, monospace; word-break: break-all; }
  footer { max-width: 1080px; margin: 0 auto; padding: 0 20px 28px; color: #8b949e; font-size: 12.5px; line-height: 1.6; }
  footer a { color: #58a6ff; }
</style>
</head>
<body>
<header>
  <h1>Solana Pool Screener</h1>
  <p class="sub">Trading-track entry for the Long Tail Hackathon (Superteam &times; CoinGecko). Ranks trending Solana pools and writes down <em>why</em> — every pool gets a score, a verdict and a one-line reason.</p>
  <p class="warn">A screening board, not a buy signal: top scores here are often thin-liquidity pools on a one-day +900% print.</p>
  <div class="meta" id="meta"></div>
</header>
<div class="filters" id="filters">
  <button data-f="All" class="active">All</button>
  <button data-f="Watch">Watch</button>
  <button data-f="Monitor">Monitor</button>
  <button data-f="Skip">Skip</button>
</div>
<main>
  <table>
    <thead><tr><th>#</th><th>Pool</th><th>DEX</th><th class="num">Score</th><th>Verdict</th><th class="num">Liquidity</th><th class="num">24h vol</th><th class="num">24h chg</th><th>Why (decision log)</th></tr></thead>
    <tbody id="rows"></tbody>
  </table>
</main>
<footer>
  <p>Method: score 0–100 = liquidity depth (40) + trading activity (35) + momentum (25). Verdicts: &ge;70 Watch, 45–69 Monitor, &lt;45 Skip. Pools younger than 24h are capped at Monitor. Data is Solana-only (<code>network=solana</code>).</p>
  <p>Data provided by CoinGecko. Source: <span id="src"></span> &middot; Generated <span id="gen"></span> &middot; <a href="https://github.com/yvesngng/long-tail-solana-screener">github.com/yvesngng/long-tail-solana-screener</a></p>
  <p>Reproduce it: <code>cp .env.example .env</code> (optional <code>COINGECKO_API_KEY</code>) then <code>node src/screener.mjs</code>, then <code>node scripts/build-dashboard.mjs</code>.</p>
</footer>
<script>
const BOARD = ${dataJson};
const fmt$ = (v) => "$" + Math.round(v).toLocaleString("en-US");
const fmtPct = (v) => (v >= 0 ? "+" : "") + v.toFixed(1) + "%";
document.getElementById("meta").innerHTML =
  "<span class='chip'>" + BOARD.count + " pools</span>" +
  "<span class='chip'>Watch " + BOARD.pools.filter(p => p.verdict === "Watch").length + "</span>" +
  "<span class='chip'>Monitor " + BOARD.pools.filter(p => p.verdict === "Monitor").length + "</span>" +
  "<span class='chip'>Skip " + BOARD.pools.filter(p => p.verdict === "Skip").length + "</span>" +
  "<span class='chip'>network: solana</span>";
document.getElementById("src").textContent = BOARD.source;
document.getElementById("gen").textContent = BOARD.generated_at;
function render(filter) {
  const rows = BOARD.pools.map((p, i) => ({ p, i })).filter(({ p }) => filter === "All" || p.verdict === filter);
  document.getElementById("rows").innerHTML = rows.map(({ p, i }) =>
    "<tr><td>" + (i + 1) + "</td>" +
    "<td><strong>" + p.pool + "</strong><br><span class='addr'>" + p.address.slice(0, 8) + "&hellip;" + p.address.slice(-4) + "</span></td>" +
    "<td>" + p.dex + "</td>" +
    "<td class='num'><span class='bar'><i style='width:" + p.score.total + "%'></i></span>" + p.score.total + "<br><span class='reason'>" + p.score.liquidity + "+" + p.score.activity + "+" + p.score.momentum + "</span></td>" +
    "<td><span class='pill " + p.verdict + "'>" + p.verdict + "</span></td>" +
    "<td class='num'>" + fmt$(p.liquidity_usd) + "</td>" +
    "<td class='num'>" + fmt$(p.volume_24h_usd) + "</td>" +
    "<td class='num'>" + fmtPct(p.change_24h_pct) + "</td>" +
    "<td class='reason'>" + p.reason + "</td></tr>"
  ).join("");
}
document.getElementById("filters").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  document.querySelectorAll("#filters button").forEach(x => x.classList.remove("active"));
  b.classList.add("active"); render(b.dataset.f);
});
render("All");
</script>
</body>
</html>
`;

mkdirSync(new URL("../dashboard/", import.meta.url).pathname, { recursive: true });
writeFileSync(new URL("../dashboard/index.html", import.meta.url), html);
console.log(`dashboard/index.html written from ${board.count} pools, generated ${board.generated_at}`);
