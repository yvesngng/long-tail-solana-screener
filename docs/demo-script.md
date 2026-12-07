# Demo video script (draft, ≤3 min) — Long Tail trading-track submission

Target length: ~2 min 30 s. Voiceover in English with on-screen dashboard
footage; no wallet, no transactions — read-only screener throughout.

## 0:00–0:20 — The problem
- "Solana moves fast. Trending lists show what's pumping, not what's worth
  watching."
- Cut: GeckoTerminal trending list vs. our ranked board.

## 0:20–1:00 — What the screener does
- "This screener scores every trending Solana pool 0–100 on three things:
  liquidity depth (40), real 24h trading activity (35), momentum (25)."
- Show: `node src/screener.mjs` running; `out/pools.json` + `out/decision-log.json`
  written; top of the Dec 7 board (jellyjelly / SOL, 92, Watch).

## 1:00–1:40 — Why the decision log matters
- "Every pool gets a verdict — Watch ≥70, Monitor 45–69, Skip below — and a
  one-line reason. Pools younger than 24h are capped at Monitor, however hot
  they look."
- Show: a capped pool on the board (Dec 7 run: Blip / WBTC, 84 points but
  Monitor — pool only 13.7h old, +706.5% in 24h); a thin-liquidity high-momentum pool that
  does not top the board.

## 1:40–2:10 — The dashboard
- "The static dashboard rebuilds from each run — same scores, same reasons,
  auditable."
- Show: `dashboard/index.html` — 20-pool table, score breakdown, CoinGecko
  attribution ("Data provided by CoinGecko").

## 2:10–2:30 — Data sources and close
- "Data: CoinGecko on-chain APIs, network=solana. Public GeckoTerminal
  endpoint today; keyed CoinGecko on-chain endpoint when the Analyst key
  arrives — the switch is one environment variable, `COINGECKO_API_KEY`."
- Close on repo URL: github.com/yvesngng/long-tail-solana-screener

## Shots still needed
- Screen recording of a fresh `node src/screener.mjs` run + dashboard scroll
  (2–4 stills from this can double as the README screenshots/GIFs).
- Live demo link: publish `dashboard/` (e.g. GitHub Pages from the repo) and
  paste the URL into the README + submission form.
