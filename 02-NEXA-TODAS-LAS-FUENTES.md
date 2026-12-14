# $NEXA — Todas las fuentes investigadas (verificado 12‑dic‑2026)

> Token correcto: CoinGecko id **`nexacoin`** (símbolo `NEXA`, rank ~1545 al verificar).
> No confundir con `nexa‑3` (“NexA”), `nexa‑2` (`NXA`) ni `nexai` (`NEX`, NexAI).

## 1. Identidad del activo

| Campo | Dato |
|---|---|
| Nombre / símbolo | Nexa / NEXA |
| Tipo | L1 PoW **UTXO** con tokens nativos y contratos NexScript (no es ERC‑20/EVM) |
| Equipo | Bitcoin Unlimited (veteranos de Bitcoin Cash) |
| Launch | 21‑jun‑2022 (fair launch) |
| Supply máx. | 21,000,000,000,000 (21T, ~140 años de emisión) |
| Circulante al verificar | ~11.303T (53.8% del máx.) |
| Precio snapshot | $0.0000003814 · MCap ~$4.319M · Vol 24h ~$65.7K |
| ATH / ATL | $0.00004180 (02‑abr‑2023) / $0.0000003402 (28‑nov‑2026) |
| Tecnologías | Graphene (propagación IBLT, ~99.6% menos tráfico), DS‑Proof (tx instantáneas sin confirmación), DAG híbrido con sub‑bloques, hardware acceleration, firmas post‑cuánticas en desarrollo |

## 2. APIs en vivo usadas en el dashboard (gratis, sin key)

| Fuente | Endpoint | Alimenta |
|---|---|---|
| MEXC Spot | `api.mexc.com/api/v3/ticker/24hr?symbol=NEXAUSDT` | Precio, cambio 24h, volumen, bid/ask |
| MEXC Spot | `api.mexc.com/api/v3/klines?symbol=NEXAUSDT&interval=60m&limit=500` | Velas 1m/5m/15m/60m/4h/1d e indicadores |
| MEXC Spot | `api.mexc.com/api/v3/trades?symbol=NEXAUSDT&limit=50` | Radar de ballenas (tape, agresor BID/ASK) |
| MEXC Spot | `api.mexc.com/api/v3/depth?symbol=NEXAUSDT&limit=20` | Libro e imbalance |
| CoinGecko | `/coins/markets?ids=nexacoin&price_change_percentage=1h,24h,7d,14d,30d,1y` | MCap, FDV, rank, supply, ATH/ATL, cambios |
| CoinGecko | `/coins/nexacoin/tickers?depth=true` | Exchanges, spread, volumen %, profundidad ±2% |
| CoinGecko | `/coins/nexacoin/market_chart?days=7` | Respaldo de velas si MEXC falla |
| Foro Discourse | `forum.nexa.org/latest.json` | Noticias oficiales en vivo (título, tags, autor, visitas, portada) |
| GitLab | `gitlab.com/api/v4/groups/nexa/projects` | Repos del grupo oficial con estrellas/forks |
| GitLab | `gitlab.com/api/v4/projects/36494453/releases` | Última release del nodo y su fecha |
| Rostrum (Electrum) | `wss://electrum.nexa.org:20004` (respaldo `wss://rostrum.nexa.org:20004`) | **Cadena en vivo**: `headers.subscribe`, `block.get` parseado en el navegador, `script.list_template`, `scripthash.subscribe/get_balance`, `transaction.get(txid,true)` solo para txs marcadas |

Todos respondieron **HTTP 200** en las pruebas del 12‑dic‑2026.

## 3. Sitios oficiales y de producto

- Web: https://www.nexa.org · Noticias: /news · Roadmap: /roadmap · Whitepaper: /whitepaper
- Descargas del nodo: https://www.nexa.org/download · Wallets: /wallets · Comprar: /buy
- Especificación: https://spec.nexa.org · Devs/librerías: https://build.nexa.org/developer-tools/libraries/
- NexScript Debugger/Playground: https://debug.nexa.org
- Linktree oficial: https://linktr.ee/nexacoin

## 3b. Rostrum oficial + contratos / OTC en vivo (agregado tras estudiar spec y foro)

- Rostrum 15.x público (sin key): WSS 20004 · WS 20003 · SSL 20002 · TCP 20001 · HTTP 21000 · HTTPS 21001. Docs: https://nexa.gitlab.io/rostrum/ports/ y /protocol/methods/
- Métodos verificados en vivo: `server.version/features`, `blockchain.headers.subscribe/tip`, `blockchain.block.header_verbose/get` (cabecera de 196 **o** 200 bytes según edición del bloque: `original` vs `2027-pre`; el parser prueba ambos y valida consumo exacto), `blockchain.transaction.get(id,true)`, `id_from_pos`, `address.get_scripthash`, `scripthash.get_balance/listunspent/get_history/subscribe`, `script.list/list_template`, `token.address.get_balance`. `mempool.count` devuelve siempre 0 en este servidor (limitación honesta, indicada en la UI).
- Formato tx (spec oficial `docs/transactions/1transaction.md`): input [tipo, outpoint=SHA256(tx.idem,idx), scriptSig, seq, monto 8B LE] · output [tipo 0 legacy/1 plantilla, valor 8B LE, lockingScript] · 1 NEXA = 100 satoshis (coinbase 500,000,416 sats ≈ 5,000,004.16 NEXA).
- Locking script P2ST: [grupo?] [cantidad grupo?] [plantilla: 0x51 = tipo 1 P2PKH o hash160/256 personalizada] [hash args ocultos?] [args visibles]. Los tokens son grupos UTXO nativos.
- Plantillas monitoreadas: Nebula DEX venta NFT `92f19350444fcfc584b30b03c6780926b4d6ce48` (12 scripts) y personalizada `00b219395c6f7c6383176b3a8371c9c16accd38a` (31 scripts). El usuario puede agregar cualquier hash (40/64 hex) desde el Radar; se guarda en localStorage.
- OTC/P2P real en Nexa: **Wally P2P Offers** (foro topic 1726) = swaps atómicos de 1 tx por QR/enlace, sin contrato ni libro público → se detectan por heurística (tx con entrega de token + pago NEXA). **SimpleEscrow** comunitario (github JasenkaJaganjac/nexScriptQuest): su hash depende del bytecode compilado; se compila en debug.nexa.org y se pega en el Radar. Ejemplos oficiales: `hodl_vault`, `mecenas`, `mecenas_locktime`, `p2pk`, `transfer_with_timeout` (repo nexa/nexscript). OTC institucional: OSL Pay (foro topic 673). Venues de compra: MEXC, BingX, CoinEx, Nonkyc.io, Biconomy.com (nexa.org/buy).

## 4. Explorador oficial (sin API pública en vivo → snapshot etiquetado)

https://explorer.nexa.org — secciones enlazadas desde el dashboard:

`/blocks` · `/unconfirmed-tx` (mempool) · `/tokens` · `/nfts` · `/rich-list` · `/hodl-vaults` ·
`/qc-resilience` · `/peers` · `/node-status` · `/tx-stats` · `/block-stats` · `/block-analysis` ·
`/difficulty-history` · `/txpool-summary` · `/mining-summary` · `/fun` (Nexa Fun) · `/decoder`
Direcciones: `/address/nexa:…` · Bloques: `/block/<altura>` · Testnet: https://testnet-explorer.nexa.org

Snapshot verificado (12‑dic‑2026 21:34 UTC, altura 1,210,772): hashrate 7d 1.3 TH/s (−7%),
dificultad 35.47×10³, 4,148,348 tx totales (3,365/24h), 1,752 HODL Vaults con 116.91B NEX
(~$44.59K), UTXO set 5.96M, QC score 51.9 (87.1% direcciones resilientes), mineros
`nexapool.io` y `m2pool.com`. Rich list: la #1 (13.85%) es el bucket “excluido” de wallets
de exchanges; la #2 concentra 6.90% (780B NEX).

## 5. Mercados (CoinGecko tickers)

| Exchange | Par | Vol. aprox. | Nota |
|---|---|---|---|
| MEXC | NEXA/USDT | ~88% | Par principal; profundidad ±2% muy delgada (~$214 ↑ / $3,142 ↓) |
| BingX | NEXA/USDT | ~6% | Spread ~0.62% |
| Nonkyc.io | NEXA/USDT | ~5% | Spread ~0.50% |
| Biconomy.com | NEXA/USDT | ~0.7% | Spread ~0.52% |
| SafeTrade | NEXA/USDT | ~0.01% | Spread ~23.5% (evitar para cotizar) |

## 6. Código y releases (GitLab · grupo `nexa`)

Última release verificada: **Nexa 2.2.0.1** (tag `nexa2.2.0.1`, 23‑nov‑2026, rama `dev`).
Descargas: `bitcoinunlimited.info/nexa/2.2.0.1/` (win64‑setup.exe, linux64.tar.gz, macOS, arm).
Firmantes on‑chain de releases: Andrew Stone, Greg Griffith, Andrea Suisani.

Repos principales del grupo (el dashboard los lee en vivo):
`nexa/nexa` (nodo/minero/wallet) · `nexa/explorer` (explorador v1.1.0) · `nexa/nexscript`
(lenguaje de contratos) · `nexa/specification` · `nexa/libnexa-ts` · `nexa/wallet-sdk-ts` ·
`nexa/libNexaKotlin` · `nexa/libnexaapp` (Wally Wallet) · `nexa/rostrum` (Electrum server Rust) ·
`nexa/build-on-nexa` (ejemplos) · `nexa/docker-nexa` · `nexa/tools/nexa-token-cli` (CLI de tokens).
Librería Python: libnexa‑python 0.1.0 (anunciada en el foro, 09‑dic‑2026).

## 7. Contratos inteligentes en Nexa (esto es clave)

Nexa **no** usa EVM: no existe un contrato ERC‑20 de NEXA ni direcciones `0x…`.
El modelo es **UTXO + NexScript**:

- Cada salida lleva un **script**; los “contratos” son scripts UTXO verificables en el explorador/decoder.
- **Tokens nativos UTXO**: emisión/transferencia a nivel de protocolo, ID propio `nexa:t…`
  (ej. TAPLT, KIBL, PIC, AVAS, AGNAR, MONEXY según el Token Tracker).
- **HODL Vaults**: timelocks por bloque; al llegar la altura, los fondos se liberan
  (el dashboard lista los próximos desbloqueos desde el snapshot).
- **NexScript 2.0**: loops, multisig y Merkle proofs; playground/depurador en debug.nexa.org.
- **DS‑Proof**: prueba de gasto sin esperar confirmaciones (pagos instantáneos).

## 8. Comunidad y quién habla de $NEXA

| Canal | Enlace |
|---|---|
| X oficial | https://x.com/NexaMoney (@NexaMoney, ~32.8K seguidores) |
| Buscar $NEXA en X | https://twitter.com/search?q=$NEXA |
| Hashtag | https://twitter.com/hashtag/NEXA |
| Telegram | https://t.me/nexacoin |
| Discord | https://discord.gg/2yQNsZV6EJ |
| YouTube / TikTok / Instagram | @nexacoin en las tres |
| Foro oficial | https://forum.nexa.org (JSON en vivo ya integrado) |

Nota: los posts de X exigen sesión; el dashboard enlaza directo a la búsqueda pública
`$NEXA` y al hashtag para ver la conversación en tiempo real.

## 9. Limitaciones honestas

- El explorador oficial no expone una API pública en vivo utilizable desde el navegador:
  la sección Cadena usa **snapshot verificado y etiquetado** con enlaces profundos.
- MEXC/CoinGecko pueden aplicar límites o bloquear según IP/CORS: ante cualquier fallo,
  la UI cae a snapshot y lo dice en la pestaña “Fuentes en vivo”.
- Ballenas on‑chain reales (UTXO): la rich list y los desbloqueos de vaults dan la foto;
  el radar en vivo de operaciones grandes usa el tape de MEXC (donde está ~88% del volumen).
