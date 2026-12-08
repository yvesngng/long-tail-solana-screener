# Solana Pool Screener with Decision Log

Trading-track entry for the **Long Tail Hackathon** (Superteam × CoinGecko).
A screener for Solana token pools that ranks what is actually moving and writes
down *why* — every screened pool gets a score, a verdict, and a one-line reason,
so the decision log is auditable instead of a black box.

> Status (2026-12-08): public repo live, screener re-run 2026-12-08 with 20 pools
> (top SATINU / SOL, 87 — capped at Monitor, pool only 22.4h old; highest Watch
> ZEC / SOL, 83; 11 Watch / 9 Monitor). The free CoinGecko Analyst
> API key is still being applied for (form due 2026-12-12 23:59 UTC); until it
> arrives the screener reads Solana pool data from CoinGecko's public on-chain
> endpoint (GeckoTerminal), and switches to the keyed CoinGecko on-chain
> endpoints when `COINGECKO_API_KEY` is set. See
> [How CoinGecko API is used](#how-coingecko-api-is-used).

## What it does

1. Fetches trending Solana pools (price, liquidity, 24h volume, 24h price change,
   pool age, DEX).
2. Scores each pool on liquidity depth, real trading activity, and momentum —
   no score without all three, so a thin pool with one big print cannot top the board.
3. Writes `out/pools.json` (ranked board) and `out/decision-log.json`
   (one entry per pool: score breakdown + verdict + reason).
4. Serves a static dashboard from `dashboard/` (single self-contained file, rebuilt with `node scripts/build-dashboard.mjs` after each run).

## Screenshots

Dashboard from the 2026-12-07 run (20 pools, top jellyjelly / SOL, 92 — Watch;
Blip / WBTC, 84 but capped at Monitor, pool only 13.7h old). Data provided by
CoinGecko.

Live demo: https://yvesngng.github.io/long-tail-solana-screener/

![Dashboard — top of the board](docs/screenshots/dashboard-top.png)

![Dashboard — full 20-pool board with CoinGecko attribution](docs/screenshots/dashboard-full.png)

## Quick start

```bash
cp .env.example .env   # optional: add COINGECKO_API_KEY when the key arrives
node src/screener.mjs  # writes out/pools.json and out/decision-log.json
```

Requires Node 20+ (uses built-in `fetch`, no dependencies).

## How CoinGecko API is used

- **With a key** (`COINGECKO_API_KEY` set): `GET
  https://api.coingecko.com/api/v3/onchain/networks/solana/trending_pools`
  with the `x-cg-demo-api-key` header — the keyed CoinGecko on-chain endpoint
  for Solana pools, transactions, and OHLCV.
- **Without a key (dev fallback):** `GET
  https://api.geckoterminal.com/api/v2/networks/solana/trending_pools` —
  CoinGecko's public on-chain API for the same Solana pool data. Same fields,
  same scoring, lower rate limit.
- Pool detail (when built): `GET /api/v3/onchain/networks/solana/pools/{address}`
  and `GET /api/v3/onchain/networks/solana/pools/{address}/ohlcv/day`.
- All data displayed in the dashboard carries CoinGecko attribution
  ("Data provided by CoinGecko").

## How Solana is used

- The screener is Solana-only: `network=solana` on every on-chain call.
- Pools are Solana DEX liquidity pools (base token / SOL or base token / USDC),
  identified by their on-chain pool address.
- Scores use on-chain facts only: pool liquidity in USD, 24h on-chain volume,
  24h price change, and pool creation time (all from the Solana pool record).
- No wallet connection and no transactions: this is a read-only screener.

## Scoring (v0)

Each pool gets 0–100:

- Liquidity depth (0–40): `40 × min(1, log10(liquidity_usd) / 7)` — a $10M pool
  scores full marks; a $10k pool scores ~17.
- Trading activity (0–35): `35 × min(1, log10(volume_24h_usd) / 7)`.
- Momentum (0–25): 24h price change clamped to ±50%, mapped to 0–25
  (flat = 12.5, +50% = 25, −50% = 0).

Verdicts: ≥70 Watch, 45–69 Monitor, <45 Skip. A pool younger than 24h is
capped at Monitor — new pools have no track record to trust yet.

## Submission checklist

- [x] Public repo live ([yvesngng/long-tail-solana-screener](https://github.com/yvesngng/long-tail-solana-screener))
- [x] Screener + decision log run locally
- [ ] Free CoinGecko Analyst key (form due 2026-12-12 23:59 UTC)
- [ ] Keyed-endpoint run + README GIF (screenshots done, 2026-12-06 run)
- [x] Static dashboard (`dashboard/index.html`, rebuilt from the latest run)
- [x] Live demo link (GitHub Pages: https://yvesngng.github.io/long-tail-solana-screener/)
- [ ] ≤3 min demo video (visual draft v0 built 2026-12-07, captioned, no voiceover yet — see `docs/demo-script.md`)
- [ ] Submit by 2026-12-15 23:59 UTC (Beijing 2026-12-16 07:59)

## Attribution

Data provided by CoinGecko. Solana pool data via CoinGecko on-chain APIs.
