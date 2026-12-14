/* NexaTag — datos semilla verificados el 12-dic-2026 contra fuentes oficiales.
   Si una API en vivo falla (CORS/red), la UI muestra estos valores etiquetados como SNAPSHOT. */
window.NEXA_CONFIG = {
  coinId: "nexacoin",
  symbol: "NEXA",
  name: "Nexa",
  logo: "https://coin-images.coingecko.com/coins/images/28729/large/nexa_logo_200x200.png?1727102165",
  explorer: "https://explorer.nexa.org",
  links: {
    coingecko: "https://www.coingecko.com/en/coins/nexa",
    website: "https://www.nexa.org",
    news: "https://www.nexa.org/news",
    forum: "https://forum.nexa.org",
    explorer: "https://explorer.nexa.org",
    testnetExplorer: "https://testnet-explorer.nexa.org",
    twitter: "https://x.com/NexaMoney",
    twitterSearch: "https://twitter.com/search?q=$NEXA",
    twitterHashtag: "https://twitter.com/hashtag/NEXA",
    telegram: "https://t.me/nexacoin",
    discord: "https://discord.gg/2yQNsZV6EJ",
    tiktok: "https://www.tiktok.com/@nexacoin",
    instagram: "https://instagram.com/nexacoin",
    youtube: "https://www.youtube.com/@nexacoin",
    gitlabGroup: "https://gitlab.com/nexa",
    nodeRepo: "https://gitlab.com/nexa/nexa",
    explorerRepo: "https://gitlab.com/nexa/explorer",
    specRepo: "https://gitlab.com/nexa/specification",
    spec: "https://spec.nexa.org/",
    build: "https://build.nexa.org/developer-tools/libraries/",
    debugger: "https://debug.nexa.org/",
    download: "https://www.nexa.org/download",
    wallets: "https://www.nexa.org/wallets",
    buy: "https://www.nexa.org/buy",
    roadmap: "https://www.nexa.org/roadmap",
    whitepaper: "https://www.nexa.org/whitepaper",
    linktree: "https://linktr.ee/nexacoin"
  },
  /* Snapshot CoinGecko + MEXC, 12-dic-2026 ~21:35 UTC */
  marketSnapshot: {
    price: 0.0000003814,
    priceChangePct24h: -4.43,
    changes: { "1h": 0.1, "24h": -4.43, "7d": 5.41, "14d": 1.55, "30d": -31.03, "1y": -34.11 },
    marketCap: 4311166,
    fdv: 4311231,
    volume24hUsd: 65546,
    volume24hNexa: 151413695301,
    high24h: 0.000000401417,
    low24h: 0.000000379849,
    circulatingSupply: 11303310000000,
    totalSupply: 11303480000000,
    maxSupply: 21000000000000,
    rank: 1545,
    ath: 0.0000418,
    athDate: "2023-04-02",
    atl: 0.000000340217,
    atlDate: "2026-11-28",
    watchlistUsers: 22805,
    sentimentUp: 100,
    bidQty: 23705804,
    askQty: 55280270,
    snapshotAt: "2026-12-12T21:35Z"
  },
  tickersSnapshot: [
    { exchange: "MEXC", pair: "NEXA/USDT", price: 0.0000003814, spreadPct: 0.21, depthUpUsd: 214.16, depthDownUsd: 3142.22, volUsd: 57653, volPct: 87.96, url: "https://www.mexc.com/exchange/NEXA_USDT" },
    { exchange: "BingX", pair: "NEXA/USDT", price: 0.0000003844, spreadPct: 0.62, depthUpUsd: 677.22, depthDownUsd: 2092.74, volUsd: 3963.53, volPct: 6.05, url: "https://bingx.com/en/spot/NEXAUSDT" },
    { exchange: "Nonkyc.io", pair: "NEXA/USDT", price: 0.0000003796, spreadPct: 0.50, depthUpUsd: 0.62, depthDownUsd: 0.62, volUsd: 3450.36, volPct: 5.26, url: "https://nonkyc.io/market/NEXA_USDT" },
    { exchange: "Biconomy.com", pair: "NEXA/USDT", price: 0.0000003880, spreadPct: 0.52, depthUpUsd: 4245.19, depthDownUsd: 4498.64, volUsd: 472.06, volPct: 0.72, url: "https://www.biconomy.com/exchange/NEXA_USDT" },
    { exchange: "SafeTrade", pair: "NEXA/USDT", price: 0.0000003900, spreadPct: 23.53, depthUpUsd: 0, depthDownUsd: 0, volUsd: 7.49, volPct: 0.01, url: "https://safetrade.com/exchange/NEXA-USDT" }
  ],
  /* Snapshot explorador oficial (HTML server-rendered), 12-dic-2026 21:34 UTC */
  chainSnapshot: {
    height: 1210772,
    hashrate7d: "1.3 TH/s",
    hashrateChange: "-7%",
    difficulty: "35.47×10³",
    totalTxs: 4148348,
    txs24h: 3365,
    tps24h: 0.038,
    chainWork: "779.07×10¹⁸",
    dataSize: "7.29 GB",
    utxoSet: "5.96 M / 458.04 MB",
    vaults: 1752,
    vaultTvlNexa: "116.91B NEX",
    vaultTvlUsd: "$44.59K",
    qcChainScore: 51.9,
    qcAddressesResilient: 87.1,
    at: "2026-12-12T21:34Z",
    blocks: [
      { height: 1210772, time: "21:34", age: "3m", miner: "nexapool.io", txs: 1, volumeNexa: 5000000 },
      { height: 1210771, time: "21:34", age: "3m", miner: "m2pool.com", txs: 1, volumeNexa: 5000000 },
      { height: 1210770, time: "21:32", age: "4m", miner: "m2pool.com", txs: 1, volumeNexa: 5000000 },
      { height: 1210769, time: "21:32", age: "5m", miner: "m2pool.com", txs: 1, volumeNexa: 5000000 },
      { height: 1210768, time: "21:31", age: "5m", miner: "m2pool.com", txs: 1, volumeNexa: 5000000 },
      { height: 1210767, time: "21:31", age: "6m", miner: "m2pool.com", txs: 1, volumeNexa: 5000000 },
      { height: 1210766, time: "21:27", age: "10m", miner: "nexapool.io", txs: 1, volumeNexa: 5000000 },
      { height: 1210765, time: "21:26", age: "10m", miner: "m2pool.com", txs: 1, volumeNexa: 5000000 }
    ],
    unlocks: [
      { address: "nexa:nqcsq9zxrtf9pqwtqyvaqdpctlc4fjxn444a6as5942hs0ef9fyaluyt723mu3902dw64tv4q0s8jyspdqfk35g2qa", block: 1210848, eta: "2h 32m*", amountNexa: 20 },
      { address: "nexa:nqcsq9zxrtf9pqwtqyvaqdpctlc4fjxn444a6as5ygz9dcu8lz4w3w4zylsuls68re0m2eceq0s8jyspdyr39n85wa", block: 1210848, eta: "2h 32m*", amountNexa: 20 },
      { address: "nexa:nqcsq9zxrtf9pqwtqyvaqdpctlc4fjxn444a6as57tcvuk75l46kc3zk02hpz640c2cra6awq0shjyspdv4mvrng09", block: 1210849, eta: "2h 34m*", amountNexa: 20 },
      { address: "nexa:nqcsq9zxrtf9pqwtqyvaqdpctlc4fjxn444a6as5r4umemyr6fdmatf3u4wdhdjvtm8euuypq0shjyspdg9wt85wa", block: 1210849, eta: "2h 34m*", amountNexa: 20 },
      { address: "nexa:nqcqq9zxrtf9pqwtqyvaqdpctlc4fjxn444a6as52shsn00wvkwgw304uc4r0mpc7xs384rhqdu85yjnc2frnpcn", block: 1211000, eta: "7h 36m*", amountNexa: 485000 }
    ],
    tokens: [
      { name: "Tap!", symbol: "TAPLT", transfers: 82220, holders: 16, supply: "1,000,000,000,000", id: "nexa:tzzah23xq7qvnqzkxpnv890vmgg5v59fwkdtnuvjyvf523tm5uqqqj7gg9tqt" },
      { name: "Kibble", symbol: "KIBL", transfers: 69014, holders: 865, supply: "997,854,100", id: "nexa:tpjkhlhuazsgskkt5hyqn3d0e7l6vfvfg97cf42pprntks4x7vqqqcavzypmt" },
      { name: "Piccolo", symbol: "PIC", transfers: 13524, holders: 146, supply: "1,000,000,000", id: "nexa:trrflfj3gpretu8raf8gplfzz997mu04dc6zw3w5sm9agw92jyqqqyva95nvh" },
      { name: "Ava's Cash", symbol: "AVAS", transfers: 11545, holders: 3401, supply: "21,000,000", id: "nexa:tptlgmqhvmwqppajq7kduxenwt5ljzcccln8ysn9wdzde540vcqqqcra40x0x" },
      { name: "AGNAR", symbol: "AGNAR", transfers: 5518, holders: 764, supply: "20,000,000", id: "nexa:tzjntmuvat5px5fp44auwpcjuqk4dkxz5wtysal4e3wmmut08yqqqy2ltpmwz" },
      { name: "MONEXY", symbol: "MONEXY", transfers: 1439, holders: 870, supply: "220,000,000,000,000", id: "nexa:tqmqcs4yy6u4d65ye28hj3lyjakucwr0cncm9ezncjru0c0r5cqqqud0ywq2j" }
    ]
  },
  /* Release oficial del nodo (GitLab), verificado 12-dic-2026 */
  release: {
    name: "Nexa 2.2.0.1",
    tag: "nexa2.2.0.1",
    releasedAt: "2026-11-23T17:02:11Z",
    notesUrl: "https://gitlab.com/nexa/nexa/-/blob/dev/doc/release-notes/2.2.0.1.md",
    winUrl: "https://www.bitcoinunlimited.info/nexa/2.2.0.1/nexa-2.2.0.1-win64-setup.exe",
    linuxUrl: "https://www.bitcoinunlimited.info/nexa/2.2.0.1/nexa-2.2.0.1-linux64.tar.gz",
    signers: [
      { name: "Andrew Stone", address: "nexa:qzcpwq9az3z0d7sa5yt8rt3nluqf2ykcmvjqrrr8p9" },
      { name: "Greg Griffith", address: "nexa:qrq39j2w5n325w4es9r4wyd0ha0cengs25jgs7seru" },
      { name: "Andrea Suisani", address: "nexa:qqcqkcl4ual6kst84xn3kvnvxhjpn93z9q8st0zgfg" }
    ]
  },
  reposFallback: [
    { name: "nexa / nexa", desc: "Nodo completo, minero y wallet (Linux/Windows/macOS). Rama por defecto: dev", stars: 20, forks: 32, updated: "2026-12-12", url: "https://gitlab.com/nexa/nexa" },
    { name: "nexa / explorer", desc: "Explorador de bloques Nexa (open-source, self-hostable). v1.1.0", stars: 6, forks: 12, updated: "2026-12-10", url: "https://gitlab.com/nexa/explorer" },
    { name: "nexa / libnexa-ts", desc: "Librería TypeScript para wallets, webs y apps sobre Nexa", stars: 0, forks: 4, updated: "2026-12-11", url: "https://gitlab.com/nexa/libnexa-ts" },
    { name: "nexa / libNexaKotlin", desc: "Librería multiplataforma Kotlin (Android/iOS/desktop)", stars: 4, forks: 10, updated: "2026-12-12", url: "https://gitlab.com/nexa/libnexakotlin" },
    { name: "nexa / libnexaapp", desc: "Cliente/servidor para conectar apps con Wally Wallet", stars: 2, forks: 5, updated: "2026-12-09", url: "https://gitlab.com/nexa/libnexaapp" },
    { name: "nexa / specification", desc: "Especificación de protocolos y consenso Nexa", stars: 2, forks: 10, updated: "2026-12-09", url: "https://gitlab.com/nexa/specification" },
    { name: "nexa / build-on-nexa", desc: "Ejemplos y recursos para construir sobre Nexa", stars: 1, forks: 4, updated: "2026-12-09", url: "https://gitlab.com/nexa/build-on-nexa" },
    { name: "nexa / tools / nexa-token-cli", desc: "CLI oficial para tokens nativos Nexa", stars: 1, forks: 4, updated: "2026-12-09", url: "https://gitlab.com/nexa/tools/nexa-token-cli" }
  ],
  newsFallback: [
    { title: "Nexa Latest Developments: Proof of Progress", date: "2026-12-11T20:00:01Z", url: "https://forum.nexa.org/t/nexa-latest-developments-proof-of-progress/1802", tags: ["roadmap", "proof-of-progress"], views: 50, excerpt: "La hoja de ruta de marzo llegó a diciembre con 5 ítems completados, la mayoría dentro de Build On Nexa." },
    { title: "Libnexa-Python 0.1.0: Open for Developers", date: "2026-12-09T20:00:01Z", url: "https://forum.nexa.org/t/libnexa-python-0-1-0-open-for-developers/1801", tags: ["news", "python"], views: 49, excerpt: "Primera release de la librería Python de Nexa para desarrolladores." },
    { title: "NexScript Merkle Proofs: A List in One Hash", date: "2026-12-07T20:00:12Z", url: "https://forum.nexa.org/t/nexscript-merkle-proofs-a-list-in-one-hash/1800", tags: ["nexscript", "merkle-proofs"], views: 45, excerpt: "NexScript 2.0.0 introdujo loops, multisig y Merkle proofs a los contratos inteligentes." },
    { title: "NexScript Playground: A Step Ahead", date: "2026-12-03T20:00:05Z", url: "https://forum.nexa.org/t/nexscript-playground-a-step-ahead/1798", tags: ["nexscript", "playground"], views: 71, excerpt: "El playground sumó un depurador paso a paso para transacciones avanzadas." },
    { title: "Nexa Monthly Newsletter November 2026: The Full Stack", date: "2026-12-01T20:00:02Z", url: "https://forum.nexa.org/t/nexa-monthly-newsletter-november-2026-the-full-stack/1795", tags: ["news", "newsletter"], views: 77, excerpt: "Rostrum 15.0.0, VotePeer 1.2 y el nuevo Explorador, entre los lanzamientos de noviembre." },
    { title: "Nexa Full-Node 2.2.0.1: Network Layer Reinforced", date: "2026-11-23T20:00:06Z", url: "https://forum.nexa.org/t/nexa-full-node-2-2-0-1-network-layer-reinforced/1788", tags: ["news", "full-node-qt"], views: 94, excerpt: "La capa de red del nodo v2.2.0.1 reforzada tras tests rigurosos." },
    { title: "Nexa MCP: AI Agents on the Blockchain", date: "2026-11-11T20:00:00Z", url: "https://forum.nexa.org/t/nexa-mcp-ai-agents-on-the-blockchain/1781", tags: ["ai-agents", "mcp"], views: 133, excerpt: "Servidor MCP oficial: agentes IA que leen la cadena y envían/reciben NEXA." },
    { title: "Nexa Explorer 1.1.0: A New Design", date: "2026-11-13T20:00:07Z", url: "https://forum.nexa.org/t/nexa-explorer-1-1-0-a-new-design/1782", tags: ["news", "explorer"], views: 129, excerpt: "Nuevo diseño del explorador oficial con herramientas de red y QC resilience." }
  ],
  /* Rostrum oficial (Electrum Server) — WebSocket público abierto.
     Puertos Nexa mainnet: WSS 20004 · WS 20003 · SSL 20002 · TCP 20001 (docs Rostrum). */
  rostrum: ["wss://electrum.nexa.org:20004", "wss://rostrum.nexa.org:20004"],
  rostrumHttp: "https://electrum.nexa.org:21001",
  /* Plantillas NexScript (contratos) monitoreadas en vivo vía blockchain.script.list_template.
     - Nebula DEX: contrato de venta de NFT del ejemplo oficial de la especificación (12 scripts).
     - 00b219…: plantilla personalizada con 31 scripts UTXO activos en cadena. */
  templates: [
    { hash: "92f19350444fcfc584b30b03c6780926b4d6ce48", name: "Nebula DEX · Venta de NFT", desc: "Contrato de venta atómica NFT ⇄ NEXA (P2ST spec oficial).", kind: "DEX / NFT" },
    { hash: "00b219395c6f7c6383176b3a8371c9c16accd38a", name: "Plantilla NexScript 00b219…", desc: "Contrato P2ST multi-script activo on-chain.", kind: "NexScript P2ST" },
    { hash: "nexa:nqcqq9zxrtf9pqwtqyvaqdpctlc4fjxn444a6as52shsn00wvkwgw304uc4r0mpc7xs384rhqdu85yjnc2frnpcn", name: "HODL Vault · Timelock 485K NEX (bloq 1,211,000)", desc: "Bóveda con desbloqueo programado por altura de bloque.", kind: "HODL Vault", isAddr: true },
    { hash: "nexa:nqcsq9zxrtf9pqwtqyvaqdpctlc4fjxn444a6as5942hs0ef9fyaluyt723mu3902dw64tv4q0s8jyspdqfk35g2qa", name: "HODL Vault · Bloque 1,210,848 (A)", desc: "Contrato timelock próximo a vencimiento.", kind: "HODL Vault", isAddr: true },
    { hash: "nexa:nqcsq9zxrtf9pqwtqyvaqdpctlc4fjxn444a6as5ygz9dcu8lz4w3w4zylsuls68re0m2eceq0s8jyspdyr39n85wa", name: "HODL Vault · Bloque 1,210,848 (B)", desc: "Contrato timelock próximo a vencimiento.", kind: "HODL Vault", isAddr: true },
    { hash: "nexa:nqtsq5g5t7zejr9zvsut586sjmm47weu4828de5tqgycpyj7", name: "Liquidez Exchanges / Rich #1 (1.56T NEX)", desc: "Dirección concentrada de exchanges (flujo entrada/salida).", kind: "Liquidez CEX", isAddr: true },
    { hash: "nexa:nqtsq5g55wfy26zm5r696xy8al4ypjeu8cn9q02v44lhqe43", name: "Ballena Top #2 (780B NEX)", desc: "Segundo mayor tenedor on-chain vigilado en vivo.", kind: "Ballena Top", isAddr: true },
    { hash: "nexa:nqtsq5g5scpg3nk8k630sqptewymd2em9m0lsclxswy7zwhh", name: "Ballena Top #3 (382B NEX)", desc: "Tercer mayor tenedor on-chain vigilado en vivo.", kind: "Ballena Top", isAddr: true }
  ],
  contractCatalog: [
    { name: "SimpleEscrow (OTC / P2P con árbitro)", url: "https://github.com/JasenkaJaganjac/nexScriptQuest/blob/main/escrow_agent.nex", desc: "Escrow buyer/seller/agent con deadline. Compila en debug.nexa.org para obtener su hash y pegarlo en el tracker." },
    { name: "TransferWithTimeout (NexScript oficial)", url: "https://gitlab.com/nexa/nexscript", desc: "Contrato timelock oficial: el receptor cobra firmando antes del bloque límite o el emisor recupera los fondos." },
    { name: "Mecenas / Pagos recurrentes", url: "https://gitlab.com/nexa/nexscript", desc: "Contrato de goteo periódico desde una bóveda NexScript." },
    { name: "HODL Vaults (Timelocks)", url: "https://explorer.nexa.org/hodl-vaults", desc: "Contratos de bloqueo hasta una altura de bloque futura; monitoreados también en la tabla de desbloqueos." }
  ],
  /* Hitos importantes de Nexa para marcar en el gráfico (fechas UTC verificadas contra
     CoinGecko/GitLab/foro). Solo se dibujan si caen dentro del rango de velas cargado;
     en temporalidad 1D (1000 velas) se ven los de 2026. */
  chartEvents: [
    { date: "2022-06-21", label: "🚀 Lanzamiento de Nexa", kind: "launch" },
    { date: "2023-03-06", label: "📊 Listado NEXA/USDT MEXC", kind: "launch" },
    { date: "2023-04-02", label: "📈 Máximo histórico ATH", kind: "ath" },
    { date: "2026-05-01", label: "⛏️ 1er Halving Nexa (5M NEX/bloq)", kind: "release" },
    { date: "2026-11-10", label: "🤖 Nexa MCP · Agentes IA", kind: "release" },
    { date: "2026-11-13", label: "🧭 Explorador 1.1.0", kind: "news" },
    { date: "2026-11-23", label: "🖥️ Nodo Nexa 2.2.0.1", kind: "release" },
    { date: "2026-11-27", label: "🧪 NexScript Playground+", kind: "news" },
    { date: "2026-11-28", label: "📉 Mínimo histórico ATL", kind: "atl" },
    { date: "2026-12-01", label: "📡 Rostrum 15.0.0 · Newsletter", kind: "news" },
    { date: "2026-12-06", label: "💰 Wally Enterprise & VotePeer", kind: "release" },
    { date: "2026-12-07", label: "⚙️ NexScript 2.0: Merkle proofs", kind: "release" },
    { date: "2026-12-09", label: "🐍 Libnexa Python 0.1.0 + Token CLI", kind: "release" },
    { date: "2026-12-11", label: "🗞️ Proof of Progress: 5 Hitos BON", kind: "news" }
  ],
  roadmapEvents: [
    { date: "2026-12-28", label: "🌪️ Hardfork 2 · Tailstorm (Roadmap fin 2026 est.)", kind: "futureRoadmap" },
    { date: "2027-01-20", label: "💱 Tokadex · DEX Nativo NexScript (Roadmap est.)", kind: "futureRoadmap" },
    { date: "2027-02-15", label: "🃏 Nexa Warriors · Juego NFT On-Chain (Roadmap est.)", kind: "futureRoadmap" },
    { date: "2027-03-30", label: "⚡ Blitz Acceleration · Pre-release FPGA (Roadmap)", kind: "futureRoadmap", longTerm: true },
    { date: "2027-04-30", label: "🎯 Mercado de Predicción Descentralizado (Roadmap)", kind: "futureRoadmap", longTerm: true },
    { date: "2027-05-30", label: "🛡️ Firmas Post-Cuánticas Falcon Testnet (Roadmap)", kind: "futureRoadmap", longTerm: true },
    { date: "2027-06-30", label: "💳 Cold Storage Hardware Wallet Nexa (Roadmap)", kind: "futureRoadmap", longTerm: true },
    { date: "2027-07-30", label: "🔧 Blitz Acceleration Comercial (Roadmap)", kind: "futureRoadmap", longTerm: true },
    { date: "2027-09-15", label: "₿ Wrapped BTC DeFi en Nexa (Roadmap)", kind: "futureRoadmap", longTerm: true },
    { date: "2027-11-30", label: "🚀 Hardfork 3 · Falcon Mainnet + UTXO Commitments (Roadmap est.)", kind: "futureRoadmap", longTerm: true }
  ],
  watchSeed: [
    { label: "Identidad firmante · Andrew Stone", address: "nexa:qzcpwq9az3z0d7sa5yt8rt3nluqf2ykcmvjqrrr8p9" },
    { label: "Identidad firmante · Greg Griffith", address: "nexa:qrq39j2w5n325w4es9r4wyd0ha0cengs25jgs7seru" },
    { label: "Identidad firmante · Andrea Suisani", address: "nexa:qqcqkcl4ual6kst84xn3kvnvxhjpn93z9q8st0zgfg" },
    { label: "HODL Vault · desbloqueo 485K NEX", address: "nexa:nqcqq9zxrtf9pqwtqyvaqdpctlc4fjxn444a6as52shsn00wvkwgw304uc4r0mpc7xs384rhqdu85yjnc2frnpcn" }
  ]
};
