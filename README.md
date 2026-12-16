# NexaTag Mega Dashboard

![Version](https://img.shields.io/badge/version-4.0-2456a6)
![License: MIT](https://img.shields.io/badge/license-MIT-green)
![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Web-555555)

A real-time control panel for **$NEXA** (@NexaMoney · CoinGecko `nexacoin`) that brings together market data, liquidity, chain activity, mining, development, community, and multi-agent analysis in a single fast, responsive interface.

Market and chain data work without API keys. AI, voice, and automation features are optional and configured locally.

## 📸 Preview

| Live Market, Order-Book Converter & Chart | 6-Agent AI Council & Multi-Timeframe Signals |
| :---: | :---: |
| ![NexaTag Live Market Dashboard](docs/screenshots/desktop-mercado.png) | ![NexaTag AI Council Analysis](docs/screenshots/desktop-indicadores.png) |

*Real-time $NEXA market terminal (100 ms MEXC WebSocket, Rostrum chain feed, and order-book impact converter) alongside the 6-voice AI Council synthesis view.*

## Contents

- [Screenshots](#screenshots)
- [Highlights](#highlights)
- [Quick start](#quick-start)
- [Sharing access](#sharing-access)
- [Features by category](#features-by-category)
- [Desktop and mobile experience](#desktop-and-mobile-experience)
- [Architecture and structure](#architecture-and-structure)
- [Configuration and security](#configuration-and-security)
- [Development verification](#development-verification)
- [Troubleshooting](#troubleshooting)
- [Data sources](#data-sources)
- [License and disclaimer](#license-and-disclaimer)

## Screenshots

| Desktop: Expert Analysis | Mobile: Live market |
|---|---|
| <img src="docs/screenshots/desktop-indicadores.png" alt="Desktop view of Expert Analysis with the AI Council" width="100%"> | <img src="docs/screenshots/mobile-mercado.png" alt="Mobile market view with the fixed bottom category bar" width="100%"> |

<p align="center">
  <strong>Mobile: all categories grouped by topic</strong><br>
  <img src="docs/screenshots/mobile-categorias.png" alt="Mobile sheet showing all categories grouped by topic" width="360">
</p>

> On mobile, the **“☰ Categories”** button is first on the left and opens the full grouped category panel.

## Highlights

- **Live price and charts:** MEXC WebSocket at 100 ms, TradingView Pro, and the built-in “NexaTag Milestones & Candles” mode with project milestones.
- **Market signals:** explosive indicators, unified radar, order book, whales, DEX/CEX flows, and a fragility index.
- **Full Nexa network coverage:** live explorer via Rostrum, vaults and unlocks, rich list, personal address watchlist, mining, and issuance.
- **Expert Analysis:** six-voice AI Council, the Oracle, multi-timeframe matrix, and prediction history benchmarked against the real price.
- **Project and community:** GitLab activity, forums, news, YouTube, and social media with periodic checks.
- **Alerts and daily routine:** Telegram, Discord, and WhatsApp connections, hourly summaries, and a daily routine with analysis, artwork, and audio.
- **Responsive design:** segmented desktop sidebar and fixed bottom bar with a grouped category sheet on mobile.
- **Local privacy:** credentials and memory stay in `data_nexatag/`, excluded from the repository via `.gitignore`.

## Quick start

### Requirements

- Windows 10/11.
- Python 3.11 or later.
- A modern browser with Internet access.
- Optional: Node.js, only for syntax checks during development.
- Optional: `cloudflared`, only for sharing the full version through a tunnel.

### Recommended option: full local server

1. Clone or download the repository.
2. Double-click `ABRIR-DASHBOARD.bat`.
3. The launcher restarts any previous process on port `8765`, starts `server.py`, and opens the dashboard at `http://127.0.0.1:8765/index.html`.

The server listens only on `127.0.0.1`. In addition to serving the interface, it acts as a local proxy and enables AI features, memory, voice, the development tracker, and the daily routine.

Quick health check:

```powershell
Invoke-RestMethod http://127.0.0.1:8765/api/health
```

Expected response:

```json
{"ok": true, "proxy": true, "version": "4.0"}
```

### Manual start

```powershell
python server.py
```

Then open `http://127.0.0.1:8765/index.html`.

### Frontend only

You can also open `index.html` directly. In that mode, charts, public WebSockets, and several direct sources still work, but the local proxy, AI Council with your own keys, server memory, neural voice, and daily routine are unavailable.

## Sharing access

### Fixed public link

- **GitHub Pages:** <https://goanarchy.github.io/NEXA-Mega-Dashboard/>
- Stable URL with no installation required for the public version.
- Direct mode: live market, chain, indicators, and social data.
- Without a local server, it does not include personal keys, shared memory, or the daily routine.

### Full link via Cloudflare Tunnel

1. Double-click `COMPARTIR-DASHBOARD.bat`.
2. Copy the generated `https://….trycloudflare.com` URL.
3. Send the link only to people you trust.

This mode runs the server on your PC and keeps the proxy, AI, voice, memory, and daily routine available. The URL changes on every run, your computer must stay on, and the link must not be published. To close access, stop `cloudflared` or restart the dashboard with `ABRIR-DASHBOARD.bat`.

## Features by category

### Market and signals

| Category | Contents |
|---|---|
| **Market & Chart** | Tick-by-tick price, 1 h–1 Y changes, market cap, FDV, supply, ATH/ATL, NEXA ⇄ USD converter with order-book impact, TradingView `MEXC:NEXAUSDT`, Milestones & Candles mode, and a private position calculator. |
| **Live Explosive Indicators** | Early-explosion thermometer from 0–100, live tracking of P2ST contracts and HODL Vaults via Rostrum WSS, and a second-by-second radar for transfers, swaps, anomalies, whales, GitLab, and forum activity. |
| **Indicators & AI Council** | **Expert Analysis** with the AI Council, the Oracle, the Multi-Timeframe Matrix, and prediction history; below it, a 12-indicator technical suite and a chart with price, EMA, Bollinger Bands, and SuperTrend. |

#### Expert Analysis

Includes:

- A six-member AI Council with historical memory.
- The Oracle, providing the final synthesis after the six voices.
- Short-, medium-, and long-term signals.
- Seven-day prediction with spoken readback.
- Prediction history versus the real price, with scoring and a tracking curve.

The technical suite includes TTM Squeeze, CVD, SuperTrend, ADX, StochRSI, RSI and divergences, Z-Score/RVOL, OBV, MACD, Bollinger %B, ATR %, and VWAP.

### Liquidity and risk

| Category | Contents |
|---|---|
| **Order Book & Whales** | MEXC depth, slippage calculator, aggressor tape, exchange comparator, and live CEX flows from labeled wallets. |
| **Fragility** | A 0–100 index combining spread, ±2% depth, turnover, days to rotate 1% of supply, and estimated slippage for reference trade sizes. |

### Nexa network

| Category | Contents |
|---|---|
| **Chain & Vaults** | Height, difficulty, hashrate, and chainwork; recent blocks, HODL Vault unlocks, live rich list, and a personal address watchlist. |
| **Mining & Issuance** | Block reward read from the coinbase, daily issuance, mining pressure versus volume, hashrate/difficulty, recent pools, and halving eras. |
| **Events & Countdowns** | Verified history and upcoming milestones with live countdowns: roadmap, on-chain unlocks, and findings from the server’s daily research. |

### Project, community, and alerts

| Category | Contents |
|---|---|
| **Social Media** | Official YouTube, Google News, the Discourse forum, public Telegram/Reddit, and CoinGecko/CMC sentiment. |
| **Live Development** | Activity from the `nexa/*`, `wallywallet/*`, and VotePeer repositories on GitLab, with hourly checks and alerts for new commits or releases. |
| **Group & Alerts** | Centralized Telegram, Discord, and WhatsApp configuration; price rules, hourly summaries, daily routine, and source status. |
| **Step-by-Step Guide** | Interactive wizard for getting familiar with the main sections. |

## Desktop and mobile experience

### Desktop

The side panel is segmented into five groups:

1. Market and signals.
2. Liquidity and risk.
3. Nexa network.
4. Project and community.
5. Alerts and help.

### Mobile

- Fixed, always-visible bottom bar: **Categories · Market · Explosive · Indicators · Chain**.
- The “☰ Categories” button is first, on the left.
- Bottom sheet with all eleven categories grouped, a short description, and the active state highlighted.
- Top pill showing the current category.
- Switching categories scrolls back to the top so context is never lost.
- Direct hash links, for example `#view-cadena` or `#view-indicadores`.
- Tables with their own scroll areas, single-column forms, and enlarged touch targets.

## Architecture and structure

```text
MEXC · Rostrum · CoinGecko/CMC · GitLab · Forum · RSS
                         │
              ┌──────────▼──────────┐
              │      server.py       │
              │ Local proxy · AI ·   │
              │ Memory · TTS ·       │
              │ 24/7 watchers        │
              └──────────┬──────────┘
                         │
              ┌──────────▼──────────┐
              │    Browser / UI      │
              │ Market · Chain ·     │
              │ Analysis · Alerts    │
              └─────────────────────┘
```

```text
.
├── index.html                 Main interface and all views
├── css/
│   └── styles.css             Visual theme and responsive design
├── js/
│   ├── app.js                 Market, charts, indicators, and AI Council
│   ├── livechain.js           Rostrum WSS, radar, and contract tracking
│   ├── config.js              Verified data, contracts, and official links
│   └── bg-worker.js           Worker that keeps background scanning alive
├── assets/avatars/            AI Council and Oracle avatars
├── docs/screenshots/          Screenshots used in this documentation
├── server.py                  Local server, proxy, AI, TTS, and scheduled tasks
├── daily_engine.py            Daily routine: analysis, artwork, and audio
├── ABRIR-DASHBOARD.bat        Recommended local launcher
├── COMPARTIR-DASHBOARD.bat    Cloudflare Tunnel launcher
├── COMPARTIR.ps1              Tunnel configuration logic
├── push_to_github.bat         GitHub publishing helper
└── data_nexatag/              Local data and credentials (not versioned)
```

## Configuration and security

- AI keys and messaging tokens are stored only in `data_nexatag/` on your machine.
- The `data_nexatag/` folder is excluded by `.gitignore`; even so, it must never be shared or shown in screenshots.
- The local server listens on `127.0.0.1:8765` and accepts only the exact authorized origin when the tunnel is enabled.
- Secrets are displayed masked in the interface.
- The public GitHub Pages link does not use your server or your credentials.
- The Cloudflare link is temporary and must be treated as private.

## Development verification

### Python

```powershell
python -m py_compile server.py daily_engine.py
```

### JavaScript

```powershell
node --check js/app.js
node --check js/livechain.js
node --check js/config.js
node --check js/bg-worker.js
```

### Local server

```powershell
Invoke-RestMethod http://127.0.0.1:8765/api/health
```

It should respond with `"ok": true` and `"version": "4.0"`.

## Troubleshooting

| Problem | Recommended action |
|---|---|
| Port 8765 is already in use | Close the previous dashboard or run `ABRIR-DASHBOARD.bat` again, which restarts the server. |
| The page opens without the proxy | Open it from `http://127.0.0.1:8765`, not as a standalone local file. |
| The AI Council does not respond | Configure an optional key in the interface and check the provider connection. |
| Neural voice makes no sound | Check the server status and the `/api/health` endpoint. |
| The tunnel does not generate a link | Install `cloudflared` and run `COMPARTIR-DASHBOARD.bat` again. |
| A category opens halfway down the page | It should scroll to the top automatically; reload and make sure you are using the latest version. |

## Data sources

- **Market:** MEXC Spot/WebSocket, CoinGecko, and CoinMarketCap.
- **Chain and contracts:** Rostrum WSS and the Nexa protocol.
- **Charts:** TradingView and Lightweight Charts.
- **Development:** GitLab.
- **Community and news:** Discourse forum, Google News, YouTube RSS, and public Telegram and Reddit.
- **AI and voice:** optional providers configured locally by the user.

## License and disclaimer

Distributed under the [MIT](LICENSE) license.

This is not financial advice or a price guarantee. Automated analysis can contain errors and should be checked against primary sources before making any decision.
