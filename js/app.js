/* NexaTag v4 · Motor en vivo $NEXA: Sidebar Tabs + TradingView Pro + Lightweight Hitos + MEXC WS 100ms + 12 Indicadores + MTF + Las Voces de la IA + Sociales + WhatsApp Auto */
(function () {
  "use strict";
  var CFG = window.NEXA_CONFIG;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  /* Enlaces remotos: SOLO http/https (bloquea javascript:/data: en hrefs de datos externos). */
  function safeUrl(u) { try { var x = new URL(String(u == null ? "" : u), window.location.href); return (x.protocol === "http:" || x.protocol === "https:") ? x.href : "#"; } catch (e) { return "#"; } }
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn("NexaTag safe:", e && e.message); } }

  /* ============ formato ============ */
  function fmtPrice(p) {
    if (p == null || isNaN(p)) return "—";
    if (p >= 1) return "$" + p.toLocaleString("en-US", { maximumFractionDigits: 2 });
    return "$" + p.toFixed(10).replace(/0+$/, "").replace(/\.$/, ".0");
  }
  function fmtUsd(v) {
    if (v == null || isNaN(v)) return "—";
    var a = Math.abs(v), suf = "";
    if (a >= 1e9) { v /= 1e9; suf = "B"; } else if (a >= 1e6) { v /= 1e6; suf = "M"; } else if (a >= 1e3) { v /= 1e3; suf = "K"; }
    return "$" + v.toFixed(a >= 100 ? 1 : 2) + suf;
  }
  function fmtCompact(v) {
    if (v == null || isNaN(v)) return "—";
    var a = Math.abs(v), suf = "";
    if (a >= 1e12) { v /= 1e12; suf = "T"; } else if (a >= 1e9) { v /= 1e9; suf = "B"; } else if (a >= 1e6) { v /= 1e6; suf = "M"; } else if (a >= 1e3) { v /= 1e3; suf = "K"; }
    return v.toFixed(2) + suf;
  }
  function fmtPct(v) { if (v == null || isNaN(v)) return "—"; return (v > 0 ? "+" : "") + v.toFixed(2) + "%"; }
  function fmtInt(v) { return v == null || isNaN(v) ? "—" : Math.round(v).toLocaleString("en-US"); }
  function fmtTime(ts) { try { return new Date(ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" }); } catch (e) { return ""; } }
  function fmtDate(ts) { try { return new Date(ts).toLocaleString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
  function fmtDateTime(ts) { try { return new Date(ts).toLocaleString("es-ES", { day: "2-digit", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }); } catch (e) { return ""; } }
  function parseDec(val) {
    var clean = String(val || "").replace(/,/g, "").replace(/\s+/g, "").trim();
    if (!clean) return NaN;
    var n = parseFloat(clean);
    return isFinite(n) ? n : NaN;
  }

  /* ============ estado ============ */
  var snap = CFG.marketSnapshot;
  var state = {
    price: snap.price, chg24: snap.priceChangePct24h, tf: "60m", tfLabel: "1H",
    chartMode: "lw", proxyOk: false,
    candles: [], candleCache: {}, ind: null, mtfSummary: [], mexcOk: false, cgOk: false,
    market: {
      changes: Object.assign({}, snap.changes), marketCap: snap.marketCap, fdv: snap.fdv,
      volume24hUsd: snap.volume24hUsd, volume24hNexa: snap.volume24hNexa,
      circulatingSupply: snap.circulatingSupply, maxSupply: snap.maxSupply, rank: snap.rank,
      ath: snap.ath, athDate: snap.athDate, atl: snap.atl, atlDate: snap.atlDate, high24h: snap.high24h, low24h: snap.low24h
    },
    bid: null, ask: null, depthBids: [], depthAsks: [],
    tickers: CFG.tickersSnapshot.slice(),
    rawTrades: [], tradeKeys: {}, tradesLoaded: false,
    chartRefs: null, needFit: true, signalSeen: {}, anomSeen: {}, echartsCache: {}, lastEdited: "usd", prevPrice: snap.price,
    wsReadyTf: null, tvLastTf: null,
    socialData: { youtube: [], googleNews: [], cmc: {}, coingeckoSocial: {} },
    forumItems: CFG.newsFallback.slice(),
    devItems: []
  };

  var SOURCES = [
    { k: "mexc", name: "MEXC Spot · WS 100ms + Proxy REST", what: "Velas, ticker, deals 100ms, bookTicker y profundidad en vivo", st: "snapshot", at: null },
    { k: "rostrum", name: "Rostrum oficial (electrum.nexa.org WSS)", what: "Bloques, dificultad/hashrate, contratos P2ST, swaps OTC, vaults y rich list", st: "snapshot", at: null },
    { k: "cg", name: "CoinGecko & CoinMarketCap", what: "Market cap, rank, cambios 1h–1y, tickers y sentimiento", st: "snapshot", at: null },
    { k: "forum", name: "Foro oficial forum.nexa.org + Sociales", what: "Discourse JSON, YouTube @nexacoin RSS y Google News $NEXA", st: "snapshot", at: null },
    { k: "git", name: "GitLab API v4 · grupo nexa", what: "Repos, commits/actividad reciente y releases del nodo", st: "snapshot", at: null },
    { k: "proxy", name: "Servidor local server.py (127.0.0.1:8765)", what: "Proxy anti-CORS, sociales RSS, memoria IA y vigilante WhatsApp 24/7", st: "snapshot", at: null }
  ];
  function setSource(k, ok, at) {
    for (var i = 0; i < SOURCES.length; i++) { if (SOURCES[i].k === k) { SOURCES[i].st = ok ? "live" : "snapshot"; SOURCES[i].at = at || Date.now(); } }
    renderSources();
  }
  window.NEXA_setSource = setSource;
  function renderSources() {
    var map = { mexc: ["dotMexc", "stMexc", "MEXC"], rostrum: ["dotRostrum", "stRostrum", "Rostrum"], cg: ["dotCg", "stCg", "CG/CMC"], forum: ["dotForum", "stForum", "Foro/Soc"], git: ["dotGit", "stGit", "GitLab"], proxy: ["dotProxy", "stProxy", "Proxy"] };
    SOURCES.forEach(function (s) {
      var m = map[s.k]; if (!m) return;
      var dot = $(m[0]), txt = $(m[1]); if (!dot || !txt) return;
      dot.className = "dot " + (s.st === "live" ? "ok" : "bad");
      txt.textContent = s.k === "proxy" ? (s.st === "live" ? "Proxy · ACTIVO" : "Modo directo") : (m[2] + (s.st === "live" ? " · " + fmtTime(s.at) : " · SNAPSHOT"));
    });
    var tb = $("sourcesBody"); if (!tb) return;
    tb.innerHTML = SOURCES.map(function (s) {
      return "<tr><td><b>" + esc(s.name) + "</b></td><td class='small'>" + esc(s.what) + "</td><td>" +
        (s.st === "live" ? "<span class='up'>● EN VIVO</span>" : "<span style='color:var(--amber)'>● SNAPSHOT</span>") +
        "</td><td class='mono small'>" + (s.at ? fmtTime(s.at) : "semilla") + "</td></tr>";
    }).join("");
  }

  /* ============ fetch inteligente ============ */
  function fetchJson(url, ms, useProxy) {
    var finalUrl = (useProxy && state.proxyOk) ? ("/api/proxy?url=" + encodeURIComponent(url)) : url;
    return new Promise(function (resolve, reject) {
      var ctrl = new AbortController();
      var t = setTimeout(function () { ctrl.abort(); reject(new Error("timeout")); }, ms || 9000);
      fetch(finalUrl, { signal: ctrl.signal, headers: { "Accept": "application/json" } })
        .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(resolve).catch(function (e) { clearTimeout(t); reject(e); });
    });
  }
  function checkProxyHealth() {
    if (typeof location === "undefined" || location.protocol === "file:") return Promise.resolve(false);
    return fetch("/api/health").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      state.proxyOk = !!(j && j.ok && j.proxy);
      setSource("proxy", state.proxyOk);
      return state.proxyOk;
    }).catch(function () { state.proxyOk = false; setSource("proxy", false); return false; });
  }

  /* ============ Navegación por categorías (sidebar PC + barra inferior móvil + hoja) ============ */
  var VIEW_META = {
    mercado:    { icon: "📊", label: "Mercado y gráfico" },
    explosivos: { icon: "🔥", label: "Explosivos en vivo" },
    indicadores:{ icon: "📈", label: "Indicadores y Consejo IA" },
    liquidez:   { icon: "📖", label: "Libro y ballenas" },
    fragilidad: { icon: "🧪", label: "Fragilidad" },
    cadena:     { icon: "⛓️", label: "Cadena y vaults" },
    mineria:    { icon: "⛏️", label: "Minería y emisión" },
    eventos:    { icon: "📅", label: "Eventos y cuentas atrás" },
    social:     { icon: "🌐", label: "Redes sociales" },
    desarrollo: { icon: "🛠️", label: "Desarrollo en vivo" },
    alertas:    { icon: "💬", label: "Grupo y alertas" }
  };
  var PRIMARY_VIEWS = ["mercado", "explosivos", "indicadores", "cadena"];
  function closeCatSheet() {
    var bd = $("catSheetBackdrop"); if (!bd) return;
    bd.classList.remove("open");
    document.body.style.overflow = "";
    var ob = $("openCatSheetBtn");
    if (ob) {
      var actBtn = document.querySelector("[data-view].active");
      var curView = actBtn ? actBtn.getAttribute("data-view") : null;
      ob.classList.toggle("active", !!curView && PRIMARY_VIEWS.indexOf(curView) === -1);
    }
  }
  function openCatSheet() {
    var bd = $("catSheetBackdrop"); if (!bd) return;
    bd.classList.add("open");
    document.body.style.overflow = "hidden";
    var ob = $("openCatSheetBtn"); if (ob) ob.classList.add("active");
    var act = bd.querySelector(".cat-row.active") || bd.querySelector(".cat-row");
    safe(function () { if (act) act.scrollIntoView({ block: "center" }); });
  }
  function switchView(view) {
    if (!VIEW_META[view]) view = "mercado";
    /* Sincronizar TODOS los controles de categoría: sidebar, barra inferior y hoja */
    document.querySelectorAll("[data-view]").forEach(function (b) {
      var on = b.getAttribute("data-view") === view;
      b.classList.toggle("active", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    var moreBtn = $("openCatSheetBtn");
    if (moreBtn) moreBtn.classList.toggle("active", PRIMARY_VIEWS.indexOf(view) === -1);
    var catPill = $("currentCatPill");
    if (catPill) catPill.textContent = VIEW_META[view].icon + " " + VIEW_META[view].label;
    closeCatSheet();
    document.querySelectorAll(".view-pane").forEach(function (p) { p.classList.toggle("active", p.id === "view-" + view); });
    /* Al cambiar de categoría se vuelve arriba: nunca quedarse a mitad de la pantalla anterior */
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { try { window.scrollTo(0, 0); } catch (e2) { } }
    try { history.replaceState(null, "", "#view-" + view); } catch (e) { }
    requestAnimationFrame(function () {
      /* Solo redimensionar gráficos de la categoría visible (rápido en móvil) */
      Object.keys(state.echartsCache).forEach(function (k) {
        try {
          var inst = state.echartsCache[k];
          var dom = inst && inst.getDom ? inst.getDom() : null;
          var pane = dom && dom.closest ? dom.closest(".view-pane") : null;
          if (!pane || pane.id === "view-" + view) inst.resize();
        } catch (e) { }
      });
      if (view === "mercado") {
        if (state.chartMode === "tv") initTradingViewWidget(state.tf);
        else if (state.chartRefs && state.chartRefs.chart && $("mainChart")) state.chartRefs.chart.resize($("mainChart").clientWidth || 800, $("mainChart").clientHeight || 460);
      }
      if (view === "indicadores" && state.ind) { renderIndChart(state.ind); }
      if (view === "desarrollo") { renderDevView(); if (!state.devBundle) loadDevActivity(false); }
      if (view === "indicadores") { safe(function () { renderPredTrack(false); }); }
      if (view === "fragilidad") { safe(function () { renderFragility(true); }); }
      if (view === "mineria") { safe(renderMining); safe(refreshMiningReward); }
      if (view === "eventos") { safe(renderEvents); safe(function () { loadDiscoveredEvents(false); }); }
      if (view === "liquidez") { safe(function () { sampleFlows(false); }); }
    });
  }

  /* ============ toasts & radar ============ */
  function toast(title, body) {
    var zone = $("toasts"); if (!zone) return;
    var d = document.createElement("div"); d.className = "toast";
    d.innerHTML = "<b>" + esc(title) + "</b><span>" + esc(body) + "</span>";
    zone.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 8000);
  }
  function pushSignal(kind, title, desc, feedId) {
    var feed = $(feedId || "signalFeed"); if (!feed) return;
    var empty = feed.querySelector(".empty"); if (empty) empty.remove();
    var d = document.createElement("div"); d.className = "sig " + kind;
    d.innerHTML = "<div class='t'>" + fmtDateTime(Date.now()) + "</div><div class='h'>" + esc(title) + "</div><div class='d'>" + esc(desc) + "</div>";
    feed.insertBefore(d, feed.firstChild);
    while (feed.children.length > 35) feed.removeChild(feed.lastChild);
    safe(function () { waAutoSignal(kind, title, desc); });
  }
  function pushRadarAnomaly(key, kind, badge, title, body, url, metaExtra) {
    var now = Date.now();
    if (key && state.anomSeen[key] && (now - state.anomSeen[key]) < 60000) return;
    if (key) state.anomSeen[key] = now;
    if (window.NEXA_LIVE && window.NEXA_LIVE.pushExternalEvent) {
      var m = Object.assign({ url: url || null }, metaExtra || {});
      window.NEXA_LIVE.pushExternalEvent(kind, badge, title, body, null, m);
    }
  }

  /* ============ mercado + convertidor bidireccional real ============ */
  function pctClass(el, v) { if (el) el.className = v >= 0 ? "up" : "down"; }
  function estimateSlippage(usdAmt, side) {
    var levels = (side === "sell") ? state.depthBids : state.depthAsks;
    if (!levels || !levels.length || !(state.price > 0)) return null;
    var remUsd = usdAmt, totNex = 0, totCost = 0, mid = (state.bid && state.ask) ? (state.bid + state.ask) / 2 : state.price;
    for (var i = 0; i < levels.length && remUsd > 0; i++) {
      var px = parseFloat(levels[i][0]), qty = parseFloat(levels[i][1]);
      if (!(px > 0) || !(qty > 0)) continue;
      var lvlUsd = px * qty, takeUsd = Math.min(remUsd, lvlUsd);
      totNex += takeUsd / px; totCost += takeUsd; remUsd -= takeUsd;
    }
    if (totNex <= 0 || totCost <= 0) return null;
    var avgPx = totCost / totNex, slipPct = ((avgPx - mid) / mid) * 100;
    return { slipPct: Math.abs(slipPct), partial: remUsd > 1 };
  }
  function fmtSlip(res, side) {
    if (!res) return "sin libro";
    var tag = (side === "sell" ? "-" : "+") + res.slipPct.toFixed(2) + "%";
    return res.partial ? (tag + " (>top20)") : tag;
  }
  function fmtUsdInputVal(v) {
    if (!isFinite(v)) return "";
    if (v === 0) return "0";
    if (v < 1) return v.toFixed(6).replace(/0+$/, "").replace(/\.$/, ".00");
    return v.toFixed(2);
  }
  function renderMarket() {
    var m = state.market;
    var pb = $("priceBig"), sp = $("sidePrice");
    if (pb) {
      pb.textContent = fmtPrice(state.price);
      var dirCls = state.chg24 >= 0 ? "up" : "down";
      var flash = (state.price > state.prevPrice) ? " tick-up" : (state.price < state.prevPrice ? " tick-dn" : "");
      pb.className = dirCls + flash;
      state.prevPrice = state.price;
    }
    if (sp) { sp.textContent = fmtPrice(state.price); sp.className = "mono " + (state.chg24 >= 0 ? "up" : "down"); }
    var lvp = $("lwLivePriceVal");
    if (lvp && state.price > 0) {
      lvp.textContent = fmtPrice(state.price) + " · " + fmtPct(state.chg24);
      lvp.style.color = state.chg24 >= 0 ? "var(--green)" : "var(--red)";
    }
    if (window.NEXA_LIVE && window.NEXA_LIVE.setPrice) window.NEXA_LIVE.setPrice(state.price, m.circulatingSupply);
    $("chgHero").textContent = fmtPct(state.chg24); pctClass($("chgHero"), state.chg24);
    $("rankHero").textContent = m.rank ? "#" + m.rank : "—";
    var ids = { "1h": "chg1h", "24h": "chg24h", "7d": "chg7d", "14d": "chg14d", "30d": "chg30d", "1y": "chg1y" };
    Object.keys(ids).forEach(function (k) { var el = $(ids[k]); if (!el) return; var v = m.changes ? m.changes[k] : null; el.textContent = fmtPct(v); if (v != null) pctClass(el, v); });
    $("kMcap").textContent = fmtUsd(m.marketCap);
    $("kMcapSub").textContent = "FDV " + fmtUsd(m.fdv) + " · Rank #" + (m.rank || "—");
    $("kVol").textContent = fmtUsd(m.volume24hUsd);
    $("kVolNexa").textContent = fmtCompact(m.volume24hNexa) + " NEXA · H " + fmtPrice(m.high24h) + " / L " + fmtPrice(m.low24h);
    var pctMax = m.maxSupply ? (m.circulatingSupply / m.maxSupply * 100) : 0;
    $("kSupply").textContent = fmtCompact(m.circulatingSupply) + " NEX";
    $("kSupplySub").textContent = pctMax.toFixed(1) + "% del máx. 21T";
    $("kAth").textContent = fmtPrice(m.ath);
    $("kAthSub").textContent = "ATH " + m.athDate + " · ATL " + fmtPrice(m.atl) + " (" + m.atlDate + ")";
    var live = state.mexcOk || mexcWs.connected;
    $("priceBadge").textContent = mexcWs.connected ? "⚡ EN VIVO · MEXC WS" : (live ? "EN VIVO · MEXC" : "SNAPSHOT");
    $("marketNote").textContent = live
      ? "Precio en vivo desde MEXC Spot (WS 100ms" + (state.proxyOk ? " + proxy REST" : "") + "). CoinGecko/CMC: " + (state.cgOk ? "en vivo" : "snapshot") + "."
      : "Esperando tick de MEXC; mostrando snapshot semilla.";
    renderConverter();
    safe(renderPosition);
    safe(renderFragility);
    checkAlerts();
  }
  function renderConverter() {
    var p = state.price; if (!p || p <= 0) return;
    var elUsd = $("convUsd"), elNexa = $("convNexa");
    if (!elUsd || !elNexa) return;
    var active = document.activeElement;
    var usdVal = NaN;
    if (state.lastEdited === "usd") {
      var u = parseDec(elUsd.value);
      usdVal = u;
      if (active !== elNexa) elNexa.value = isNaN(u) ? "" : Math.round(u / p).toLocaleString("en-US");
    } else {
      var n = parseDec(elNexa.value);
      usdVal = isNaN(n) ? NaN : (n * p);
      if (active !== elUsd) elUsd.value = isNaN(usdVal) ? "" : fmtUsdInputVal(usdVal);
    }
    var extra = "1 NEXA = " + fmtPrice(p) + " · 1 USD = " + fmtCompact(1 / p) + " NEXA";
    if (state.bid != null && state.ask != null) {
      var spread = state.ask > 0 ? ((state.ask - state.bid) / state.ask * 100).toFixed(2) : "—";
      extra += " · Bid " + fmtPrice(state.bid) + " / Ask " + fmtPrice(state.ask) + " (spread " + spread + "%)";
    }
    $("convNote").textContent = extra;
    var sn = $("convSlipNote");
    if (sn) {
      if (usdVal > 0 && state.depthAsks.length) {
        var sb = estimateSlippage(usdVal, "buy"), ss = estimateSlippage(usdVal, "sell");
        sn.innerHTML = "Impacto estimado para <b>" + fmtUsd(usdVal) + "</b> en libro MEXC: compra <b>" + fmtSlip(sb, "buy") + "</b> · venta <b>" + fmtSlip(ss, "sell") + "</b>.";
      } else {
        sn.textContent = "Máx. supply 21T · Fair launch 21-jun-2022 · L1 PoW/UTXO";
      }
    }
  }

  /* ============ 12 indicadores potentes ============ */
  function smaSeries(d, p) { var out = new Array(d.length).fill(null); for (var i = p - 1; i < d.length; i++) { var s = 0; for (var j = i - p + 1; j <= i; j++) s += d[j]; out[i] = s / p; } return out; }
  function emaSeries(d, p) { var out = new Array(d.length).fill(null); if (d.length < p) return out; var k = 2 / (p + 1), s = 0; for (var j = 0; j < p; j++) s += d[j]; var e = s / p; out[p - 1] = e; for (var i = p; i < d.length; i++) { e = d[i] * k + e * (1 - k); out[i] = e; } return out; }
  function emaNonNull(d, p) {
    var out = new Array(d.length).fill(null), first = -1;
    for (var i = 0; i < d.length; i++) { if (d[i] != null && !isNaN(d[i])) { first = i; break; } }
    if (first < 0 || d.length - first < p) return out;
    var k = 2 / (p + 1), s = 0; for (var j = 0; j < p; j++) s += d[first + j];
    var e = s / p; out[first + p - 1] = e;
    for (var m = first + p; m < d.length; m++) { e = d[m] * k + e * (1 - k); out[m] = e; }
    return out;
  }
  function rsiSeries(d, p) {
    var out = new Array(d.length).fill(null); if (d.length <= p) return out;
    var gain = 0, loss = 0; for (var i = 1; i <= p; i++) { var ch = d[i] - d[i - 1]; if (ch > 0) gain += ch; else loss -= ch; }
    gain /= p; loss /= p; out[p] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
    for (var j = p + 1; j < d.length; j++) { var c = d[j] - d[j - 1]; gain = (gain * (p - 1) + (c > 0 ? c : 0)) / p; loss = (loss * (p - 1) + (c < 0 ? -c : 0)) / p; out[j] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss); }
    return out;
  }
  function bollinger(d, p, mult) {
    var mid = smaSeries(d, p), up = new Array(d.length).fill(null), lo = new Array(d.length).fill(null), pctB = new Array(d.length).fill(null), width = new Array(d.length).fill(null);
    for (var i = p - 1; i < d.length; i++) { var s = 0; for (var j = i - p + 1; j <= i; j++) { var x = d[j] - mid[i]; s += x * x; } var sd = Math.sqrt(s / p); up[i] = mid[i] + mult * sd; lo[i] = mid[i] - mult * sd; pctB[i] = (up[i] - lo[i]) !== 0 ? (d[i] - lo[i]) / (up[i] - lo[i]) : 0.5; width[i] = mid[i] ? (up[i] - lo[i]) / mid[i] * 100 : 0; }
    return { mid: mid, up: up, lo: lo, pctB: pctB, width: width };
  }
  function atrSeries(candles, p) {
    var out = new Array(candles.length).fill(null); if (candles.length < p + 1) return out;
    var trs = [];
    for (var i = 1; i < candles.length; i++) { var c = candles[i], pc = candles[i - 1].close; trs.push(Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc))); }
    var atr = 0; for (var j = 0; j < p; j++) atr += trs[j]; atr /= p; out[p] = atr;
    for (var k = p; k < trs.length; k++) { atr = (atr * (p - 1) + trs[k]) / p; out[k + 1] = atr; }
    return out;
  }
  function superTrendSeries(candles, p, mult) {
    var n = candles.length, atr = atrSeries(candles, p), line = new Array(n).fill(null), dir = new Array(n).fill(0), upper = new Array(n).fill(null), lower = new Array(n).fill(null);
    for (var i = p; i < n; i++) {
      if (atr[i] == null) continue;
      var hl2 = (candles[i].high + candles[i].low) / 2, bu = hl2 + mult * atr[i], bl = hl2 - mult * atr[i];
      upper[i] = (upper[i - 1] != null && (bu < upper[i - 1] || candles[i - 1].close > upper[i - 1])) ? bu : (upper[i - 1] != null ? upper[i - 1] : bu);
      lower[i] = (lower[i - 1] != null && (bl > lower[i - 1] || candles[i - 1].close < lower[i - 1])) ? bl : (lower[i - 1] != null ? lower[i - 1] : bl);
      if (dir[i - 1] === 0) dir[i] = candles[i].close >= upper[i] ? 1 : -1;
      else if (dir[i - 1] === 1) dir[i] = candles[i].close < lower[i] ? -1 : 1;
      else dir[i] = candles[i].close > upper[i] ? 1 : -1;
      line[i] = dir[i] === 1 ? lower[i] : upper[i];
    }
    return { line: line, dir: dir };
  }
  function adxSeries(candles, p) {
    var n = candles.length, adx = new Array(n).fill(null), pdi = new Array(n).fill(null), ndi = new Array(n).fill(null);
    if (n < p * 2 + 2) return { adx: adx, pdi: pdi, ndi: ndi };
    var tr = [], dmP = [], dmN = [];
    for (var i = 1; i < n; i++) {
      var c = candles[i], pc = candles[i - 1];
      tr.push(Math.max(c.high - c.low, Math.abs(c.high - pc.close), Math.abs(c.low - pc.close)));
      var up = c.high - pc.high, dn = pc.low - c.low;
      dmP.push((up > dn && up > 0) ? up : 0); dmN.push((dn > up && dn > 0) ? dn : 0);
    }
    var sTR = 0, sP = 0, sN = 0; for (var j = 0; j < p; j++) { sTR += tr[j]; sP += dmP[j]; sN += dmN[j]; }
    var dx = [];
    for (var k = p; k < tr.length; k++) {
      if (k > p) { sTR = sTR - sTR / p + tr[k]; sP = sP - sP / p + dmP[k]; sN = sN - sN / p + dmN[k]; }
      var dp = sTR ? (100 * sP / sTR) : 0, dn2 = sTR ? (100 * sN / sTR) : 0;
      pdi[k + 1] = dp; ndi[k + 1] = dn2;
      dx.push((dp + dn2) ? (100 * Math.abs(dp - dn2) / (dp + dn2)) : 0);
    }
    if (dx.length >= p) {
      var a = 0; for (var m = 0; m < p; m++) a += dx[m]; a /= p; adx[p * 2] = a;
      for (var r = p; r < dx.length; r++) { a = (a * (p - 1) + dx[r]) / p; adx[p + r + 1] = a; }
    }
    return { adx: adx, pdi: pdi, ndi: ndi };
  }
  function stochRsiSeries(rsi, p, kSm, dSm) {
    var n = rsi.length, raw = new Array(n).fill(null);
    for (var i = p - 1; i < n; i++) {
      var mn = Infinity, mx = -Infinity, ok = true;
      for (var j = i - p + 1; j <= i; j++) { if (rsi[j] == null) { ok = false; break; } if (rsi[j] < mn) mn = rsi[j]; if (rsi[j] > mx) mx = rsi[j]; }
      if (ok) raw[i] = (mx - mn) > 0 ? ((rsi[i] - mn) / (mx - mn) * 100) : 50;
    }
    var k = new Array(n).fill(null), d = new Array(n).fill(null);
    for (var i2 = 0; i2 < n; i2++) { if (i2 >= kSm - 1) { var s = 0, c = 0; for (var j2 = i2 - kSm + 1; j2 <= i2; j2++) { if (raw[j2] != null) { s += raw[j2]; c++; } } if (c === kSm) k[i2] = s / c; } }
    for (var i3 = 0; i3 < n; i3++) { if (i3 >= dSm - 1) { var s2 = 0, c2 = 0; for (var j3 = i3 - dSm + 1; j3 <= i3; j3++) { if (k[j3] != null) { s2 += k[j3]; c2++; } } if (c2 === dSm) d[i3] = s2 / c2; } }
    return { k: k, d: d };
  }
  function ttmSqueezeSeries(candles, bb, atr20, ema20) {
    var n = candles.length, sqzOn = new Array(n).fill(false), mom = new Array(n).fill(null);
    for (var i = 19; i < n; i++) {
      if (bb.up[i] == null || atr20[i] == null || ema20[i] == null) continue;
      var kcUp = ema20[i] + 1.5 * atr20[i], kcLo = ema20[i] - 1.5 * atr20[i];
      sqzOn[i] = (bb.up[i] < kcUp && bb.lo[i] > kcLo);
      var hh = -Infinity, ll = Infinity;
      for (var j = i - 19; j <= i; j++) { if (candles[j].high > hh) hh = candles[j].high; if (candles[j].low < ll) ll = candles[j].low; }
      mom[i] = candles[i].close - (((hh + ll) / 2) + ema20[i]) / 2;
    }
    return { sqzOn: sqzOn, mom: mom };
  }
  function lastOf(arr) { for (var i = arr.length - 1; i >= 0; i--) { if (arr[i] != null && !isNaN(arr[i])) return arr[i]; } return null; }

  function computeIndicators(candles) {
    var n = candles.length;
    var closes = candles.map(function (c) { return c.close; }), vols = candles.map(function (c) { return c.volume; });
    var ema20 = emaSeries(closes, 20), ema50 = emaSeries(closes, 50);
    var ema12 = emaSeries(closes, 12), ema26 = emaSeries(closes, 26);
    var macd = closes.map(function (_, i) { return (ema12[i] != null && ema26[i] != null) ? ema12[i] - ema26[i] : null; });
    var sigLine = emaNonNull(macd, 9);
    var hist = macd.map(function (v, i) { return (v != null && sigLine[i] != null) ? v - sigLine[i] : null; });
    var bb = bollinger(closes, 20, 2), rsi = rsiSeries(closes, 14), atr = atrSeries(candles, 14), atr20 = atrSeries(candles, 20);
    var volSma = smaSeries(vols, 20), roc = new Array(n).fill(null);
    for (var i = 14; i < n; i++) roc[i] = closes[i - 14] ? (closes[i] / closes[i - 14] - 1) * 100 : null;
    var vwap = new Array(n).fill(null);
    for (var vIdx = 0; vIdx < n; vIdx++) {
      var start = Math.max(0, vIdx - 23), cv = 0, cpv = 0;
      for (var j = start; j <= vIdx; j++) { var tp = (candles[j].high + candles[j].low + candles[j].close) / 3; cv += candles[j].volume; cpv += tp * candles[j].volume; }
      vwap[vIdx] = cv ? cpv / cv : null;
    }
    var ttm = ttmSqueezeSeries(candles, bb, atr20, ema20), st = superTrendSeries(candles, 10, 3), adxObj = adxSeries(candles, 14), sRsi = stochRsiSeries(rsi, 14, 3, 3);
    var obv = new Array(n).fill(0), cvd = new Array(n).fill(0);
    for (var o = 0; o < n; o++) {
      var c = candles[o], prevClose = o ? candles[o - 1].close : c.open;
      obv[o] = (o ? obv[o - 1] : 0) + (c.close > prevClose ? c.volume : (c.close < prevClose ? -c.volume : 0));
      var delta = 0;
      if (c.takerBuyVol != null && c.volume > 0) delta = (2 * c.takerBuyVol) - c.volume;
      else if ((c.high - c.low) > 0) delta = ((2 * c.close - c.low - c.high) / (c.high - c.low)) * c.volume;
      cvd[o] = (o ? cvd[o - 1] : 0) + delta;
    }
    var volZ = new Array(n).fill(null);
    for (var z = 19; z < n; z++) {
      var m = volSma[z], ss = 0; for (var k = z - 19; k <= z; k++) { var df = vols[k] - m; ss += df * df; }
      var sd = Math.sqrt(ss / 20); volZ[z] = sd > 0 ? (vols[z] - m) / sd : 0;
    }
    var rsiDiv = "Sin divergencia";
    if (n >= 25) {
      var p1 = Math.min.apply(null, closes.slice(n - 20, n - 10)), p2 = Math.min.apply(null, closes.slice(n - 10));
      var r1 = Math.min.apply(null, rsi.slice(n - 20, n - 10).filter(Boolean)), r2 = Math.min.apply(null, rsi.slice(n - 10).filter(Boolean));
      var ph1 = Math.max.apply(null, closes.slice(n - 20, n - 10)), ph2 = Math.max.apply(null, closes.slice(n - 10));
      var rh1 = Math.max.apply(null, rsi.slice(n - 20, n - 10).filter(Boolean)), rh2 = Math.max.apply(null, rsi.slice(n - 10).filter(Boolean));
      if (p2 < p1 * 0.995 && r2 > r1 + 2) rsiDiv = "Divergencia ALCISTA";
      else if (ph2 > ph1 * 1.005 && rh2 < rh1 - 2) rsiDiv = "Divergencia BAJISTA";
    }
    var lastClose = lastOf(closes);
    return {
      closes: closes, ema20: ema20, ema50: ema50, macd: macd, macdSignal: sigLine, macdHist: hist,
      bbMid: bb.mid, bbUp: bb.up, bbLo: bb.lo, pctB: bb.pctB, bbWidth: bb.width, rsi: rsi, rsiDiv: rsiDiv, atr: atr,
      atrPct: (lastOf(atr) != null && lastClose) ? lastOf(atr) / lastClose * 100 : null, atrPctSeries: atr.map(function (v, i) { return v && closes[i] ? v / closes[i] * 100 : null; }),
      volRatio: (lastOf(volSma) && lastOf(vols)) ? lastOf(vols) / lastOf(volSma) : null, volSma: volSma, volZ: volZ,
      roc14: lastOf(roc), rocSeries: roc, vwap: lastOf(vwap), vwapSeries: vwap.map(function (v, i) { return v ? (closes[i] / v - 1) * 100 : null; }),
      sqzOn: ttm.sqzOn, sqzMom: ttm.mom, supertrend: st.line, stDir: st.dir, adx: adxObj.adx, pdi: adxObj.pdi, ndi: adxObj.ndi,
      stochK: sRsi.k, stochD: sRsi.d, obv: obv, cvd: cvd, price: lastClose
    };
  }
  function sparkline(cv, series, color) {
    if (!cv) return;
    var pts = series.map(function (v, i) { return v == null ? null : [i, v]; }).filter(Boolean).slice(-60);
    var dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 260, h = 38;
    cv.width = w * dpr; cv.height = h * dpr;
    var ctx = cv.getContext("2d"); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);
    if (pts.length < 2) { ctx.fillStyle = "#5d6f92"; ctx.font = "10px JetBrains Mono"; ctx.fillText("sin datos aún", 8, 20); return; }
    var vals = pts.map(function (x) { return x[1]; }), mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), pad = (mx - mn) * 0.15 || Math.abs(mx) * 0.02 || 1;
    mn -= pad; mx += pad;
    var idx0 = pts[0][0], idx1 = pts[pts.length - 1][0];
    var X = function (i) { return (i - idx0) / ((idx1 - idx0) || 1) * (w - 8) + 4; }, Y = function (v) { return h - 4 - ((v - mn) / ((mx - mn) || 1)) * (h - 10); };
    ctx.beginPath(); pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(X(p[0]), Y(p[1])); else ctx.lineTo(X(p[0]), Y(p[1])); });
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.lineTo(X(idx1), h); ctx.lineTo(X(idx0), h); ctx.closePath();
    ctx.fillStyle = color + "26"; ctx.fill();
  }
  var IND_TIPS = {
    "TTM Squeeze (BB/Keltner)": "TTM Squeeze: mide si las Bandas de Bollinger se comprimieron dentro del canal de Keltner. Significa que la volatilidad está acumulada como un resorte; cuando se libera con momentum verde suele anticipar un movimiento explosivo alcista (o bajista si el momentum es rojo).",
    "CVD (Flujo neto volumen)": "CVD (Delta Acumulado de Volumen): resta el volumen vendido a mercado del comprado a mercado. Si sube mientras el precio está lateral o bajando, indica acumulación real de compradores agresivos; si cae, presión vendedora dominante.",
    "SuperTrend (10·3)": "SuperTrend (10,3): indicador tendencial basado en ATR que fija un soporte/resistencia dinámico. En ALCISTA actúa como piso de seguimiento de tendencia; cuando el precio lo pierde por debajo cambia a BAJISTA y sugiere cautela.",
    "ADX 14 (Fuerza)": "ADX 14 (Average Directional Index): mide la fuerza de la tendencia sin importar si sube o baja. Debajo de 20-25 indica mercado lateral/rango; arriba de 25 confirma tendencia fuerte (DI+ dominante = alcista, DI- dominante = bajista).",
    "StochRSI (14·3·3)": "StochRSI (Estocástico del RSI): detecta giros rápidos de momentum dentro del RSI. Debajo de 20 marca zona de sobreventa (posible rebote si cruza al alza); arriba de 80 marca sobrecompra (posible pausa o toma de ganancias).",
    "RSI 14 + Divergencia": "RSI 14 + Divergencia: mide la fuerza relativa de los últimos 14 cierres (0-100). >70 sugiere sobrecompra, <30 sobreventa. Una divergencia ocurre cuando el precio hace un nuevo mínimo pero el RSI sube (señal clásica de agotamiento vendedor).",
    "Z-Score Vol + RVOL": "Z-Score Volumen y RVOL: compara el volumen de la vela actual contra su promedio histórico en desviaciones estándar (σ) y múltiplos (×). Un valor ≥2.0σ o ≥2.0× revela participación institucional o entrada atípica de flujo real.",
    "OBV (Acumulación)": "OBV (On-Balance Volume) + EMA20/50: suma el volumen en velas verdes y lo resta en rojas. Si el OBV rompe máximos antes que el precio, suele anticipar acumulación silenciosa previa a una ruptura.",
    "MACD 12·26·9": "MACD Histograma (12,26,9): muestra la distancia entre la media rápida y lenta del impulso. Histograma positivo creciente indica aceleración alcista; histograma cayendo bajo cero advierte pérdida de empuje.",
    "Bollinger %B 20·2": "Bollinger %B (20,2): indica dónde está el precio respecto a las bandas (0 = banda inferior, 0.5 = media central, 1 = banda superior). Valores >1 muestran extensión extrema arriba; <0 extensión extrema abajo.",
    "ATR% (Volatilidad)": "ATR% (Rango Verdadero Medio porcentual): indica cuánto oscila en promedio cada vela en %. Úsalo para dimensionar stops y expectativas realistas: ATR% bajo precede expansiones fuertes; ATR% alto exige reducir tamaño de posición.",
    "VWAP Rolling (24v)": "VWAP Móvil (24 velas): precio promedio ponderado por volumen. Estar por encima indica que el comprador promedio del tramo va en ganancia (control alcista); estar debajo señala resistencia por vendedores atrapados.",
    "Ballenas MEXC": "Rastrea compras/ventas individuales mayores a tu umbral en dólares en la cinta 100ms de MEXC. Dominio comprador con presión neta positiva suma puntos de posible impulso.",
    "Ruptura & SuperTrend": "Verifica si el cierre actual supera el máximo de las últimas 20 velas con SuperTrend en modo alcista, confirmando ruptura limpia con estructura favorable.",
    "Giro StochRSI": "Detecta si el Estocástico RSI acaba de girar al alza desde zona baja (<50), señal temprana de que entra impulso fresco.",
    "On-Chain & Contratos": "Mide si la red Nexa registró eventos recientes (<30 min) como contratos NexScript, swaps Otoplo/DEX, desbloqueos HODL Vault o ballenas UTXO en Róstrum."
  };
  var TOOLTIP_BOUND = false;
  function initTooltipEngine() {
    if (TOOLTIP_BOUND) return;
    TOOLTIP_BOUND = true;
    var tipBox = $("globalTipBox");
    if (!tipBox) return;
    var activeTarget = null;
    function placeTip(ev) {
      if (!activeTarget || tipBox.style.display !== "block") return;
      var pad = 14, vw = window.innerWidth || 1280, vh = window.innerHeight || 720;
      var w = tipBox.offsetWidth || 260, h = tipBox.offsetHeight || 80;
      var x = ev.clientX + 16, y = ev.clientY + 16;
      if (x + w + pad > vw) x = Math.max(pad, ev.clientX - w - 16);
      if (y + h + pad > vh) y = Math.max(pad, ev.clientY - h - 16);
      tipBox.style.left = x + "px";
      tipBox.style.top = y + "px";
    }
    document.addEventListener("mouseover", function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest("[data-tip]") : null;
      if (!t) return;
      var txt = t.getAttribute("data-tip");
      if (!txt) return;
      activeTarget = t;
      tipBox.textContent = txt;
      tipBox.style.display = "block";
      placeTip(ev);
    });
    document.addEventListener("mousemove", placeTip);
    document.addEventListener("mouseout", function (ev) {
      if (!activeTarget) return;
      var rel = ev.relatedTarget && ev.relatedTarget.closest ? ev.relatedTarget.closest("[data-tip]") : null;
      if (rel !== activeTarget) { activeTarget = null; tipBox.style.display = "none"; }
    });
  }
  function renderIndicators(ind) {
    var grid = $("indGrid"); if (!grid) return;
    var n = ind.closes.length, e20 = lastOf(ind.ema20), e50 = lastOf(ind.ema50), rsi = lastOf(ind.rsi), hist = lastOf(ind.macdHist);
    var sqzNow = ind.sqzOn[n - 1], sqzPrev = ind.sqzOn[n - 2], sqzMom = lastOf(ind.sqzMom);
    var sqzTxt = sqzNow ? "SQUEEZE ON" : (sqzPrev && !sqzNow ? (sqzMom >= 0 ? "DISPARO ▲" : "DISPARO ▼") : "ABIERTO");
    var sqzCol = sqzNow ? "var(--gold2)" : (sqzPrev && !sqzNow ? (sqzMom >= 0 ? "var(--green)" : "var(--red)") : "var(--txt)");
    var stDir = ind.stDir[n - 1], stVal = lastOf(ind.supertrend), adx = lastOf(ind.adx), pdi = lastOf(ind.pdi), ndi = lastOf(ind.ndi);
    var sk = lastOf(ind.stochK), sd = lastOf(ind.stochD), vz = lastOf(ind.volZ);
    var cvdDiff = ind.cvd[n - 1] - ind.cvd[Math.max(0, n - 11)], obvDiff = ind.obv[n - 1] - ind.obv[Math.max(0, n - 11)];
    var trend = (e20 != null && e50 != null) ? (e20 >= e50 ? "ALCISTA" : "BAJISTA") : "—";
    var cards = [
      { label: "TTM Squeeze (BB/Keltner)", val: sqzTxt, color: sqzCol, desc: sqzNow ? "Compresión activa lista para soltar volatilidad." : "Sin compresión extrema.", series: ind.sqzMom, sc: "#f5b942" },
      { label: "CVD (Flujo neto volumen)", val: (cvdDiff >= 0 ? "+" : "") + fmtCompact(cvdDiff), color: cvdDiff >= 0 ? "var(--green)" : "var(--red)", desc: "Presión neta compradora vs vendedora últimas 10 velas.", series: ind.cvd.slice(-60), sc: "#34d399" },
      { label: "SuperTrend (10·3)", val: stDir === 1 ? "ALCISTA" : stDir === -1 ? "BAJISTA" : "—", color: stDir === 1 ? "var(--green)" : stDir === -1 ? "var(--red)" : "var(--txt)", desc: "Nivel dinámico " + fmtPrice(stVal), series: ind.supertrend, sc: "#22d3ee" },
      { label: "ADX 14 (Fuerza)", val: adx != null ? adx.toFixed(1) : "—", color: adx != null && adx >= 25 ? "var(--gold2)" : "var(--mut)", desc: adx >= 25 ? ("Tendencia fuerte (" + (pdi >= ndi ? "DI+" : "DI-") + ")") : "Rango lateral (<25).", series: ind.adx, sc: "#fbbf24" },
      { label: "StochRSI (14·3·3)", val: sk != null ? sk.toFixed(0) + " / " + (sd != null ? sd.toFixed(0) : "—") : "—", color: sk <= 20 ? "var(--green)" : sk >= 80 ? "var(--red)" : "var(--txt)", desc: sk <= 20 ? "Sobreventa rápida (<20)" : sk >= 80 ? "Sobrecompra (>80)" : "Zona media.", series: ind.stochK, sc: "#e879f9" },
      { label: "RSI 14 + Divergencia", val: rsi != null ? rsi.toFixed(1) : "—", color: rsi >= 70 ? "var(--red)" : rsi <= 30 ? "var(--green)" : "var(--txt)", desc: ind.rsiDiv, series: ind.rsi, sc: "#22d3ee" },
      { label: "Z-Score Vol + RVOL", val: (vz != null ? vz.toFixed(1) + "σ" : "—") + " · " + (ind.volRatio != null ? ind.volRatio.toFixed(2) + "×" : "—"), color: vz >= 2 ? "var(--gold2)" : "var(--txt)", desc: vz >= 2.5 ? "Anomalía estadística de volumen" : "Actividad normal.", series: ind.volZ, sc: "#fb7185" },
      { label: "OBV (Acumulación)", val: (obvDiff >= 0 ? "+" : "") + fmtCompact(obvDiff), color: obvDiff >= 0 ? "var(--green)" : "var(--red)", desc: "Tendencia EMA20/50: " + trend, series: ind.obv.slice(-60), sc: "#34d399" },
      { label: "MACD 12·26·9", val: hist != null ? ((hist * 1e6).toFixed(3) + "e-6") : "—", color: hist >= 0 ? "var(--green)" : "var(--red)", desc: hist >= 0 ? "Histograma positivo" : "Histograma negativo", series: ind.macdHist, sc: "#f5b942" },
      { label: "Bollinger %B 20·2", val: lastOf(ind.pctB) != null ? lastOf(ind.pctB).toFixed(2) : "—", color: "var(--txt)", desc: "Ancho banda " + (lastOf(ind.bbWidth) != null ? lastOf(ind.bbWidth).toFixed(1) + "%" : "—"), series: ind.pctB, sc: "#94a3b8" },
      { label: "ATR% (Volatilidad)", val: ind.atrPct != null ? ind.atrPct.toFixed(2) + "%" : "—", color: "var(--amber)", desc: "Rango medio por vela.", series: ind.atrPctSeries, sc: "#fbbf24" },
      { label: "VWAP Rolling (24v)", val: ind.vwap != null ? fmtPct((ind.price / ind.vwap - 1) * 100) : "—", color: ind.vwap && ind.price >= ind.vwap ? "var(--green)" : "var(--red)", desc: "VWAP " + fmtPrice(ind.vwap), series: ind.vwapSeries, sc: "#f5b942" }
    ];
    grid.innerHTML = cards.map(function (c, i) {
      var tip = IND_TIPS[c.label] || c.desc || c.label;
      return "<div class='ind' data-tip='" + esc(tip) + "'><label>" + esc(c.label) + " <span class='small' style='opacity:.65'>ⓘ</span></label><div class='v' style='color:" + c.color + "'>" + esc(c.val) + "</div><div class='d'>" + esc(c.desc) + "</div><canvas id='spark" + i + "'></canvas></div>";
    }).join("");
    cards.forEach(function (c, i) { try { sparkline($("spark" + i), c.series, c.sc); } catch (e) { } });
  }

  /* ============ Señal & Explosión ============ */
  function computeSignal(ind) {
    var reasons = [], score = 50, n = ind.closes.length;
    function add(pts, txt) { score += pts; reasons.push({ pts: pts, txt: txt }); }
    var stDir = ind.stDir[n - 1];
    if (stDir) add(stDir === 1 ? 12 : -12, "<b>SuperTrend</b>: " + (stDir === 1 ? "alcista" : "bajista"));
    var rsi = lastOf(ind.rsi);
    if (rsi != null) { if (rsi >= 70) add(-5, "<b>RSI14 " + rsi.toFixed(1) + "</b> · sobrecompra"); else if (rsi >= 55) add(8, "<b>RSI14 " + rsi.toFixed(1) + "</b> · fortaleza"); else if (rsi <= 30) add(-4, "<b>RSI14 " + rsi.toFixed(1) + "</b> · sobreventa"); else if (rsi <= 45) add(-7, "<b>RSI14 " + rsi.toFixed(1) + "</b> · débil"); }
    var hist = lastOf(ind.macdHist); if (hist != null) add(hist >= 0 ? 9 : -9, "<b>MACD</b> " + (hist >= 0 ? "positivo" : "negativo"));
    var e20 = lastOf(ind.ema20), e50 = lastOf(ind.ema50); if (e20 != null && e50 != null) add(e20 >= e50 ? 8 : -8, "<b>EMA20/50</b>: " + (e20 >= e50 ? "alcista" : "bajista"));
    var adx = lastOf(ind.adx), pdi = lastOf(ind.pdi), ndi = lastOf(ind.ndi); if (adx != null && adx >= 22) add(pdi >= ndi ? 6 : -6, "<b>ADX " + adx.toFixed(0) + "</b> " + (pdi >= ndi ? "DI+" : "DI-"));
    var cvdDiff = ind.cvd[n - 1] - ind.cvd[Math.max(0, n - 11)]; if (cvdDiff !== 0) add(cvdDiff > 0 ? 7 : -7, "<b>CVD</b>: " + (cvdDiff > 0 ? "comprador" : "vendedor"));
    score = Math.max(2, Math.min(98, Math.round(score)));
    var label = score >= 70 ? "FUERTE ALCISTA" : score >= 55 ? "ALCISTA" : score >= 46 ? "NEUTRO ALCISTA" : score >= 36 ? "NEUTRO" : score > 25 ? "BAJISTA" : "FUERTE BAJISTA";
    var col = score >= 55 ? "#34d399" : score < 46 ? "#fb7185" : "#fbbf24";
    reasons.sort(function (a, b) { return Math.abs(b.pts) - Math.abs(a.pts); });
    return { score: score, label: label, color: col, reasons: reasons.slice(0, 6) };
  }
  function pctRank(arr, v) { var n = 0, c = 0; arr.forEach(function (x) { if (x != null && !isNaN(x)) { n++; if (x <= v) c++; } }); return n ? c / n : null; }
  function computeExplosion(ind) {
    var parts = [], total = 0, n = state.candles.length, last = state.candles[n - 1];
    function part(pts, max, title, txt) { pts = Math.max(0, Math.min(max, Math.round(pts))); total += pts; parts.push({ pts: pts, max: max, title: title, txt: txt }); }
    var sqzOn = ind.sqzOn[n - 1], sqzPrev = ind.sqzOn[n - 2], sqzMom = lastOf(ind.sqzMom);
    var widths = []; for (var i = 0; i < n; i++) { if (ind.bbWidth[i] != null) widths.push(ind.bbWidth[i]); }
    var wLast = widths.length ? widths[widths.length - 1] : null, wPct = wLast != null ? pctRank(widths, wLast) : null;
    if (sqzOn) part(20, 20, "TTM Squeeze", "Compresión BB/Keltner activa.");
    else if (sqzPrev && !sqzOn) part(18, 20, "TTM Squeeze", "Disparo de compresión (" + (sqzMom >= 0 ? "alcista" : "bajista") + ").");
    else if (wPct != null && wPct <= 0.35) part(12, 20, "TTM Squeeze", "Bandas estrechas (percentil " + Math.round(wPct * 100) + ").");
    else part(0, 20, "TTM Squeeze", "Sin compresión activa.");
    var vz = lastOf(ind.volZ), vr = ind.volRatio;
    if (vz >= 2.5 || vr >= 2.5) part(20, 20, "Z-Score Volumen", "Anomalía " + vz.toFixed(1) + "σ (" + vr.toFixed(1) + "×).");
    else if (vr >= 1.5) part(12, 20, "Z-Score Volumen", "Volumen " + vr.toFixed(1) + "× sobre media.");
    else part(0, 20, "Z-Score Volumen", "Volumen tranquilo.");
    var thrEl = $("whaleThreshold"), thr = thrEl ? parseFloat(thrEl.value || "10") : 10; if (isNaN(thr) || thr < 0) thr = 10;
    var buyUsd = 0, sellUsd = 0, buyW = 0, sellW = 0;
    (state.rawTrades || []).forEach(function (t) {
      var q = parseFloat(t.quoteQty || 0), isBuy = (t.tradeType === "BID" || t.isBuyerMaker === false);
      if (isBuy) { buyUsd += q; if (q >= thr) buyW++; } else { sellUsd += q; if (q >= thr) sellW++; }
    });
    var totT = buyUsd + sellUsd, pressure = totT > 0 ? (buyUsd - sellUsd) / totT : 0;
    if (!state.rawTrades.length) part(0, 25, "Ballenas MEXC", "Esperando tape en vivo.");
    else if (buyW >= 3 && pressure > 0.25) part(25, 25, "Ballenas MEXC", buyW + " compras grandes (" + fmtUsd(buyUsd) + " vs " + fmtUsd(sellUsd) + ").");
    else if (buyW >= 1 && pressure > 0) part(15, 25, "Ballenas MEXC", "Presión compradora neta.");
    else part(0, 25, "Ballenas MEXC", "Sin dominio comprador.");
    var prev = state.candles.slice(0, n - 1).slice(-20), maxH = -Infinity; prev.forEach(function (c) { if (c.high > maxH) maxH = c.high; });
    if (prev.length && last.close > maxH && ind.stDir[n - 1] === 1) part(15, 15, "Ruptura & SuperTrend", "Rompió máximo 20v con SuperTrend alcista.");
    else if (ind.stDir[n - 1] === 1) part(8, 15, "Ruptura & SuperTrend", "SuperTrend alcista vigente.");
    else part(0, 15, "Ruptura & SuperTrend", "Sin ruptura aún.");
    var sk = lastOf(ind.stochK), skPrev = ind.stochK[n - 3], rsi = lastOf(ind.rsi);
    if (sk != null && skPrev != null && sk > skPrev && sk < 50) part(10, 10, "Giro StochRSI", "StochRSI girando al alza (" + sk.toFixed(0) + ").");
    else if (rsi != null && rsi >= 55) part(6, 10, "Giro StochRSI", "RSI " + rsi.toFixed(0) + " positivo.");
    else part(0, 10, "Giro StochRSI", "Impulso dormido.");
    var evs = [], LV = window.NEXA_LIVE && window.NEXA_LIVE.state;
    if (LV && LV.events) evs = LV.events.filter(function (ev) { return Date.now() - ev.at < 30 * 60 * 1000; });
    var hot = evs.filter(function (ev) { return ev.kind === "contract" || ev.kind === "swap" || ev.kind === "whale" || ev.kind === "vault"; }).length;
    if (hot >= 4) part(10, 10, "On-Chain & Contratos", hot + " eventos clave últimos 30m.");
    else if (hot >= 1) part(5, 10, "On-Chain & Contratos", hot + " evento(s) reciente(s).");
    else part(0, 10, "On-Chain & Contratos", "Red tranquila últimos 30m.");
    total = Math.max(0, Math.min(100, total));
    var label = total >= 70 ? "🔥 ZONA EXPLOSIVA" : total >= 55 ? "🌡️ Calentándose" : total >= 35 ? "👀 Vigilando" : "😴 Dormido";
    return { score: total, label: label, parts: parts };
  }
  function renderExplosion(ex) {
    var sc = $("explosionScore"), lb = $("explosionLabel"), bar = $("explosionBar"), rs = $("explosionReasons"), bd = $("explosionBadge");
    if (sc) sc.textContent = ex.score + "/100";
    if (lb) { lb.textContent = ex.label; lb.style.color = ex.score >= 55 ? "var(--red)" : ex.score >= 35 ? "var(--amber)" : "var(--mut)"; }
    if (bar) bar.style.width = ex.score + "%";
    if (bd) bd.textContent = "TF " + state.tfLabel + " · " + fmtTime(Date.now());
    if ($("sideExpl")) $("sideExpl").textContent = ex.score + "/100";
    if ($("sideExplTag")) $("sideExplTag").textContent = ex.score;
    safe(function () {
      if (ex.score >= 65 && (state.explPrev == null || state.explPrev < 65)) {
        pushRadarAnomaly("expl:" + state.tf, "squeeze", "EXPLOSIVO", "Puntaje Explosión " + ex.score + "/100 (" + state.tfLabel + ")", "Precio " + fmtPrice(state.price) + " · " + ex.label);
        if (waCfg.auto && waReady()) waSend("🔥 *NEXATAG ALERTA EXPLOSIVA* " + ex.score + "/100\nPrecio: " + fmtPrice(state.price) + " (" + state.tfLabel + ")\n" + ex.label, false);
      }
    });
    state.explPrev = ex.score;
    if (rs) rs.innerHTML = ex.parts.map(function (p) {
      var col = p.pts >= p.max ? "var(--green)" : p.pts >= p.max * 0.5 ? "var(--amber)" : "var(--mut2)";
      var tip = IND_TIPS[p.title] || p.txt;
      return "<li class='has-tip' data-tip='" + esc(tip) + "'><b>" + esc(p.title) + "</b> — " + esc(p.txt) + " <span class='mono' style='color:" + col + "'>(" + p.pts + "/" + p.max + ")</span></li>";
    }).join("");
  }

  /* ============ ECharts ============ */
  function getEchart(id) {
    if (typeof window.echarts === "undefined") return null;
    var el = $(id); if (!el || !el.clientWidth) return null;
    if (!state.echartsCache[id]) state.echartsCache[id] = window.echarts.init(el);
    return state.echartsCache[id];
  }
  var AXCOL = "#8fa0c0";
  function renderGauge(sig) {
    var lbl = $("signalLabel"); if (lbl) { lbl.textContent = sig.label + " · " + sig.score; lbl.style.color = sig.color; }
    $("signalBadge").textContent = "TF " + state.tfLabel;
    $("signalReasons").innerHTML = sig.reasons.map(function (r) {
      var sign = r.pts > 0 ? "+" + r.pts : r.pts;
      var plain = r.txt.replace(/<[^>]*>/g, "");
      var tip = IND_TIPS[plain.split(":")[0]] || ("Factor de señal compuesta (" + sign + " pts): " + plain);
      return "<li class='has-tip' data-tip='" + esc(tip) + "'>" + r.txt + " <span class='mono' style='color:" + (r.pts > 0 ? "var(--green)" : r.pts < 0 ? "var(--red)" : "var(--mut2)") + "'>(" + sign + ")</span></li>";
    }).join("");
    var chart = getEchart("gaugeChart");
    if (chart) {
      chart.setOption({
        series: [{
          type: "gauge", startAngle: 180, endAngle: 0, min: 0, max: 100, radius: "105%", center: ["50%", "78%"],
          axisLine: { lineStyle: { width: 14, color: [[0.36, "#fb7185"], [0.55, "#fbbf24"], [1, "#34d399"]] } }, pointer: { itemStyle: { color: "#f5b942" }, length: "62%" },
          anchor: { show: true, size: 12, itemStyle: { color: "#f5b942" } }, axisTick: { distance: -16, length: 6, splitNumber: 2, lineStyle: { color: "#5d6f92", width: 1 } },
          splitLine: { distance: -20, length: 10, lineStyle: { color: "#5d6f92", width: 1 } }, axisLabel: {
            color: "#8fa0c0", fontSize: 10, distance: -34,
            formatter: function (v) { return v === 0 ? "0" : v === 50 ? "50" : v === 100 ? "100" : ""; }
          },
          detail: { valueAnimation: true, formatter: function () { return sig.score + ""; }, color: "#e8eefc", fontSize: 28, fontFamily: "JetBrains Mono", offsetCenter: [0, "-8%"] },
          title: { show: false }, data: [{ value: sig.score }]
        }]
      });
    }
  }
  function renderIndChart(ind) {
    var el = $("indChart"); if (!el) return;
    var chart = getEchart("indChart"); if (!chart) return;
    var times = state.candles.map(function (c) { var d = new Date(c.time * 1000); return state.tf === "1d" ? (d.getMonth() + 1) + "/" + d.getDate() : ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); });
    var sc = function (arr) { return arr.map(function (v) { return v == null ? null : Math.round(v * 1e6 * 1000) / 1000; }); };
    chart.setOption({
      animation: false, tooltip: {
        trigger: "axis", backgroundColor: "#0d1322", borderColor: "#f5b94233", textStyle: { color: "#e8eefc", fontFamily: "JetBrains Mono", fontSize: 11 },
        formatter: function (ps) { var s = "<b>" + esc(ps[0].axisValue) + "</b><br>"; ps.forEach(function (p) { if (p.value != null) s += esc(p.seriesName) + ": " + fmtPrice(p.value / 1e6) + "<br>"; }); return s; }
      },
      legend: { textStyle: { color: AXCOL, fontSize: 11 }, top: 0, right: 0 },
      grid: { left: 8, right: 14, top: 34, bottom: 6, containLabel: true },
      xAxis: { type: "category", data: times, axisLabel: { color: AXCOL, fontSize: 9, interval: "auto" }, axisLine: { lineStyle: { color: "#26324e" } } },
      yAxis: { type: "value", scale: true, axisLabel: { color: AXCOL, fontSize: 10, formatter: function (v) { return v.toFixed(3); } }, splitLine: { lineStyle: { color: "rgba(148,180,255,.08)" } } },
      series: [
        { name: "Precio", type: "line", data: sc(ind.closes), showSymbol: false, lineStyle: { color: "#f5b942", width: 2 }, itemStyle: { color: "#f5b942" } },
        { name: "EMA20", type: "line", data: sc(ind.ema20), showSymbol: false, lineStyle: { color: "#22d3ee", width: 1.2 }, itemStyle: { color: "#22d3ee" } },
        { name: "EMA50", type: "line", data: sc(ind.ema50), showSymbol: false, lineStyle: { color: "#e879f9", width: 1.2 }, itemStyle: { color: "#e879f9" } },
        { name: "SuperTrend", type: "line", data: sc(ind.supertrend), showSymbol: false, lineStyle: { color: "#34d399", width: 1.3, type: "dotted" }, itemStyle: { color: "#34d399" } },
        { name: "BB sup", type: "line", data: sc(ind.bbUp), showSymbol: false, lineStyle: { color: "#64748b", width: 1, type: "dashed" }, itemStyle: { color: "#64748b" } },
        { name: "BB inf", type: "line", data: sc(ind.bbLo), showSymbol: false, lineStyle: { color: "#64748b", width: 1, type: "dashed" }, itemStyle: { color: "#64748b" } }
      ]
    });
  }
  function renderExchChart(tickers) {
    var chart = getEchart("exchChart"); if (!chart) return;
    var data = tickers.slice(0, 5);
    chart.setOption({
      animation: false, tooltip: {
        trigger: "item", backgroundColor: "#0d1322", borderColor: "#f5b94233", textStyle: { color: "#e8eefc" },
        formatter: function (p) { return "<b>" + esc(p.name) + "</b><br>Volumen 24h: " + fmtUsd(p.value); }
      },
      grid: { left: 8, right: 18, top: 8, bottom: 4, containLabel: true },
      xAxis: { type: "value", axisLabel: { color: AXCOL, fontSize: 10, formatter: function (v) { return fmtUsd(v); } }, splitLine: { lineStyle: { color: "rgba(148,180,255,.08)" } } },
      yAxis: { type: "category", inverse: true, data: data.map(function (t) { return t.exchange; }), axisLabel: { color: "#e8eefc", fontSize: 11 }, axisLine: { show: false }, axisTick: { show: false } },
      series: [{
        type: "bar", data: data.map(function (t) { return t.volUsd || 0; }), barWidth: "58%",
        itemStyle: { borderRadius: [0, 8, 8, 0], color: { type: "linear", x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: "#f5b942" }, { offset: 1, color: "#22d3ee" }] } },
        label: { show: true, position: "right", color: AXCOL, fontSize: 10, fontFamily: "JetBrains Mono", formatter: function (p) { return fmtUsd(p.value); } }
      }]
    });
  }
  function renderSupplyChart() {
    var chart = getEchart("supplyChart"); if (!chart) return;
    var circ = state.market.circulatingSupply, max = state.market.maxSupply, rest = Math.max(max - circ, 0), pct = (circ / max * 100).toFixed(1);
    chart.setOption({
      animation: false, tooltip: {
        trigger: "item", backgroundColor: "#0d1322", borderColor: "#f5b94233", textStyle: { color: "#e8eefc" },
        formatter: function (p) { return "<b>" + esc(p.name) + "</b><br>" + fmtCompact(p.value) + " NEXA (" + p.percent + "%)"; }
      },
      title: { text: pct + "%", subtext: "minado del\nmáx. 21T", left: "center", top: "42%", textStyle: { color: "#f5b942", fontSize: 26, fontFamily: "JetBrains Mono" }, subtextStyle: { color: AXCOL, fontSize: 11, lineHeight: 16 } },
      series: [{
        type: "pie", radius: ["58%", "82%"], center: ["50%", "50%"], avoidLabelOverlap: true,
        itemStyle: { borderColor: "#090d18", borderWidth: 2 },
        label: { color: "#e8eefc", fontSize: 11, formatter: function (p) { return p.name + "\n" + fmtCompact(p.value); } },
        data: [{ value: circ, name: "Circulante", itemStyle: { color: "#f5b942" } }, { value: rest, name: "Por minar", itemStyle: { color: "#26324e" } }]
      }]
    });
  }

  /* ============ TradingView Pro (Opción B) + Lightweight Hitos ============ */
  var TV_MAP = { "5m": "5", "15m": "15", "60m": "60", "4h": "240", "1d": "D", "1W": "W" };
  var TF_EXPLAIN = { "5m": "Cada vela = 5 minutos", "15m": "Cada vela = 15 minutos", "60m": "Cada vela = 1 hora", "4h": "Cada vela = 4 horas", "1d": "Cada vela = 1 día", "1W": "Cada vela = 1 semana" };

  function initTradingViewWidget(tf) {
    var box = $("tvWidgetBox"); if (!box) return;
    var tvInterval = TV_MAP[tf] || "60";
    if (state.tvLastTf === tvInterval && box.querySelector("iframe")) return;
    if (typeof window.TradingView === "undefined") {
      box.innerHTML = "<div class='empty' style='margin:30px'>Widget TradingView no cargó (revisa bloqueador); cambia a «📍 NexaTag Hitos &amp; Velas».</div>";
      return;
    }
    state.tvLastTf = tvInterval;
    box.innerHTML = "";
    try {
      new window.TradingView.widget({
        width: "100%",
        height: "100%",
        symbol: "MEXC:NEXAUSDT",
        interval: tvInterval,
        timezone: "Etc/UTC",
        theme: "dark",
        style: "1",
        locale: "es",
        backgroundColor: "#05070d",
        gridColor: "rgba(148, 180, 255, 0.06)",
        hide_top_toolbar: false,
        hide_side_toolbar: false,
        allow_symbol_change: true,
        save_image: true,
        studies: ["STD;EMA", "STD;RSI"],
        container_id: "tvWidgetBox"
      });
      if (state.chartMode === "tv") chartStatus("⚡ TradingView en vivo · MEXC:NEXAUSDT · " + state.tfLabel);
    } catch (e) {
      box.innerHTML = "<div class='empty'>Error iniciando TradingView; alterna a «📍 NexaTag Hitos &amp; Velas».</div>";
    }
  }
  function setChartMode(mode) {
    state.chartMode = mode;
    var tvWrap = $("tvChartWrap"), lwWrap = $("lwChartWrap"), lwCtl = $("lwControls");
    if ($("btnModeTv")) $("btnModeTv").classList.toggle("active", mode === "tv");
    if ($("btnModeLw")) $("btnModeLw").classList.toggle("active", mode === "lw");
    if (tvWrap) tvWrap.style.display = (mode === "tv") ? "" : "none";
    if (lwWrap) lwWrap.style.display = (mode === "lw") ? "" : "none";
    if (lwCtl) lwCtl.style.display = (mode === "lw") ? "inline-flex" : "none";
    if (mode === "tv") {
      initTradingViewWidget(state.tf);
      if ($("tfBadge")) $("tfBadge").textContent = "TRADINGVIEW · " + state.tfLabel;
      chartStatus("⚡ TradingView en vivo · MEXC:NEXAUSDT · " + state.tfLabel);
    } else {
      if ($("tfBadge")) $("tfBadge").textContent = "NEXATAG HITOS · " + state.tfLabel;
      if (!state.chartRefs) initMainChart();
      if (state.chartRefs && state.chartRefs.chart && $("mainChart")) state.chartRefs.chart.resize($("mainChart").clientWidth || 900, $("mainChart").clientHeight || 640);
      if (state.ind) { state.needFit = true; renderMainChart(state.ind); } else { safe(drawChartOverlay); }
    }
  }
  function chartStatus(txt, isErr) {
    var el = $("chartStatus"); if (el) el.textContent = txt;
    var rb = $("chartRetry"); if (rb) rb.style.display = (isErr && state.chartMode === "lw") ? "" : "none";
  }
  function candleLegend(c) {
    var el = $("ohlcLegend"); if (!el) return;
    if (!c) { el.textContent = "—"; return; }
    var chg = c.open ? ((c.close / c.open - 1) * 100) : 0;
    el.innerHTML = "<b>" + new Date(c.time * 1000).toLocaleString("es-ES", { day: "2-digit", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" }) + "</b> · O " + fmtPrice(c.open) + " · H " + fmtPrice(c.high) + " · L " + fmtPrice(c.low) + " · C <b>" + fmtPrice(c.close) + "</b> · Vol " + fmtCompact(c.volume) + " · <span class='" + (chg >= 0 ? "up" : "down") + "'>" + fmtPct(chg) + "</span>";
  }
  var TF_SEC = { "5m": 300, "15m": 900, "60m": 3600, "4h": 14400, "1d": 86400, "1W": 604800 };
  function parsePredPrice(txt) {
    if (!txt) return null;
    var s = String(txt);
    var mPct = s.match(/un\s+(\d+(?:[.,]\d+)?)\s*(?:%|por\s+ciento)\s+(arriba|abajo|al\s+alza|a\s+la\s+baja)/i);
    if (mPct && state.price > 0) {
      var val = parseFloat(mPct[1].replace(",", "."));
      var dn = /abajo|baja/i.test(mPct[2]);
      if (isFinite(val)) return state.price * (1 + (dn ? -val : val) / 100);
    }
    var mSignPct = s.match(/([+-]\d+(?:[.,]\d+)?)\s*(?:%|por\s+ciento)/i);
    if (mSignPct && state.price > 0) {
      var v2 = parseFloat(mSignPct[1].replace(",", "."));
      if (isFinite(v2)) return state.price * (1 + v2 / 100);
    }
    var m = s.match(/\$\s*(0\.\d{4,}|\d+(?:\.\d+)?)/);
    if (m) { var v = parseFloat(m[1]); if (isFinite(v) && v > 0) return v; }
    return null;
  }
  function formatPred7dPct(rawPred, refPrice) {
    var s = String(rawPred || "").trim();
    if (!s || s === "Ver tesis final" || s === "Ver dictamen final") return s;
    if (/comparaci[óo]n\s+con\s+el\s+precio\s+actual/i.test(s)) return s.slice(0, 110);
    var tgt = parsePredPrice(s);
    if (tgt && (refPrice || state.price) > 0) {
      var base = refPrice || state.price, pct = ((tgt / base) - 1) * 100;
      return "un " + Math.abs(pct).toFixed(2) + "% " + (pct >= 0 ? "arriba" : "abajo") + " en comparación con el precio actual (" + fmtPrice(tgt) + ")";
    }
    return s.slice(0, 110);
  }
  function getOracleTarget() {
    var predEl = $("aiPredOracle"), predTxt = predEl ? predEl.textContent : "";
    var p = parsePredPrice(predTxt);
    if (p) {
      var mArr = (aiMemory && aiMemory.oracle) || [];
      var atSec = mArr[0] && mArr[0].at ? Math.floor(mArr[0].at / 1000) + 7 * 86400 : Math.floor(Date.now() / 1000) + 7 * 86400;
      if (atSec <= Math.floor(Date.now() / 1000) + 3600) atSec = Math.floor(Date.now() / 1000) + 7 * 86400;
      return { price: p, time: atSec, source: "Oráculo Aurelio Rex" };
    }
    var ind = state.ind;
    if (ind && state.price > 0) {
      var sig = computeSignal(ind);
      var bias = Math.max(-14, Math.min(18, (sig.score - 50) * 0.22));
      return { price: state.price * (1 + bias / 100), time: Math.floor(Date.now() / 1000) + 7 * 86400, source: "Modelo " + state.tfLabel };
    }
    return null;
  }
  function getFutureChartEvents() {
    var nowSec = Math.floor(Date.now() / 1000);
    var lastSec = (state.candles && state.candles.length) ? state.candles[state.candles.length - 1].time : nowSec;
    var out = [];
    /* 1) Hitos posteriores a la última vela */
    getAllChartEvents().forEach(function (ev) {
      if (ev.time > lastSec) { out.push(Object.assign({}, ev, { future: true })); }
    });
    /* 2) Desbloqueos HODL Vault en vivo desde Rostrum */
    (window.NEXA_FUTURE_UNLOCKS || []).forEach(function (u) {
      if (u.timeSec > lastSec) {
        out.push({ id: u.id, time: u.timeSec, label: u.label + (u.nexaTxt ? (" (" + u.nexaTxt + ")") : ""), kind: "futureVault", future: true });
      }
    });
    /* 3) Próximo cierre diario UTC y semanal */
    var nd = new Date(nowSec * 1000);
    var nextDaySec = Math.floor(Date.UTC(nd.getUTCFullYear(), nd.getUTCMonth(), nd.getUTCDate() + 1, 0, 0, 0) / 1000);
    if (nextDaySec > lastSec) out.push({ id: "fut:day", time: nextDaySec, label: "📅 Cierre Diario UTC", kind: "futureClose", future: true });
    var daysToMon = ((8 - nd.getUTCDay()) % 7) || 7;
    var nextWeekSec = Math.floor(Date.UTC(nd.getUTCFullYear(), nd.getUTCMonth(), nd.getUTCDate() + daysToMon, 0, 0, 0) / 1000);
    if (nextWeekSec > lastSec) out.push({ id: "fut:week", time: nextWeekSec, label: "📆 Cierre Semanal UTC", kind: "futureClose", future: true });
    /* 4) Rutina diaria Consejo + Oráculo si está activa */
    if (typeof dailyCfg !== "undefined" && dailyCfg.enabled && dailyCfg.dailyTime) {
      var hm = dailyCfg.dailyTime.split(":"), dRun = new Date();
      dRun.setHours(parseInt(hm[0] || "20", 10), parseInt(hm[1] || "0", 10), 0, 0);
      if (dRun.getTime() <= Date.now()) dRun.setDate(dRun.getDate() + 1);
      var runSec = Math.floor(dRun.getTime() / 1000);
      if (runSec > lastSec) out.push({ id: "fut:daily", time: runSec, label: "🎨 Envío Arte+Audio Oráculo", kind: "futureDaily", future: true });
    }
    /* 5) Meta 7D del Oráculo */
    var oTgt = getOracleTarget();
    if (oTgt && oTgt.time > lastSec) {
      out.push({ id: "fut:oracle7d", time: oTgt.time, label: "🔮 Meta 7D " + fmtPrice(oTgt.price), kind: "futureOracle", priceTarget: oTgt.price, future: true });
    }
    /* 6) Estimación 2do Halving Nexa (bloque 2,100,000, ~2m/bloq) */
    var curH = (window.NEXA_LIVE && window.NEXA_LIVE.state && window.NEXA_LIVE.state.height) || (CFG.chainSnapshot && CFG.chainSnapshot.height) || 1210772;
    if (curH < 2100000) {
      var halvSec = nowSec + Math.round((2100000 - curH) * 120);
      out.push({ id: "fut:halving2", time: halvSec, label: "⛏️ 2do Halving #2.1M (est.)", kind: "futureHalving", future: true, longTerm: true });
    }
    out.sort(function (a, b) { return a.time - b.time; });
    return out;
  }
  function syncFutureAxis(cds) {
    var refs = state.chartRefs; if (!refs || refs.fallback || !refs.futureAxis || !cds.length) return;
    var lastSec = cds[cds.length - 1].time, step = TF_SEC[state.tf] || 3600;
    var times = {}, pts = [];
    var futHorizon = lastSec + Math.max(step * 36, (state.tf === "1W" ? 12 * 86400 * 7 : 16 * 86400));
    for (var t = lastSec + step; t <= futHorizon; t += step) { times[t] = 1; }
    getFutureChartEvents().forEach(function (ev) {
      if (ev.time > lastSec && ev.time <= lastSec + 40 * 86400) { times[Math.floor(ev.time)] = 1; }
    });
    Object.keys(times).map(Number).sort(function (a, b) { return a - b; }).forEach(function (sec) { pts.push({ time: sec }); });
    refs.futureAxis.setData(pts);
  }
  function evColor(kind) {
    var map = {
      launch: "#f5b942", ath: "#34d399", atl: "#fb7185", release: "#22d3ee", news: "#a5b4fc", newsLive: "#fbbf24",
      futureVault: "#34d399", futureClose: "#94a3b8", futureDaily: "#f5b942", futureOracle: "#c084fc", futureHalving: "#fb923c", futureRoadmap: "#38bdf8"
    };
    return map[kind] || "#f5b942";
  }
  function drawChartOverlay() {
    var cv = $("chartOverlay"), el = $("mainChart"), refs = state.chartRefs;
    if (!cv || !el || !refs || !refs.chart || state.chartMode !== "lw") return;
    var w = el.clientWidth || 800, h = el.clientHeight || 640;
    var dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = w + "px"; cv.style.height = h + "px";
    }
    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!state.candles || !state.candles.length) return;

    var ts = refs.chart.timeScale();
    var cds = state.candles, lastC = cds[cds.length - 1], prevC = cds[Math.max(0, cds.length - 2)];
    var step = Math.max(60, (lastC.time - prevC.time) || TF_SEC[state.tf] || 3600);
    var xLast = ts.timeToCoordinate(lastC.time), xPrev = ts.timeToCoordinate(prevC.time);
    var pxPerSec = (xLast != null && xPrev != null && xLast > xPrev) ? ((xLast - xPrev) / step) : null;

    function xForTime(t) {
      var x = ts.timeToCoordinate(t);
      if (x != null && !isNaN(x)) return x;
      if (xLast != null && pxPerSec != null && t > lastC.time) {
        var est = xLast + (t - lastC.time) * pxPerSec;
        if (est >= -40 && est <= w + 40) return est;
      }
      return null;
    }

    var showFut = !($("tglFuture")) || $("tglFuture").checked;
    var evs = getAllChartEvents().map(function (ev) { return Object.assign({}, ev, { future: false }); });
    if (showFut) {
      getFutureChartEvents().forEach(function (ev) { if (!ev.longTerm) evs.push(ev); });
    }
    evs.sort(function (a, b) { return a.time - b.time; });

    var plotH = h - 28;
    var plotW = w - 82;
    var laneLastX = [-999, -999, -999, -999];
    ctx.font = "600 10.5px 'JetBrains Mono', monospace";

    /* Sombrear zona futura si el presente es visible */
    if (showFut && xLast != null && xLast < plotW) {
      ctx.fillStyle = "rgba(168,85,247,0.035)";
      ctx.fillRect(Math.max(0, xLast), 0, Math.max(0, plotW - Math.max(0, xLast)), plotH);
      ctx.save();
      ctx.strokeStyle = "rgba(245,185,66,0.35)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(xLast, 0); ctx.lineTo(xLast, plotH); ctx.stroke();
      ctx.restore();
    }

    evs.forEach(function (ev) {
      var tTarget = ev.time;
      if (!ev.future) {
        if (tTarget < cds[0].time || tTarget > lastC.time) return;
        var best = cds[0], bd = Infinity;
        for (var i = 0; i < cds.length; i++) { var d = Math.abs(cds[i].time - tTarget); if (d < bd) { bd = d; best = cds[i]; } }
        tTarget = best.time;
      }
      var x = xForTime(tTarget);
      if (x == null || x < 4 || x > plotW) return;

      var col = evColor(ev.kind);
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = ev.future ? 0.78 : 0.55;
      ctx.lineWidth = ev.future ? 1.5 : 1.1;
      ctx.setLineDash(ev.future ? [6, 4] : [4, 4]);
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, plotH);
      ctx.stroke();
      ctx.restore();

      var txt = (ev.future ? "⏳ " : "") + shortLabel(ev.label, 24);
      var tw = ctx.measureText(txt).width + 12;
      var lane = 0;
      for (var l = 0; l < laneLastX.length; l++) { if (x - tw / 2 > laneLastX[l] + 8) { lane = l; break; } lane = (l + 1) % laneLastX.length; }
      var bx = Math.max(4, Math.min(plotW - tw - 4, x - tw / 2));
      var by = 8 + lane * 23;
      laneLastX[lane] = bx + tw;

      ctx.save();
      ctx.fillStyle = "rgba(9,14,26,0.90)";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(bx, by, tw, 18, 6); ctx.fill(); ctx.stroke(); }
      else { ctx.fillRect(bx, by, tw, 18); ctx.strokeRect(bx, by, tw, 18); }
      ctx.fillStyle = ev.future ? "#f3e8ff" : "#e8eefc";
      ctx.fillText(txt, bx + 6, by + 12.5);
      ctx.restore();
    });

    /* Trayectoria proyectada 7D hacia la meta del Oráculo */
    if (showFut && xLast != null) {
      var tgt = getOracleTarget();
      if (tgt && tgt.price > 0) {
        var xTgt = xForTime(tgt.time);
        var yNow = refs.candles.priceToCoordinate(lastC.close);
        var yTgt = refs.candles.priceToCoordinate(tgt.price);
        if (yNow != null && yTgt != null && xTgt != null && xTgt > xLast) {
          ctx.save();
          ctx.strokeStyle = "#c084fc";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(xLast, yNow);
          ctx.quadraticCurveTo((xLast + xTgt) / 2, (yNow + yTgt) / 2 - 12, Math.min(plotW, xTgt), yTgt);
          ctx.stroke();
          if (xTgt <= plotW) {
            ctx.fillStyle = "#c084fc";
            ctx.beginPath(); ctx.arc(xTgt, yTgt, 5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }
    }
  }
  function evTimeSec(ev) {
    if (!ev) return NaN;
    if (ev.time != null && !isNaN(ev.time)) return Math.floor(ev.time);
    if (ev.date) { var s = String(ev.date); var t = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(s) ? (s + "T00:00:00Z") : s); return Math.floor(t / 1000); }
    return NaN;
  }
  function shortLabel(txt, n) { txt = String(txt || "").replace(/\s+/g, " ").trim(); n = n || 34; return txt.length > n ? (txt.slice(0, n - 1) + "…") : txt; }
  var dynChartEvents = (function () { try { var a = JSON.parse(localStorage.getItem("nexatag_chart_events_v1") || "[]"); return Array.isArray(a) ? a.slice(0, 200) : []; } catch (e) { return []; } })();
  function saveDynChartEvents() { try { localStorage.setItem("nexatag_chart_events_v1", JSON.stringify(dynChartEvents.slice(0, 200))); } catch (e) { } }
  function getAllChartEvents() {
    var byKey = {}, list = [];
    function add(ev) {
      var t = evTimeSec(ev); if (isNaN(t) || !ev.label) return;
      var key = (ev.id || (t + "|" + String(ev.label).toLowerCase())); if (byKey[key]) return; byKey[key] = 1;
      list.push({ id: ev.id || key, time: t, date: ev.date || new Date(t * 1000).toISOString(), label: String(ev.label), kind: ev.kind || "news", url: ev.url || null, desc: ev.desc || "", longTerm: !!ev.longTerm });
    }
    (CFG.chartEvents || []).forEach(function (ev) { add(Object.assign({}, ev, { id: "cfg:" + ev.date + ":" + ev.label })); });
    (CFG.roadmapEvents || []).forEach(function (ev) { add(Object.assign({}, ev, { id: "rm:" + ev.date + ":" + ev.label, kind: ev.kind || "futureRoadmap" })); });
    (dynChartEvents || []).forEach(add);
    list.sort(function (a, b) { return a.time - b.time; });
    return list;
  }
  function nearStaticEvent(t) { var hit = false; (CFG.chartEvents || []).forEach(function (ev) { if (Math.abs(evTimeSec(ev) - t) <= 129600) hit = true; }); return hit; }
  function addChartEvent(ev, announce) {
    var t = evTimeSec(ev); if (isNaN(t) || !ev.label) return false;
    var id = ev.id || ("dyn:" + t + ":" + ev.label);
    for (var i = 0; i < dynChartEvents.length; i++) { if (dynChartEvents[i].id === id) return false; }
    if (id.indexOf("cfg:") !== 0 && nearStaticEvent(t)) return false;
    dynChartEvents.unshift({ id: id, time: t, date: ev.date || new Date(t * 1000).toISOString(), label: String(ev.label), kind: ev.kind || "news", url: ev.url || null });
    if (dynChartEvents.length > 200) dynChartEvents.length = 200;
    saveDynChartEvents(); safe(renderEventChips); safe(refreshChartMarkers);
    if (announce) pushRadarAnomaly("evt:" + id, "dev", "HITO 📍", shortLabel(ev.label, 55), fmtDate(t * 1000) + " · Nuevo hito en gráfico.", ev.url);
    return true;
  }
  function cleanCandles(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (c, idx) {
      var t = Math.floor(c.time); if (seen[t] || !(c.close > 0) || isNaN(c.open) || isNaN(c.high) || isNaN(c.low)) return; seen[t] = 1;
      out.push({ time: t, open: +c.open, high: +c.high, low: +c.low, close: +c.close, volume: +c.volume || 0, idx: idx });
    });
    out.sort(function (a, b) { return a.time - b.time; });
    return out;
  }
  function refreshChartMarkers() {
    var refs = state.chartRefs; if (!refs || refs.fallback || !refs.candles || !state.candles.length) return;
    var cds = cleanCandles(state.candles);
    refs.candles.setMarkers([]);
    safe(function () { syncFutureAxis(cds); drawChartOverlay(); });
  }
  function renderEventChips() {
    var box = $("eventChips"); if (!box) return;
    var fut = getFutureChartEvents().slice(0, 18);
    var past = getAllChartEvents().filter(function (ev) {
      var lastSec = (state.candles && state.candles.length) ? state.candles[state.candles.length - 1].time : Math.floor(Date.now() / 1000);
      return ev.time <= lastSec;
    }).sort(function (a, b) { return b.time - a.time; }).slice(0, 14);
    var evs = fut.concat(past);
    state.chipEvents = evs;
    var meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    box.innerHTML = evs.map(function (ev, i) {
      var d = new Date(ev.time * 1000), cls = ev.future ? "evt-chip future" : "evt-chip";
      var dtTxt = d.getUTCDate() + " " + meses[d.getUTCMonth()] + " " + (String(d.getUTCFullYear()).slice(-2)) + (ev.future ? (" " + ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2)) : "");
      var tipAttr = ev.desc ? (" data-tip='" + esc(ev.label + " · " + ev.desc) + "'") : "";
      return "<button type='button' class='" + cls + "' data-evidx='" + i + "'" + tipAttr + ">" + (ev.future ? "⏳ " : "📍 ") + "<b>" + esc(shortLabel(ev.label, 28)) + "</b> · " + dtTxt + "</button>";
    }).join("");
  }
  function jumpToEvent(ev) {
    if (state.chartMode !== "lw") setChartMode("lw");
    var t = evTimeSec(ev); if (isNaN(t)) return;
    var refs = state.chartRefs;
    if (refs && refs.chart && state.candles.length) {
      var t0 = state.candles[0].time, t1 = state.candles[state.candles.length - 1].time, maxFut = t1 + 40 * 86400;
      if (t >= t0 && t <= maxFut) {
        var span = Math.max(86400 * 3, Math.min((t1 - t0) * 0.22, 45 * 86400));
        var fromT = Math.max(t0, Math.min(t - span * 0.45, t1 - span * 0.15));
        var toT = Math.min(maxFut, Math.max(t + span * 0.55, fromT + span));
        try { refs.chart.timeScale().setVisibleRange({ from: fromT, to: toT }); requestAnimationFrame(drawChartOverlay); } catch (e) { }
        return;
      }
      if (t > maxFut) {
        toast("📅 Roadmap Nexa · " + fmtDateTime(t * 1000), ev.label + (ev.desc ? (" — " + ev.desc) : ""));
        return;
      }
    }
    state.pendingEvent = ev;
    document.querySelectorAll(".tf-btn[data-tf]").forEach(function (x) { x.classList.toggle("active", x.getAttribute("data-tf") === "1d"); });
    state.tf = "1d"; state.tfLabel = "1D"; state.needFit = true;
    loadCandles("1d");
  }
  function initMainChart() {
    var el = $("mainChart"); if (!el || typeof window.LightweightCharts === "undefined") return;
    el.innerHTML = "";
    var pf = { type: "price", precision: 10, minMove: 0.0000000001 };
    var chart = window.LightweightCharts.createChart(el, {
      width: el.clientWidth || 900, height: el.clientHeight || 640,
      layout: { background: { type: "solid", color: "transparent" }, textColor: "#8fa0c0", fontFamily: "JetBrains Mono", fontSize: 11 },
      grid: { vertLines: { color: "rgba(148,180,255,.06)" }, horzLines: { color: "rgba(148,180,255,.06)" } },
      rightPriceScale: { visible: true, minimumWidth: 98, borderColor: "rgba(148,180,255,.32)", scaleMargins: { top: 0.08, bottom: 0.14 } },
      timeScale: { borderColor: "rgba(148,180,255,.25)", rightOffset: 26, timeVisible: true, secondsVisible: false },
      crosshair: { vertLine: { color: "#f5b942", labelBackgroundColor: "#f5b942" }, horzLine: { color: "#f5b942", labelBackgroundColor: "#0b0f1a" } }
    });
    var futureAxis = chart.addLineSeries({ color: "rgba(0,0,0,0)", lineWidth: 0, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    var candles = chart.addCandlestickSeries({ upColor: "#34d399", downColor: "#fb7185", wickUpColor: "#34d399", wickDownColor: "#fb7185", borderVisible: false, priceFormat: pf });
    var vol = chart.addHistogramSeries({ priceScaleId: "vol", priceFormat: { type: "volume" } });
    chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    var e20s = chart.addLineSeries({ color: "#22d3ee", lineWidth: 1, priceFormat: pf, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    var e50s = chart.addLineSeries({ color: "#e879f9", lineWidth: 1, priceFormat: pf, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    var bbU = chart.addLineSeries({ color: "#64748b", lineWidth: 1, lineStyle: 2, priceFormat: pf, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    var bbL = chart.addLineSeries({ color: "#64748b", lineWidth: 1, lineStyle: 2, priceFormat: pf, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time || !state.candles.length) return;
      var t = typeof param.time === "number" ? param.time : param.time.timestamp;
      for (var i = state.candles.length - 1; i >= 0; i--) { if (state.candles[i].time === t) { candleLegend(state.candles[i]); return; } }
    });
    chart.timeScale().subscribeVisibleLogicalRangeChange(function () { requestAnimationFrame(drawChartOverlay); });
    chart.timeScale().subscribeVisibleTimeRangeChange(function () { requestAnimationFrame(drawChartOverlay); });
    state.chartRefs = { chart: chart, futureAxis: futureAxis, candles: candles, vol: vol, e20: e20s, e50: e50s, bbU: bbU, bbL: bbL };
  }
  var lastChartOverlayDraw = 0;
  function syncLivePriceToCandle(px) {
    if (!(px > 0) || !state.candles || !state.candles.length) return;
    var n = state.candles.length, last = state.candles[n - 1];
    if (!last) return;
    if (px !== last.close) {
      last.close = px;
      if (px > last.high) last.high = px;
      if (px < last.low) last.low = px;
    }
    var refs = state.chartRefs;
    if (refs && !refs.fallback && refs.candles && state.chartMode === "lw") {
      safe(function () { refs.candles.update({ time: last.time, open: last.open, high: last.high, low: last.low, close: last.close }); });
      var now = Date.now();
      if (now - lastChartOverlayDraw > 900) {
        lastChartOverlayDraw = now;
        requestAnimationFrame(drawChartOverlay);
      }
    }
    safe(function () { candleLegend(last); });
  }
  function renderMainChart(ind) {
    var refs = state.chartRefs; if (!refs || refs.fallback) return;
    var cds = cleanCandles(state.candles);
    refs.candles.setData(cds.map(function (c) { return { time: c.time, open: c.open, high: c.high, low: c.low, close: c.close }; }));
    safe(function () { syncFutureAxis(cds); });
    safe(function () { refs.candles.setMarkers([]); });
    if ($("tglVol") && $("tglVol").checked) {
      refs.vol.setData(cds.map(function (c) { return { time: c.time, value: c.volume, color: c.close >= c.open ? "rgba(52,211,153,.45)" : "rgba(251,113,133,.45)" }; }));
    } else refs.vol.setData([]);
    function line(series, arr, force) {
      var on = force ? true : ($("tglEma") && $("tglEma").checked); if (!on) { series.setData([]); return; }
      var pts = [], seen2 = {};
      cds.forEach(function (c) { var v = arr[c.idx]; if (v == null || isNaN(v) || seen2[c.time]) return; seen2[c.time] = 1; pts.push({ time: c.time, value: v }); });
      series.setData(pts);
    }
    line(refs.e20, ind.ema20); line(refs.e50, ind.ema50);
    var bbOn = $("tglBb") && $("tglBb").checked;
    if (bbOn) { line(refs.bbU, ind.bbUp, true); line(refs.bbL, ind.bbLo, true); } else { refs.bbU.setData([]); refs.bbL.setData([]); }
    if (state.needFit) {
      var total = cds.length;
      if (total > 180) { try { refs.chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, total - 160), to: total + 18 }); } catch (e) { refs.chart.timeScale().fitContent(); } }
      else { refs.chart.timeScale().fitContent(); }
      state.needFit = false;
    }
    if (cds.length) candleLegend(state.candles[state.candles.length - 1]);
    safe(renderEventChips);
    requestAnimationFrame(drawChartOverlay);
  }

  /* ============ MEXC WebSocket 100ms ============ */
  var TF_WS = { "5m": "Min5", "15m": "Min15", "60m": "Min60", "4h": "Hour4", "1d": "Day1", "1W": "Week1" };
  var mexcWs = { ws: null, connected: false, retry: 0, pingTimer: null, subscribedTf: null, lastApplyAt: 0, applyTimer: null, lastDealsRender: 0, lastDepthPing: 0, coreSubbed: false };
  function mexcWsChannel(tf) { var iv = TF_WS[tf]; return iv ? ("spot@public.kline.v3.api.pb@NEXAUSDT@" + iv) : null; }
  function pbVarint(buf, pos) { var r = 0n, s = 0n; while (pos < buf.length) { var b = buf[pos++]; r |= BigInt(b & 127) << s; if (!(b & 128)) break; s += 7n; } return [r, pos]; }
  function pbFields(buf) {
    var out = [], p = 0;
    while (p < buf.length) {
      var t = pbVarint(buf, p); p = t[1]; var fn = Number(t[0] >> 3n), wt = Number(t[0] & 7n);
      if (wt === 0) { var v = pbVarint(buf, p); p = v[1]; out.push([fn, wt, v[0]]); }
      else if (wt === 2) { var l = pbVarint(buf, p); p = l[1]; var len = Number(l[0]); out.push([fn, wt, buf.slice(p, p + len)]); p += len; }
      else if (wt === 5) { out.push([fn, wt, buf.slice(p, p + 4)]); p += 4; }
      else if (wt === 1) { out.push([fn, wt, buf.slice(p, p + 8)]); p += 8; }
      else break;
    }
    return out;
  }
  var pbDec = new TextDecoder();
  function pbStr(b) { return pbDec.decode(b); }
  function setWsBadge(txt, live) { var b = $("wsBadge"); if (b) { b.textContent = txt; b.className = "badge " + (live ? "" : "cy"); } }
  function subscribeMexcWs(tf) {
    var w = mexcWs.ws; if (!w || w.readyState !== 1) return;
    var ch = mexcWsChannel(tf); if (!ch) return;
    try {
      if (mexcWs.subscribedTf && mexcWs.subscribedTf !== tf) w.send(JSON.stringify({ method: "UNSUBSCRIPTION", params: [mexcWsChannel(mexcWs.subscribedTf)] }));
      var params = [ch];
      if (!mexcWs.coreSubbed) {
        params.push("spot@public.aggre.deals.v3.api.pb@100ms@NEXAUSDT");
        params.push("spot@public.aggre.bookTicker.v3.api.pb@100ms@NEXAUSDT");
        params.push("spot@public.aggre.depth.v3.api.pb@100ms@NEXAUSDT");
        mexcWs.coreSubbed = true;
      }
      if (mexcWs.subscribedTf !== tf) { w.send(JSON.stringify({ method: "SUBSCRIPTION", params: params })); mexcWs.subscribedTf = tf; }
    } catch (e) { }
  }
  function applyLiveIndicators(isNewCandle) {
    if (state.candles.length < 30) return;
    var ind = null; safe(function () { ind = computeIndicators(state.candles); state.ind = ind; });
    if (!ind) return;
    var refs = state.chartRefs, last = state.candles[state.candles.length - 1];
    if (refs && !refs.fallback && state.chartMode === "lw") {
      function upd(series, arr) { var v = lastOf(arr); if (v != null) safe(function () { series.update({ time: last.time, value: v }); }); }
      if ($("tglEma") && $("tglEma").checked) { upd(refs.e20, ind.ema20); upd(refs.e50, ind.ema50); }
      if ($("tglBb") && $("tglBb").checked) { upd(refs.bbU, ind.bbUp); upd(refs.bbL, ind.bbLo); }
    }
    safe(function () { renderIndicators(ind); });
    safe(function () { renderGauge(computeSignal(ind)); });
    safe(function () { renderExplosion(computeExplosion(ind)); });
    if (isNewCandle) { safe(function () { renderIndChart(ind); }); safe(function () { autoSignals(ind); }); }
    safe(renderMarket);
  }
  function applyLiveKline(k) {
    var tRaw = Number(k.start), tSec = tRaw > 1e12 ? Math.floor(tRaw / 1000) : Math.floor(tRaw);
    var c = { time: tSec, open: +k.open, high: +k.high, low: +k.low, close: +k.close, volume: +k.volume || 0 };
    if (!(c.close > 0) || !(c.open > 0) || isNaN(c.time)) return;
    var isNew = false;
    if (!state.candles.length) { state.candles.push(c); }
    else {
      var n = state.candles.length, last = state.candles[n - 1];
      if (c.time < last.time) return;
      isNew = c.time > last.time;
      if (isNew) { state.candles.push(c); if (state.candles.length > 5000) state.candles.splice(0, state.candles.length - 5000); }
      else state.candles[n - 1] = c;
    }
    state.price = c.close; state.mexcOk = true; setSource("mexc", true);
    var refs = state.chartRefs;
    if (refs && !refs.fallback && state.chartMode === "lw") {
      safe(function () { refs.candles.update({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close }); });
      if ($("tglVol") && $("tglVol").checked) safe(function () { refs.vol.update({ time: c.time, value: c.volume, color: c.close >= c.open ? "rgba(52,211,153,.45)" : "rgba(251,113,133,.45)" }); });
    }
    safe(function () { candleLegend(c); });
    var now = Date.now();
    if (now - mexcWs.lastApplyAt >= 1500) { mexcWs.lastApplyAt = now; applyLiveIndicators(isNew); if (state.chartMode === "lw") safe(drawChartOverlay); }
    else if (!mexcWs.applyTimer) { mexcWs.applyTimer = setTimeout(function () { mexcWs.applyTimer = null; mexcWs.lastApplyAt = Date.now(); applyLiveIndicators(isNew); if (state.chartMode === "lw") safe(drawChartOverlay); }, 1600); }
  }
  function applyLiveDeals(list) {
    if (!list.length) return;
    var added = 0, newest = null;
    list.forEach(function (d) {
      var key = d.id || (d.time + "-" + d.price + "-" + d.qty);
      if (state.tradeKeys[key]) return; state.tradeKeys[key] = 1;
      var qUsd = d.price * d.qty;
      state.rawTrades.unshift({ id: d.id || null, price: String(d.price), qty: String(d.qty), quoteQty: String(qUsd), time: d.time, tradeType: (d.tt === 1 ? "BID" : "ASK"), isBuyerMaker: (d.tt !== 1) });
      newest = d; added++;
    });
    if (!added) return;
    if (newest && newest.price > 0) { state.price = newest.price; state.mexcOk = true; setSource("mexc", true); syncLivePriceToCandle(state.price); renderMarket(); }
    if (state.rawTrades.length > 300) state.rawTrades.length = 300;
    var now = Date.now();
    if (now - mexcWs.lastDealsRender >= 1200) {
      mexcWs.lastDealsRender = now;
      safe(function () { renderWhales(false); });
      safe(function () { if (state.ind) renderExplosion(computeExplosion(state.ind)); });
    }
  }
  function handleMexcWsData(data) {
    if (typeof data === "string") {
      if (data === "ping") { try { mexcWs.ws.send("pong"); } catch (e) { } return; }
      try { var j = JSON.parse(data); if (j && j.code === 0) setWsBadge("⚡ MEXC WS 100ms · EN VIVO (" + state.tfLabel + ")", true); } catch (e) { }
      return;
    }
    var buf = new Uint8Array(data), wrapper = pbFields(buf);
    for (var i = 0; i < wrapper.length; i++) {
      var fn = wrapper[i][0], wt = wrapper[i][1], v = wrapper[i][2];
      if (wt !== 2) continue;
      if (fn === 308) {
        var k = {}, kf = pbFields(v);
        for (var j = 0; j < kf.length; j++) {
          var f2 = kf[j][0], v2 = kf[j][2];
          if (f2 === 1) k.interval = pbStr(v2); else if (f2 === 2) k.start = v2; else if (f2 === 3) k.open = pbStr(v2);
          else if (f2 === 4) k.close = pbStr(v2); else if (f2 === 5) k.high = pbStr(v2); else if (f2 === 6) k.low = pbStr(v2); else if (f2 === 7) k.volume = pbStr(v2);
        }
        if (k.interval && k.interval !== (TF_WS[state.tf] || "")) continue;
        safe(function () { applyLiveKline(k); });
      } else if (fn === 314) {
        var deals = [], df = pbFields(v);
        for (var m = 0; m < df.length; m++) {
          if (df[m][0] !== 1 || df[m][1] !== 2) continue;
          var d = {}, it = pbFields(df[m][2]);
          for (var q = 0; q < it.length; q++) {
            var f3 = it[q][0], v3 = it[q][2];
            if (f3 === 1) d.price = +pbStr(v3); else if (f3 === 2) d.qty = +pbStr(v3); else if (f3 === 3) d.tt = Number(v3); else if (f3 === 4) d.time = Number(v3); else if (f3 === 5) d.id = pbStr(v3);
          }
          if (d.price > 0 && d.qty > 0) deals.push(d);
        }
        safe(function () { applyLiveDeals(deals); });
      } else if (fn === 315) {
        var bt = {}, bf = pbFields(v);
        for (var b = 0; b < bf.length; b++) { if (bf[b][0] === 1) bt.bid = +pbStr(bf[b][2]); else if (bf[b][0] === 3) bt.ask = +pbStr(bf[b][2]); }
        if (bt.bid > 0 && bt.ask > 0) {
          state.bid = bt.bid; state.ask = bt.ask; state.mexcOk = true; setSource("mexc", true);
          var mid = (bt.bid + bt.ask) / 2;
          if (mid > 0) syncLivePriceToCandle(state.price > 0 ? state.price : mid);
          renderConverter();
        }
      } else if (fn === 313) {
        var nowD = Date.now(); if (state.proxyOk && nowD - mexcWs.lastDepthPing > 3500) { mexcWs.lastDepthPing = nowD; loadDepth(); }
      }
    }
  }
  function scheduleMexcWsReconnect() {
    mexcWs.retry += 1;
    var delay = Math.min(30000, 1000 * Math.pow(2, Math.min(5, mexcWs.retry - 1))) + Math.floor(Math.random() * 400);
    setWsBadge("MEXC WS · reconectando…", false);
    setTimeout(connectMexcWs, delay);
  }
  function connectMexcWs() {
    if (mexcWs.ws && (mexcWs.ws.readyState === 0 || mexcWs.ws.readyState === 1)) return;
    var ws; try { ws = new WebSocket("wss://wbs-api.mexc.com/ws"); } catch (e) { scheduleMexcWsReconnect(); return; }
    mexcWs.ws = ws; try { ws.binaryType = "arraybuffer"; } catch (e) { }
    ws.onopen = function () {
      mexcWs.connected = true; mexcWs.retry = 0; mexcWs.subscribedTf = null; mexcWs.coreSubbed = false;
      subscribeMexcWs(state.tf);
      setWsBadge("⚡ MEXC WS 100ms · EN VIVO (" + state.tfLabel + ")", true);
      if (mexcWs.pingTimer) clearInterval(mexcWs.pingTimer);
      mexcWs.pingTimer = setInterval(function () { try { if (ws.readyState === 1) ws.send(JSON.stringify({ method: "PING" })); } catch (e) { } }, 20000);
    };
    ws.onmessage = function (ev) {
      var d = ev.data;
      if (d instanceof Blob) d.arrayBuffer().then(function (ab) { safe(function () { handleMexcWsData(ab); }); }).catch(function () { });
      else safe(function () { handleMexcWsData(d); });
    };
    ws.onerror = function () { try { ws.close(); } catch (e) { } };
    ws.onclose = function () {
      if (mexcWs.ws === ws) mexcWs.ws = null; mexcWs.connected = false; mexcWs.subscribedTf = null; mexcWs.coreSubbed = false;
      if (mexcWs.pingTimer) { clearInterval(mexcWs.pingTimer); mexcWs.pingTimer = null; }
      setWsBadge("MEXC WS · reconectando…", false); scheduleMexcWsReconnect();
    };
  }

  /* ============ MEXC REST + MTF ============ */
  function parseKlinesRows(rows, seen, out) {
    (rows || []).forEach(function (r) {
      var t = Math.floor(r[0] / 1000); if (seen[t]) return; seen[t] = 1;
      var c = { time: t, open: +r[1], high: +r[2], low: +r[3], close: +r[4], volume: +r[5], takerBuyVol: (r[9] != null ? +r[9] : null) };
      if (c.close > 0) out.push(c);
    });
  }
  function fetchMexcKlines(tf, limitOrPages) {
    var wantPages = (typeof limitOrPages === "object" && limitOrPages && limitOrPages.pages) ? limitOrPages.pages : 1;
    var lim = (typeof limitOrPages === "number") ? limitOrPages : 500;
    var stepMs = (TF_SEC[tf] || 3600) * 1000;
    var seen = {}, out = [];
    return fetchJson("https://api.mexc.com/api/v3/klines?symbol=NEXAUSDT&interval=" + tf + "&limit=" + Math.min(500, lim), 9000, true).then(function (rows) {
      if (!rows || !rows.length) throw new Error("vacío");
      parseKlinesRows(rows, seen, out);
      out.sort(function (a, b) { return a.time - b.time; });
      if (wantPages <= 1 || rows.length < 480) return out;
      function pullPage(pageLeft) {
        if (pageLeft <= 0 || !out.length) return Promise.resolve(out);
        var endMs = (out[0].time * 1000) - 1;
        var startMs = Math.max(1640000000000, endMs - 500 * stepMs);
        var u = "https://api.mexc.com/api/v3/klines?symbol=NEXAUSDT&interval=" + tf + "&startTime=" + startMs + "&endTime=" + endMs + "&limit=500";
        return fetchJson(u, 9000, true).then(function (older) {
          if (!older || !older.length) return out;
          var before = out.length;
          parseKlinesRows(older, seen, out);
          out.sort(function (a, b) { return a.time - b.time; });
          if (out.length === before || older.length < 480) return out;
          return pullPage(pageLeft - 1);
        }).catch(function () { return out; });
      }
      return pullPage(wantPages - 1);
    });
  }
  function fetchCoinGeckoOhlcCached(tf) {
    var days = (tf === "5m" || tf === "15m") ? 1 : (tf === "60m" || tf === "4h") ? 7 : (tf === "1W" ? 365 : 90), cKey = "cg:" + days, c = state.candleCache[cKey];
    if (c && (Date.now() - c.at) < 90000) return Promise.resolve(c.rows);
    return fetchJson("https://api.coingecko.com/api/v3/coins/" + CFG.coinId + "/ohlc?vs_currency=usd&days=" + days, 9000, false).then(function (rows) {
      var seen = {}, out = [];
      (rows || []).forEach(function (r) { var t = Math.floor(r[0] / 1000); if (seen[t]) return; seen[t] = 1; out.push({ time: t, open: +r[1], high: +r[2], low: +r[3], close: +r[4], volume: 0 }); });
      out.sort(function (a, b) { return a.time - b.time; });
      state.candleCache[cKey] = { at: Date.now(), rows: out };
      return out;
    });
  }
  function loadTicker() {
    if (!state.proxyOk) return Promise.resolve();
    return fetchJson("https://api.mexc.com/api/v3/ticker/24hr?symbol=NEXAUSDT", 7000, true).then(function (d) {
      state.prevPrice = state.price; state.price = parseFloat(d.lastPrice);
      var open = parseFloat(d.openPrice); if (open > 0) state.chg24 = (state.price / open - 1) * 100;
      state.market.changes["24h"] = state.chg24;
      state.market.volume24hUsd = parseFloat(d.quoteVolume) || state.market.volume24hUsd;
      state.market.volume24hNexa = parseFloat(d.volume) || state.market.volume24hNexa;
      state.market.high24h = parseFloat(d.highPrice) || state.market.high24h;
      state.market.low24h = parseFloat(d.lowPrice) || state.market.low24h;
      state.bid = parseFloat(d.bidPrice); state.ask = parseFloat(d.askPrice);
      state.mexcOk = true; setSource("mexc", true);
      if (state.price > 0) syncLivePriceToCandle(state.price);
      renderMarket();
    }).catch(function () { });
  }
  function loadCandles(forceTf) {
    var tf = forceTf || state.tf, myReq = (state.candlesReq = (state.candlesReq || 0) + 1);
    var pages = (tf === "1d" ? 4 : tf === "4h" ? 3 : tf === "1W" ? 2 : 2);
    var p = state.proxyOk ? fetchMexcKlines(tf, { pages: pages }) : fetchCoinGeckoOhlcCached(tf);
    return p.then(function (out) {
      if (myReq !== state.candlesReq || !out.length) return;
      state.candles = out; state.wsReadyTf = tf;
      if (state.proxyOk) { state.mexcOk = true; setSource("mexc", true); }
      state.price = out[out.length - 1].close;
      if (state.chartMode === "lw") chartStatus("✅ Velas " + state.tfLabel + " listas · " + out.length + " velas", false);
      afterCandles(state.proxyOk ? "MEXC" : "CoinGecko");
      safe(function () { if (!mexcWs.ws) connectMexcWs(); else subscribeMexcWs(tf); });
    }).catch(function () {
      if (state.proxyOk) {
        fetchCoinGeckoOhlcCached(tf).then(function (out) {
          if (myReq !== state.candlesReq) return;
          state.candles = out; afterCandles("CoinGecko");
        }).catch(function () { });
      }
    });
  }
  function afterCandles(source) {
    if (state.candles.length < 30) return;
    var ind = null; safe(function () { ind = computeIndicators(state.candles); state.ind = ind; });
    if (!ind) return;
    safe(function () { renderIndicators(ind); });
    safe(function () { renderIndChart(ind); });
    safe(function () { var sig = computeSignal(ind); renderGauge(sig); $("signalNote").textContent = "Puntaje " + sig.score + "/100 (" + state.tfLabel + " · " + source + ")."; });
    safe(function () { renderExplosion(computeExplosion(ind)); });
    if (state.chartMode === "lw") safe(function () { renderMainChart(ind); });
    $("indBadge").textContent = "TF " + state.tfLabel;
    var tl = $("tfLabel"); if (tl) tl.textContent = state.tfLabel;
    safe(function () { autoSignals(ind); });
    safe(renderMarket);
    safe(function () { if (!state.localAiInit) { state.localAiInit = true; runLocalAiVoice(false); } });
    if (state.pendingEvent) { var ev = state.pendingEvent; state.pendingEvent = null; state.needFit = false; safe(function () { jumpToEvent(ev); }); }
  }

  var MTF_LIST = [{ tf: "5m", lb: "5m" }, { tf: "15m", lb: "15m" }, { tf: "60m", lb: "1H" }, { tf: "4h", lb: "4H" }, { tf: "1d", lb: "1D" }, { tf: "1W", lb: "1W" }];
  function loadMtfMatrix() {
    var tb = $("mtfBody"); if (!tb) return;
    if (!state.proxyOk) { tb.innerHTML = "<tr><td colspan='8' class='small'>Abre con ABRIR-DASHBOARD.bat para habilitar el escaneo MTF completo.</td></tr>"; return; }
    Promise.all(MTF_LIST.map(function (item) {
      return fetchMexcKlines(item.tf, 100).then(function (cds) {
        if (cds.length < 35) return null;
        var ind = computeIndicators(cds), n = cds.length;
        var st = ind.stDir[n - 1], sqz = ind.sqzOn[n - 1], sqzP = ind.sqzOn[n - 2], rsi = lastOf(ind.rsi), adx = lastOf(ind.adx), vr = ind.volRatio;
        var e20 = lastOf(ind.ema20), e50 = lastOf(ind.ema50), pctB = lastOf(ind.pctB), bbw = lastOf(ind.bbWidth), sk = lastOf(ind.stochK), sd = lastOf(ind.stochD);
        var s20 = cds.slice(-20), s50 = cds.slice(-50);
        var hi20 = Math.max.apply(null, s20.map(function (c) { return c.high; })), lo20 = Math.min.apply(null, s20.map(function (c) { return c.low; }));
        var hi50 = Math.max.apply(null, s50.map(function (c) { return c.high; })), lo50 = Math.min.apply(null, s50.map(function (c) { return c.low; }));
        var midA = s50.slice(0, 25), midB = s50.slice(25);
        var hA = Math.max.apply(null, midA.map(function (c) { return c.high; })), lA = Math.min.apply(null, midA.map(function (c) { return c.low; }));
        var hB = Math.max.apply(null, midB.map(function (c) { return c.high; })), lB = Math.min.apply(null, midB.map(function (c) { return c.low; }));
        var struct = (hB > hA && lB > lA) ? "HH/HL (Alcista)" : (hB < hA && lB < lA) ? "LH/LL (Bajista)" : (hB < hA && lB > lA) ? "Triángulo/Compresión" : (hB > hA && lB < lA) ? "Megáfono/Volatilidad" : "Rango lateral";
        var cvd10 = ind.cvd[n - 1] - ind.cvd[Math.max(0, n - 11)];
        var bull = (st === 1 && (rsi == null || rsi >= 48)), bear = (st === -1 && (rsi == null || rsi <= 52));
        if (!state.mtfBars) state.mtfBars = {};
        state.mtfBars[item.lb] = cds.slice(-12).map(function (c) {
          return [c.open, c.high, c.low, c.close, Math.round(c.volume)].join("/");
        }).join(" | ");
        return {
          tf: item.lb, price: cds[n - 1].close, st: st, sqz: sqz, sqzFire: (sqzP && !sqz), rsi: rsi, adx: adx, vr: vr,
          e20: e20, e50: e50, pctB: pctB, bbw: bbw, atrPct: ind.atrPct, sk: sk, sd: sd, cvd10: cvd10,
          hi20: hi20, lo20: lo20, hi50: hi50, lo50: lo50, struct: struct,
          verdict: sqz ? "SQUEEZE" : (bull ? "ALCISTA" : (bear ? "BAJISTA" : "MIXTO"))
        };
      }).catch(function () { return null; });
    })).then(function (rows) {
      var valid = rows.filter(Boolean); if (!valid.length) return;
      state.mtfSummary = valid;
      var bulls = valid.filter(function (r) { return r.verdict === "ALCISTA"; }).length;
      var bears = valid.filter(function (r) { return r.verdict === "BAJISTA"; }).length;
      var mb = $("mtfBadge"); if (mb) mb.textContent = bulls >= 4 ? "CONFLUENCIA ALCISTA (" + bulls + "/6)" : bears >= 4 ? "CONFLUENCIA BAJISTA (" + bears + "/6)" : "EN VIVO · " + fmtTime(Date.now());
      tb.innerHTML = valid.map(function (r) {
        var stPill = r.st === 1 ? "<span class='pill-sig bull'>▲ ALCISTA</span>" : "<span class='pill-sig bear'>▼ BAJISTA</span>";
        var sqzPill = r.sqz ? "<span class='pill-sig sqz'>SQUEEZE ON</span>" : (r.sqzFire ? "<span class='pill-sig bull'>DISPARO</span>" : "<span class='pill-sig neu'>normal</span>");
        var vCls = r.verdict === "ALCISTA" ? "bull" : r.verdict === "BAJISTA" ? "bear" : r.verdict === "SQUEEZE" ? "sqz" : "neu";
        return "<tr><td class='mono'><b>" + r.tf + "</b></td><td class='num'>" + fmtPrice(r.price) + "</td><td>" + stPill + "</td><td>" + sqzPill + "</td>" +
          "<td class='num'>" + (r.rsi != null ? r.rsi.toFixed(1) : "—") + "</td><td class='num'>" + (r.adx != null ? r.adx.toFixed(1) : "—") + "</td>" +
          "<td class='num'>" + (r.vr != null ? r.vr.toFixed(2) + "×" : "—") + "</td><td><span class='pill-sig " + vCls + "'>" + r.verdict + "</span></td></tr>";
      }).join("");
    });
  }

  function autoSignals(ind) {
    var n = state.candles.length; if (n < 55) return;
    function once(key, kind, title, desc, radarKind, radarBadge) {
      var sigKey = key + "@" + state.candles[n - 1].time; if (state.signalSeen[sigKey]) return; state.signalSeen[sigKey] = 1;
      pushSignal(kind, title, desc);
      if (radarKind) pushRadarAnomaly(sigKey, radarKind, radarBadge || "MERCADO", title, desc);
    }
    var e20a = ind.ema20[n - 2], e20b = ind.ema20[n - 1], e50a = ind.ema50[n - 2], e50b = ind.ema50[n - 1];
    if (e20a != null && e50a != null && e20b != null && e50b != null) {
      if (e20a < e50a && e20b >= e50b) once("emaUp", "buy", "Cruce alcista EMA20/50 (" + state.tfLabel + ")", "EMA20 sobre EMA50.", "market", "CRUCE EMA");
      if (e20a > e50a && e20b <= e50b) once("emaDn", "sell", "Cruce bajista EMA20/50 (" + state.tfLabel + ")", "EMA20 bajo EMA50.", "market", "CRUCE EMA");
    }
    if (ind.sqzOn[n - 2] && !ind.sqzOn[n - 1]) {
      var up = (lastOf(ind.sqzMom) || 0) >= 0;
      once("sqzFire", up ? "buy" : "sell", "TTM Squeeze disparado (" + state.tfLabel + ")", "Impulso " + (up ? "alcista" : "bajista") + ".", "squeeze", "SQUEEZE");
    }
    var vz = lastOf(ind.volZ);
    if (vz != null && vz >= 2.5) {
      var upV = state.candles[n - 1].close >= state.candles[n - 1].open;
      once("volZ", upV ? "buy" : "sell", "Spike volumen Z=" + vz.toFixed(1) + "σ (" + state.tfLabel + ")", "Volumen " + ind.volRatio.toFixed(1) + "× la media.", "market", "VOLUMEN");
    }
  }

  /* ============ CoinGecko, CoinMarketCap & Exchanges ============ */
  function loadCoinGecko() {
    var murl = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=" + CFG.coinId + "&price_change_percentage=1h,24h,7d,14d,30d,1y";
    fetchJson(murl, 9000, state.proxyOk).then(function (arr) {
      var d = arr && arr[0]; if (!d) throw new Error("vacío");
      state.market.marketCap = d.market_cap; state.market.fdv = d.fully_diluted_valuation;
      state.market.rank = d.market_cap_rank; state.market.circulatingSupply = d.circulating_supply || state.market.circulatingSupply;
      state.market.maxSupply = d.max_supply || state.market.maxSupply;
      state.market.ath = d.ath; state.market.atl = d.atl;
      if (d.ath_date) state.market.athDate = d.ath_date.slice(0, 10);
      if (d.atl_date) state.market.atlDate = d.atl_date.slice(0, 10);
      var g = function (k) { var v = d["price_change_percentage_" + k + "_in_currency"]; return (v == null || isNaN(v)) ? null : v; };
      ["1h", "7d", "14d", "30d", "1y"].forEach(function (k) { if (g(k) != null) state.market.changes[k] = g(k); });
      if (!state.mexcOk && g("24h") != null) { state.market.changes["24h"] = g("24h"); state.chg24 = g("24h"); }
      if (!state.mexcOk && d.current_price) state.price = d.current_price;
      state.cgOk = true; setSource("cg", true); renderMarket(); renderSupplyChart();
    }).catch(function () { state.cgOk = false; setSource("cg", false); });

    fetchJson("https://api.coingecko.com/api/v3/coins/" + CFG.coinId + "/tickers?include_exchange_logo=false&depth=true", 9000, state.proxyOk).then(function (d) {
      var seen = {}, list = [];
      (d.tickers || []).forEach(function (t) {
        var name = t.market && t.market.name; if (!name || seen[name]) return; seen[name] = 1;
        list.push({
          exchange: name, pair: (t.base || "NEXA") + "/" + (t.target || "USDT"),
          price: t.converted_last ? t.converted_last.usd : t.last, spreadPct: t.bid_ask_spread_percentage,
          depthUpUsd: t.cost_to_move_up_usd, depthDownUsd: t.cost_to_move_down_usd,
          volUsd: t.converted_volume ? t.converted_volume.usd : 0, url: t.trade_url || "#"
        });
      });
      if (list.length) {
        var tot = list.reduce(function (s, t) { return s + (t.volUsd || 0); }, 0) || 1;
        list.forEach(function (t) { t.volPct = Math.round((t.volUsd || 0) / tot * 1000) / 10; });
        state.tickers = list; renderExchanges(); $("exchBadge").textContent = "EN VIVO · CoinGecko";
        var mexc = list.filter(function (x) { return x.exchange === "MEXC"; })[0];
        if (mexc && mexc.price > 0) {
          list.forEach(function (x) {
            if (x.exchange !== "MEXC" && x.volUsd >= 150 && x.price > 0) {
              var diffPct = Math.abs(x.price - mexc.price) / mexc.price * 100;
              if (diffPct >= 2.0) pushRadarAnomaly("arb:" + x.exchange, "market", "ARBITRAJE", "Spread " + diffPct.toFixed(2) + "% MEXC vs " + x.exchange, fmtPrice(mexc.price) + " vs " + fmtPrice(x.price), x.url);
            }
          });
        }
      }
    }).catch(function () { renderExchanges(); });
  }
  function renderExchanges() {
    var tb = $("exchBody"); if (!tb) return;
    tb.innerHTML = state.tickers.map(function (t) {
      return "<tr><td><a href='" + esc(safeUrl(t.url)) + "' target='_blank' rel='noopener'><b>" + esc(t.exchange) + "</b></a><div class='small mono'>" + esc(t.pair) + "</div></td>" +
        "<td class='num'>" + fmtPrice(t.price) + "</td><td class='num'>" + (t.spreadPct != null ? t.spreadPct.toFixed(2) + "%" : "—") + "</td>" +
        "<td class='num'>" + fmtUsd(t.volUsd) + "<div class='small'>" + (t.volPct != null ? t.volPct + "%" : "") + "</div></td>" +
        "<td class='num small'>↑" + fmtUsd(t.depthUpUsd) + "<br>↓" + fmtUsd(t.depthDownUsd) + "</td></tr>";
    }).join("");
    renderExchChart(state.tickers);
  }

  /* ============ Libro y Ballenas ============ */
  function loadDepth() {
    if (!state.proxyOk) return;
    fetchJson("https://api.mexc.com/api/v3/depth?symbol=NEXAUSDT&limit=20", 7000, true).then(function (d) {
      var bids = d.bids || [], asks = d.asks || [];
      state.depthBids = bids; state.depthAsks = asks;
      var bidUsd = 0, askUsd = 0;
      bids.forEach(function (x) { bidUsd += parseFloat(x[0]) * parseFloat(x[1]); });
      asks.forEach(function (x) { askUsd += parseFloat(x[0]) * parseFloat(x[1]); });
      var tot = bidUsd + askUsd || 1, imbPct = tot ? ((bidUsd - askUsd) / tot * 100) : 0;
      $("bookBarBid").style.width = (bidUsd / tot * 100) + "%"; $("bookBarAsk").style.width = (askUsd / tot * 100) + "%";
      $("bookStats").innerHTML = "Bids <b>" + fmtUsd(bidUsd) + "</b> (" + (bidUsd / tot * 100).toFixed(1) + "%) · Asks <b>" + fmtUsd(askUsd) + "</b> (" + (askUsd / tot * 100).toFixed(1) + "%) · imbalance <b>" + fmtPct(imbPct) + "</b>";
      $("bookBadge").textContent = "EN VIVO · " + fmtTime(Date.now());
      if ($("slip100")) $("slip100").textContent = fmtSlip(estimateSlippage(100, "buy"), "buy");
      if ($("slip500")) $("slip500").textContent = fmtSlip(estimateSlippage(500, "buy"), "buy");
      if ($("slip1000")) $("slip1000").textContent = fmtSlip(estimateSlippage(1000, "buy"), "buy");
      if ($("slipSell500")) $("slipSell500").textContent = fmtSlip(estimateSlippage(500, "sell"), "sell");
      renderConverter();
      safe(renderPosition); safe(renderFragility);
      if (Math.abs(imbPct) >= 65) pushRadarAnomaly("imb:" + Math.sign(imbPct), "market", "IMBALANCE", "Desequilibrio libro MEXC (" + fmtPct(imbPct) + ")", "Bids " + fmtUsd(bidUsd) + " vs Asks " + fmtUsd(askUsd));
      var rows = "";
      for (var i = 0; i < 6; i++) {
        var b = bids[i], a = asks[i];
        rows += "<tr><td class='mono up'>" + (b ? fmtPrice(parseFloat(b[0])) : "—") + "</td><td class='num'>" + (b ? fmtCompact(parseFloat(b[1])) : "—") + "</td><td class='num'>" + (b ? fmtUsd(parseFloat(b[0]) * parseFloat(b[1])) : "—") + "</td>" +
          "<td class='mono down'>" + (a ? fmtPrice(parseFloat(a[0])) : "—") + "</td><td class='num'>" + (a ? fmtCompact(parseFloat(a[1])) : "—") + "</td><td class='num'>" + (a ? fmtUsd(parseFloat(a[0]) * parseFloat(a[1])) : "—") + "</td></tr>";
      }
      $("bookBody").innerHTML = rows;
    }).catch(function () { });
  }
  function loadTrades() {
    if (!state.proxyOk) return;
    fetchJson("https://api.mexc.com/api/v3/trades?symbol=NEXAUSDT&limit=50", 7000, true).then(function (rows) {
      if (!rows || !rows.length) throw new Error("vacío");
      state.rawTrades = rows.slice().sort(function (a, b) { return b.time - a.time; });
      renderWhales(!state.tradesLoaded);
      safe(function () { if (state.ind) renderExplosion(computeExplosion(state.ind)); });
      state.tradesLoaded = true;
    }).catch(function () { });
  }
  function renderWhales(isFirst) {
    var thr = parseFloat($("whaleThreshold").value || "10"); if (isNaN(thr) || thr < 0) thr = 10;
    var buyUsd = 0, sellUsd = 0;
    state.rawTrades.forEach(function (t) { var q = parseFloat(t.quoteQty || 0); var isBuy = (t.tradeType === "BID" || t.isBuyerMaker === false); if (isBuy) buyUsd += q; else sellUsd += q; });
    $("whaleStats").textContent = "Compras " + fmtUsd(buyUsd) + " · Ventas " + fmtUsd(sellUsd) + " (" + state.rawTrades.length + " ops)";
    var whales = state.rawTrades.filter(function (t) { return parseFloat(t.quoteQty || 0) >= thr; });
    $("whaleBadge").textContent = whales.length + " ≥ $" + thr + " (EN VIVO)";
    if (!whales.length) { $("whaleFeed").innerHTML = "<div class='empty'>Sin ops ≥ $" + thr + " en las últimas " + state.rawTrades.length + ".</div>"; return; }
    $("whaleFeed").innerHTML = whales.slice(0, 30).map(function (t) {
      var isBuy = (t.tradeType === "BID" || t.isBuyerMaker === false), q = parseFloat(t.quoteQty || 0), qty = parseFloat(t.qty || 0);
      var key = "w_" + t.time + "_" + t.price + "_" + t.qty;
      var isNew = !state.tradeKeys[key]; state.tradeKeys[key] = 1;
      if (isNew && !isFirst && q >= thr) {
        pushRadarAnomaly(key, "whale", "MEXC TAPE",
          (isBuy ? "🟢 Compra agresora " : "🔴 Venta agresora ") + fmtUsd(q),
          "Precio " + fmtPrice(parseFloat(t.price)) + " en libro MEXC", null,
          { origin: "MEXC Spot", nexaTxt: fmtCompact(qty) + " NEXA", usdVal: q, at: t.time });
        if (q >= Math.max(thr * 2.5, 30)) pushSignal(isBuy ? "buy" : "sell", "Ballena " + (isBuy ? "comprando" : "vendiendo") + " " + fmtUsd(q), fmtCompact(qty) + " NEXA @ " + fmtPrice(parseFloat(t.price)));
      }
      return "<div class='sig " + (isBuy ? "buy" : "sell") + "'><div class='t'>" + fmtDateTime(t.time) + " · MEXC</div>" +
        "<div class='h'>" + (isBuy ? "🟢 COMPRA " : "🔴 VENTA ") + fmtUsd(q) + "</div>" +
        "<div class='d'>" + fmtCompact(qty) + " NEXA @ " + fmtPrice(parseFloat(t.price)) + "</div></div>";
    }).join("");
  }

  /* ============ LAS VOCES DE LA IA (con memoria persistente) ============ */
  function lsGet(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  var COUNCIL_VOICES = ["local", "gemini", "nvidia", "groq", "groq_qwen", "openrouter"];
  var AI_VOICES_ALL = ["local", "gemini", "nvidia", "groq", "groq_qwen", "openrouter", "oracle"];
  var AI_REMOTE_LIST = ["gemini", "nvidia", "groq", "groq_qwen", "openrouter"];
  var CHARACTER_META = {
    local: { name: "Kairo Vance", role: "Estratega Cuántico", expertise: "Microestructura cuantitativa, Squeeze & Orderflow", voiceName: "Gemini · Fenrir" },
    gemini: { name: "Iris Solís", role: "Cronista de Ecosistema", expertise: "Ecosistema Nexa, GitLab, Foro y Catalizadores", voiceName: "Gemini · Aoede" },
    nvidia: { name: "Soren Kael", role: "Ingeniero de Volatilidad", expertise: "Compresión de Volatilidad, SuperTrend & MTF", voiceName: "Gemini · Orus" },
    groq: { name: "Dante Vex", role: "Cazador de Ballenas", expertise: "Tape Reading, Ballenas MEXC & Trampas de Liquidez", voiceName: "Gemini · Puck" },
    groq_qwen: { name: "Lin Mei", role: "Estratega Macro & Wyckoff", expertise: "Fases Wyckoff, Halving & Correlación BTC", voiceName: "Gemini · Leda" },
    openrouter: { name: "Nyx Sterling", role: "Auditora Contrarian", expertise: "Tesis Contrarian y Asimetría Riesgo/Beneficio", voiceName: "Gemini · Kore" },
    oracle: { name: "Aurelio Rex", role: "El Oráculo Supremo", expertise: "Potencial Nexa, trabajo de desarrolladores, anomalías deducibles, patrones quirúrgicos, auditoría y aprendizaje de su historial", voiceName: "Gemini · Charon" }
  };
  var NEXA_DOSSIER = [
    "DOSSIER PROYECTO NEXA ($NEXA):",
    "- Origen & Núcleo Técnico: Creada por el equipo de Bitcoin Unlimited (Andrew Stone @gandrewstone, Peter Rizun, Andrea Suisani / sickpig, dev org gitlab.com/nexa). Red PoW UTXO de Capa 1 diseñada para escalar a escala global (>100k TPS con aceleración hardware y herencia Graphene/Xthin).",
    "- Contratos y Tokens L1: Arquitectura P2ST (Pay-to-Script-Template) + lenguaje NexScript + Tokens Nativos y NFTs directos en capa 1 (sin VM lenta ni tarifas impredecibles).",
    "- Minería & Emisión: Algoritmo NexaPoW (firma Schnorr + hash optimizado GPU/FPGA), bloques cada ~2 min, halving cada ~4 años (recompensa inicial 10M NEXA/bloque), suministro máximo 21 Trillones (~11.30T en circulación). Ecosistema clave: Wally Wallet, explorador/indexer Rostrum (fork Fulcrum), Otoplo, Tokenize y research Tailstorm."
  ].join("\n");

  var aiKeys = lsGet("nexatag_ai_keys_v1", { gemini: "", nvidia: "", nvidiaModel: "nvidia/nemotron-3.5-super-vl-120b-a12b", groq: "", groq_qwen: "", openrouter: "", oracle: "", oracleModel: "nvidia|nvidia/nemotron-3-ultra-550b-a55b" });
  var SECRET_MASK_JS = "••••••••••";
  var serverHasKey = {}; /* presencia de claves guardadas SOLO en el servidor (el GET ya no devuelve los valores) */
  function persistAiKeys() {
    if (state.proxyOk) { try { localStorage.removeItem("nexatag_ai_keys_v1"); } catch (e) { } }
    else lsSet("nexatag_ai_keys_v1", aiKeys);
  }
  function aiKeyPayload() {
    var out = {};
    Object.keys(aiKeys).forEach(function (k) { out[k] = aiKeys[k]; });
    Object.keys(serverHasKey).forEach(function (p) { if (serverHasKey[p] && !String(out[p] || "").trim()) out[p] = SECRET_MASK_JS; });
    return out;
  }
  if (!aiKeys.oracleModel || /^(github|cerebras|sambanova)\|/.test(aiKeys.oracleModel)) aiKeys.oracleModel = "nvidia|nvidia/nemotron-3-ultra-550b-a55b";
  if (!aiKeys.nvidiaModel || aiKeys.nvidiaModel === "mistralai/mistral-large-4-1t-a52b" || aiKeys.nvidiaModel === "moonshotai/kimi-k3.1-pro") aiKeys.nvidiaModel = "nvidia/nemotron-3.5-super-vl-120b-a12b";
  var aiMemory = lsGet("nexatag_ai_mem_v1", { local: [], gemini: [], nvidia: [], groq: [], groq_qwen: [], openrouter: [], oracle: [] });

  function isCouncilVoiceReady(v) {
    var cap = v.charAt(0).toUpperCase() + v.slice(1);
    var out = $("aiOut" + cap);
    var txt = (out && out.value || "").trim();
    return !!(txt && txt.indexOf("⏳") !== 0 && txt.indexOf("⚠️") !== 0 && txt.length > 80);
  }
  function updateOracleGate() {
    var readyCount = COUNCIL_VOICES.filter(isCouncilVoiceReady).length;
    var unlocked = (readyCount === COUNCIL_VOICES.length);
    var btn = $("btnRunOracle"), locBtn = $("btnRunOracleLocal"), badge = $("aiBadgeOracle"), gate = $("oracleGateBadge");
    if (btn) {
      btn.disabled = !unlocked;
      btn.textContent = unlocked ? "🔮 Invocar a Aurelio Rex (El Oráculo)" : ("🔒 Invocar al Oráculo (" + readyCount + "/6)");
    }
    if (locBtn) { locBtn.disabled = !unlocked; }
    if (gate) {
      gate.textContent = unlocked ? "✅ 6/6 Consejo listo" : ("🔒 Consejo " + readyCount + "/6");
      gate.style.color = unlocked ? "var(--green)" : "var(--amber)";
      gate.style.borderColor = unlocked ? "rgba(52,211,153,.45)" : "rgba(251,191,36,.4)";
    }
    if (badge && (badge.textContent.indexOf("BLOQUEADO") === 0 || badge.textContent === "DESBLOQUEADO" || badge.textContent === "LISTO")) {
      badge.textContent = unlocked ? "DESBLOQUEADO (6/6)" : ("BLOQUEADO (" + readyCount + "/6)");
    }
    return unlocked;
  }
  function setSemaPill(elId, stateWord) {
    var el = $(elId); if (!el) return;
    var w = (stateWord || "").toUpperCase();
    var cls = /ALCISTA|BULL|COMPRA/.test(w) ? "bull" : (/BAJISTA|BEAR|VENTA/.test(w) ? "bear" : "neu");
    var txt = cls === "bull" ? "ALCISTA" : (cls === "bear" ? "BAJISTA" : "NEUTRO");
    el.className = "sema-pill " + cls;
    el.innerHTML = "<i></i>" + txt;
  }
  function parseAndApplySema(voiceKey, reportText, fallbackScore) {
    var cap = voiceKey.charAt(0).toUpperCase() + voiceKey.slice(1);
    var t = String(reportText || "");
    var mS = t.match(/SEM[ÁA]FORO\s+CORTO\s*:?\s*(ALCISTA|BAJISTA|NEUTRO)/i);
    var mM = t.match(/SEM[ÁA]FORO\s+MEDIANO\s*:?\s*(ALCISTA|BAJISTA|NEUTRO)/i);
    var mL = t.match(/SEM[ÁA]FORO\s+LARGO\s*:?\s*(ALCISTA|BAJISTA|NEUTRO)/i);
    var fbS = (fallbackScore >= 56) ? "ALCISTA" : (fallbackScore <= 44 ? "BAJISTA" : "NEUTRO");
    var fbM = /alcista|acumulaci[óo]n|ruptura/i.test(t) ? "ALCISTA" : (/bajista|distribuci[óo]n|ca[ií]da/i.test(t) ? "BAJISTA" : "NEUTRO");
    setSemaPill("aiSemaShort" + cap, mS ? mS[1] : fbS);
    setSemaPill("aiSemaMid" + cap, mM ? mM[1] : fbM);
    setSemaPill("aiSemaLong" + cap, mL ? mL[1] : "ALCISTA");
  }
  var oracleThinkTimer = null;
  var oracleProgressVal = 0;
  function renderOracleFill(pct, msg) {
    var fill = $("oracleProgressFill"), pctEl = $("oracleProgressPct"), sub = $("oracleThinkSub");
    oracleProgressVal = Math.max(0, Math.min(100, pct));
    if (fill) fill.style.width = oracleProgressVal.toFixed(0) + "%";
    if (pctEl) pctEl.textContent = Math.round(oracleProgressVal) + "%";
    if (sub && msg) sub.textContent = msg;
  }
  function setOracleThinking(on, statusMsg) {
    var wrap = $("oracleOutWrap"), ov = $("oracleThinkOverlay"), btn = $("btnRunOracle");
    if (oracleThinkTimer) { clearInterval(oracleThinkTimer); oracleThinkTimer = null; }
    if (on) {
      if (wrap) {
        wrap.classList.add("is-thinking");
        safe(function () { wrap.scrollIntoView({ behavior: "smooth", block: "center" }); });
      }
      if (ov) ov.setAttribute("aria-hidden", "false");
      if (btn) {
        btn.classList.add("is-thinking-btn");
        btn.disabled = true;
        btn.textContent = "✦ Aurelio Rex analizando…";
      }
      renderOracleFill(8, statusMsg || "Consultando a Aurelio Rex…");
      oracleThinkTimer = setInterval(function () {
        var step = oracleProgressVal < 40 ? 6.5 : oracleProgressVal < 72 ? 3.2 : 1.1;
        renderOracleFill(Math.min(92, oracleProgressVal + step));
      }, 420);
      return;
    }
    if (wrap && wrap.classList.contains("is-thinking")) {
      renderOracleFill(100, "Veredicto completado");
      setTimeout(function () {
        if (oracleThinkTimer) return;
        if (wrap) wrap.classList.remove("is-thinking");
        if (ov) ov.setAttribute("aria-hidden", "true");
        renderOracleFill(0, "");
      }, 360);
    } else {
      if (wrap) wrap.classList.remove("is-thinking");
      if (ov) ov.setAttribute("aria-hidden", "true");
    }
    if (btn) {
      btn.classList.remove("is-thinking-btn");
      updateOracleGate();
    }
  }

  function applyAiKeyInputs() {
    ["Gemini", "Nvidia", "Groq", "Groq_qwen", "Openrouter", "Oracle"].forEach(function (cap) {
      var low = cap.toLowerCase(), inp = $("aiKey" + cap), badge = $("aiBadge" + cap);
      var effectiveVal = aiKeys[low] || (low === "groq_qwen" ? aiKeys.groq : "");
      var hasKey = !!effectiveVal || !!serverHasKey[low] || (low === "groq_qwen" && !!serverHasKey.groq);
      if (inp && effectiveVal) { inp.value = effectiveVal; }
      if (inp && hasKey && !effectiveVal) inp.placeholder = "Clave guardada en el servidor ✓ — pega una nueva para reemplazarla";
      if (badge && hasKey && (badge.textContent === "LISTA PARA KEY" || badge.textContent === "LISTO")) {
        badge.textContent = "KEY CARGADA ✓";
      }
    });
  }
  function saveServerAiKeys() {
    if (!state.proxyOk) return;
    fetch("/api/ai/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(aiKeyPayload()) }).catch(function () { });
  }
  var _keysSaveTimer = null;
  function saveServerAiKeysSoon() {
    // Debounce al teclear claves: 1 POST por pausa, no uno por tecla.
    if (_keysSaveTimer) clearTimeout(_keysSaveTimer);
    _keysSaveTimer = setTimeout(saveServerAiKeys, 600);
  }
  function loadServerAiKeys() {
    if (!state.proxyOk) return Promise.resolve();
    return fetch("/api/ai/keys").then(function (r) { return r.ok ? r.json() : null; }).then(function (k) {
      if (k && typeof k === "object") {
        if (k._set && typeof k._set === "object") Object.keys(k._set).forEach(function (p) { serverHasKey[p] = !!k._set[p]; });
        ["gemini", "nvidia", "groq", "groq_qwen", "openrouter", "sambanova", "mistral", "oracle"].forEach(function (p) {
          if (k[p] && k[p] !== SECRET_MASK_JS && !aiKeys[p]) aiKeys[p] = k[p];
          else if (k[p] === SECRET_MASK_JS) serverHasKey[p] = true;
        });
        if (k.nvidiaModel) aiKeys.nvidiaModel = k.nvidiaModel;
        if (k.oracleModel) aiKeys.oracleModel = k.oracleModel;
        if (!aiKeys.groq_qwen && aiKeys.groq) aiKeys.groq_qwen = aiKeys.groq;
        persistAiKeys();
        if ($("nvidiaModel") && aiKeys.nvidiaModel) $("nvidiaModel").value = aiKeys.nvidiaModel;
        if ($("oracleModel") && aiKeys.oracleModel) $("oracleModel").value = aiKeys.oracleModel;
        applyAiKeyInputs();
      }
    }).catch(function () { });
  }
  function isValidAiEntry(e) {
    if (!e || !e.report) return false;
    var r = String(e.report).trim();
    if (r.length <= 60) return false;
    if (/^(?:Here'?s a thinking process|Thinking Process)\b/i.test(r)) return false;
    return true;
  }
  function loadServerAiMemory() {
    if (!state.proxyOk) return Promise.resolve();
    return fetch("/api/ai/memory").then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
      if (m && typeof m === "object") {
        AI_VOICES_ALL.forEach(function (k) {
          if (Array.isArray(m[k])) {
            var cleanArr = m[k].filter(isValidAiEntry);
            if (cleanArr.length > (aiMemory[k] || []).filter(isValidAiEntry).length) aiMemory[k] = cleanArr;
          }
        });
        lsSet("nexatag_ai_mem_v1", aiMemory);
        updateAiMemoryBadges();
        safe(function () { renderPredTrack(false); });
      }
    }).catch(function () { });
  }
  function saveAiMemoryEntry(voice, entry) {
    if (!aiMemory[voice]) aiMemory[voice] = [];
    aiMemory[voice].unshift(entry);
    if (aiMemory[voice].length > 20) aiMemory[voice].length = 20;
    lsSet("nexatag_ai_mem_v1", aiMemory);
    if (state.proxyOk) {
      fetch("/api/ai/memory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(aiMemory) }).catch(function () { });
    }
    updateAiMemoryBadges();
    safe(function () { renderPredTrack(false); });
  }
  function updateAiMemoryBadges() {
    var tot = 0;
    AI_VOICES_ALL.forEach(function (v) {
      var arr = (aiMemory[v] || []).filter(isValidAiEntry); tot += arr.length;
      var cap = v.charAt(0).toUpperCase() + v.slice(1);
      var el = $("aiMem" + cap); if (el) el.textContent = "Memoria: " + arr.length + " registro(s)";
      if (arr[0] && $("aiPred" + cap) && $("aiPred" + cap).textContent === "—") $("aiPred" + cap).textContent = formatPred7dPct(arr[0].pred7d, arr[0].price);
      if (arr[0] && $("aiOut" + cap) && !$("aiOut" + cap).value) {
        $("aiOut" + cap).value = arr[0].report || "";
        parseAndApplySema(v, arr[0].report || "", 50);
      }
    });
    var ms = $("aiMemorySummary");
    if (ms) ms.textContent = "Memoria histórica activa: " + tot + " análisis guardados (cada miembro compara sus tesis previas contra la evolución real de $NEXA).";
    updateOracleGate();
  }
  /* ===== Medidor de Energía & Enfriamiento de APIs + Redistribución de Expertiz ===== */
  var API_COOLDOWN_MS = {
    gemini: 18000, nvidia: 24000, groq: 16000, groq_qwen: 16000, openrouter: 22000, oracle: 28000, voice: 10000
  };
  var API_HEAT_LABELS = {
    gemini: "Iris Gemini", nvidia: "Soren NVIDIA", groq: "Dante Groq", groq_qwen: "Lin Mei Qwen",
    openrouter: "Nyx OpenRouter", oracle: "Aurelio Oráculo", voice: "Voz Neural"
  };
  var apiHeat = lsGet("nexatag_api_heat_v1", {});
  function consumeApiEnergy(apiId) {
    var cd = API_COOLDOWN_MS[apiId] || 18000;
    apiHeat[apiId] = Date.now() + cd;
    lsSet("nexatag_api_heat_v1", apiHeat);
    safe(renderApiEnergyMeter);
  }
  function renderApiEnergyMeter() {
    var now = Date.now(), keysList = Object.keys(API_COOLDOWN_MS);
    var totalWeight = 0, usedWeight = 0, maxRemSec = 0, coolingNames = [];
    var chipsHtml = "";
    keysList.forEach(function (k) {
      var cd = API_COOLDOWN_MS[k];
      totalWeight += cd;
      var remMs = Math.max(0, (apiHeat[k] || 0) - now);
      usedWeight += Math.min(cd, remMs);
      var remSec = Math.ceil(remMs / 1000);
      if (remSec > maxRemSec) maxRemSec = remSec;
      var cls = remSec === 0 ? "ready" : (remSec > Math.ceil(cd / 2000) ? "hot" : "cooling");
      if (remSec > 0) coolingNames.push((API_HEAT_LABELS[k] || k) + " " + remSec + "s");
      chipsHtml += "<span class='api-chip " + cls + "'>" + esc(API_HEAT_LABELS[k] || k) + ": " + (remSec === 0 ? "100% ✓" : (remSec + "s")) + "</span>";
    });
    var pct = totalWeight > 0 ? Math.max(0, Math.min(100, Math.round((1 - (usedWeight / totalWeight)) * 100))) : 100;
    if (maxRemSec > 0 && pct === 100) pct = 99;
    var bar = $("apiEnergyBar"), pctEl = $("apiEnergyPct"), txtEl = $("apiCooldownTxt"), chipsEl = $("apiHeatChips"), btnAll = $("aiAnalyzeAllBtn");
    if (pctEl) pctEl.textContent = pct + "%";
    if (bar) {
      bar.style.width = pct + "%";
      bar.className = "api-energy-fill" + (pct < 45 ? " hot" : (pct < 100 ? " warm" : ""));
    }
    if (txtEl) {
      if (pct >= 100 && maxRemSec === 0) {
        txtEl.style.color = "var(--green)";
        txtEl.textContent = "✅ 100% cargada · Todas las APIs frías y listas para invocar";
      } else {
        var mm = String(Math.floor(maxRemSec / 60)).padStart(2, "0"), ss = String(maxRemSec % 60).padStart(2, "0");
        txtEl.style.color = pct < 45 ? "var(--red)" : "var(--amber)";
        txtEl.textContent = "⏱ Vuelve al 100% en " + mm + ":" + ss + " · Enfriando: " + coolingNames.slice(0, 3).join(", ");
      }
    }
    if (chipsEl) chipsEl.innerHTML = chipsHtml;
    if (btnAll) btnAll.classList.toggle("is-ready-pulse", pct >= 100 && maxRemSec === 0);
  }
  function getAbsentExpertiseNote(currentProvider) {
    var missing = [];
    AI_REMOTE_LIST.forEach(function (p) {
      if (p === currentProvider) return;
      var cap = p.charAt(0).toUpperCase() + p.slice(1);
      var k = ($("aiKey" + cap) && $("aiKey" + cap).value.trim()) || aiKeys[p] || (p === "groq_qwen" ? aiKeys.groq : "") || "";
      var badgeTxt = ($("aiBadge" + cap) && $("aiBadge" + cap).textContent) || "";
      if (!k || badgeTxt === "ERROR") missing.push(CHARACTER_META[p].name + " (" + CHARACTER_META[p].expertise + ")");
    });
    if (!missing.length) return "";
    return "REDISTRIBUCIÓN DE EXPERTIZ ACTIVA: cubre también el enfoque de los participantes ausentes hoy: " + missing.join(" | ");
  }

  function buildSurgicalChartTelemetry() {
    var ind = state.ind, cds = state.candles || [], n = cds.length;
    if (!ind || n < 30) return "Velas cargando; sin serie completa todavía.";
    var e20 = lastOf(ind.ema20), e50 = lastOf(ind.ema50), rsi = lastOf(ind.rsi), rsiP = ind.rsi[n - 4];
    var macd = lastOf(ind.macd), sigM = lastOf(ind.macdSignal), hist = lastOf(ind.macdHist), histP = ind.macdHist[n - 3];
    var pctB = lastOf(ind.pctB), bbw = lastOf(ind.bbWidth), stVal = lastOf(ind.supertrend), stDir = ind.stDir[n - 1];
    var adx = lastOf(ind.adx), pdi = lastOf(ind.pdi), ndi = lastOf(ind.ndi), sk = lastOf(ind.stochK), sd = lastOf(ind.stochD);
    var sqzOn = ind.sqzOn[n - 1], sqzP = ind.sqzOn[n - 2], sqzMom = lastOf(ind.sqzMom), sqzMomP = ind.sqzMom[n - 3];
    var vz = lastOf(ind.volZ), vr = ind.volRatio, roc14 = ind.roc14;
    var cvd10 = ind.cvd[n - 1] - ind.cvd[Math.max(0, n - 11)], cvd30 = ind.cvd[n - 1] - ind.cvd[Math.max(0, n - 31)];
    var obv10 = ind.obv[n - 1] - ind.obv[Math.max(0, n - 11)], obv30 = ind.obv[n - 1] - ind.obv[Math.max(0, n - 31)];
    var bbwList = ind.bbWidth.filter(function (x) { return x != null; }), bbwPct = bbw != null ? pctRank(bbwList, bbw) : null;

    var s20 = cds.slice(-20), s50 = cds.slice(-50), s100 = cds.slice(-100);
    var hi20 = Math.max.apply(null, s20.map(function (c) { return c.high; })), lo20 = Math.min.apply(null, s20.map(function (c) { return c.low; }));
    var hi50 = Math.max.apply(null, s50.map(function (c) { return c.high; })), lo50 = Math.min.apply(null, s50.map(function (c) { return c.low; }));
    var hi100 = Math.max.apply(null, s100.map(function (c) { return c.high; })), lo100 = Math.min.apply(null, s100.map(function (c) { return c.low; }));
    var fibPos = (hi50 > lo50) ? ((state.price - lo50) / (hi50 - lo50) * 100) : 50;
    var atr7Pct = ind.atrPct != null ? (ind.atrPct * Math.sqrt(7)) : null;

    var crosses = [];
    if (e20 && e50) crosses.push("Spread EMA20/EMA50 = " + fmtPct((e20 / e50 - 1) * 100) + (Math.abs(e20 / e50 - 1) < 0.008 ? " (INMINENCIA CRUCE EMA20×EMA50)" : ""));
    if (sqzOn && bbwPct != null && bbwPct <= 0.25) crosses.push("CRUCE EXPLOSIVO: TTM Squeeze ON + Ancho BB en percentil " + Math.round(bbwPct * 100) + "% (compresión extrema -> expansión próxima)");
    if (sqzP && !sqzOn) crosses.push("DISPARO SQUEEZE RECIENTE (" + (sqzMom >= 0 ? "impulso alcista" : "impulso bajista") + ")");
    if (sk != null && sd != null) crosses.push("StochRSI %K/" + Math.round(sk) + " vs %D/" + Math.round(sd) + " (" + (sk > sd ? "cruce alcista" : "cruce bajista") + ")");
    var chg10 = n >= 11 ? ((cds[n - 1].close / cds[n - 11].close - 1) * 100) : 0;
    if (chg10 < 0 && cvd10 > 0) crosses.push("DIVERGENCIA DE FLUJO (ABSORCIÓN): precio 10v " + fmtPct(chg10) + " mientras CVD +" + fmtCompact(cvd10) + " (manos fuertes absorbiendo oferta)");
    if (chg10 > 0 && cvd10 < 0) crosses.push("DIVERGENCIA BAJISTA DE FLUJO: precio 10v " + fmtPct(chg10) + " pero CVD " + fmtCompact(cvd10) + " (posible distribución / trampa compradora)");
    if (ind.vwap && Math.abs(state.price / ind.vwap - 1) <= 0.015) crosses.push("PRECIO TESTEANDO VWAP 24v (" + fmtPrice(ind.vwap) + "): punto pivote institucional");
    if (adx != null && adx >= 25) crosses.push("RÉGIMEN DE TENDENCIA CONFIRMADO: ADX " + adx.toFixed(1) + " con " + (pdi >= ndi ? "DI+ (" + pdi.toFixed(1) + ") > DI- (" + ndi.toFixed(1) + ")" : "DI- (" + ndi.toFixed(1) + ") > DI+ (" + pdi.toFixed(1) + ")"));
    else if (adx != null) crosses.push("RÉGIMEN LATERAL / ACUMULACIÓN-DISTRIBUCIÓN: ADX " + adx.toFixed(1) + " (<25)");

    var tape = cds.slice(-18).map(function (c) {
      var body = c.high > c.low ? Math.abs(c.close - c.open) / (c.high - c.low) : 0;
      return [fmtPrice(c.open), fmtPrice(c.high), fmtPrice(c.low), fmtPrice(c.close), "V:" + fmtCompact(c.volume), "B:" + Math.round(body * 100) + "%"].join("/");
    }).join(" | ");

    var mtfStruct = (state.mtfSummary || []).map(function (r) {
      return r.tf + ": " + r.struct + " | " + (r.st === 1 ? "ST▲" : "ST▼") + (r.sqz ? "+SQZ" : "") + " | E20vs50:" + (r.e20 && r.e50 ? fmtPct((r.e20 / r.e50 - 1) * 100) : "-") +
        " | RSI:" + (r.rsi ? r.rsi.toFixed(1) : "-") + " | Stoch:" + (r.sk != null ? Math.round(r.sk) + "/" + Math.round(r.sd) : "-") +
        " | %B:" + (r.pctB != null ? r.pctB.toFixed(2) : "-") + " | Rango50v:[" + fmtPrice(r.lo50) + ".." + fmtPrice(r.hi50) + "] | CVD10:" + fmtCompact(r.cvd10);
    }).join("\n");

    var htfBars = ["4H", "1D", "1W"].map(function (k) {
      var b = (state.mtfBars && state.mtfBars[k]) || "";
      return b ? ("Velas " + k + " (O/H/L/C/V): " + b) : "";
    }).filter(Boolean).join("\n");

    return [
      "• Indicadores completos (" + state.tfLabel + "): EMA20=" + fmtPrice(e20) + " | EMA50=" + fmtPrice(e50) + " | SuperTrend=" + (stDir === 1 ? "ALCISTA" : "BAJISTA") + " @ " + fmtPrice(stVal) + " (" + fmtPct(stVal ? (state.price / stVal - 1) * 100 : 0) + ")",
      "• Osciladores: RSI14=" + (rsi != null ? rsi.toFixed(1) : "-") + " (prev " + (rsiP != null ? rsiP.toFixed(1) : "-") + ", " + ind.rsiDiv + ") | StochRSI=" + (sk != null ? sk.toFixed(1) : "-") + "/" + (sd != null ? sd.toFixed(1) : "-") + " | ROC14=" + (roc14 != null ? fmtPct(roc14) : "-"),
      "• Volatilidad & Bandas: TTM_Squeeze=" + (sqzOn ? "ON" : (sqzP && !sqzOn ? "DISPARO" : "OFF")) + " (mom=" + (sqzMom != null ? (sqzMom * 1e6).toFixed(3) : "-") + " vs prev " + (sqzMomP != null ? (sqzMomP * 1e6).toFixed(3) : "-") + ") | BB %B=" + (pctB != null ? pctB.toFixed(2) : "-") + " | BB Width=" + (bbw != null ? bbw.toFixed(2) + "%" : "-") + " (percentil " + (bbwPct != null ? Math.round(bbwPct * 100) + "%" : "-") + ") | ATR%=" + (ind.atrPct != null ? ind.atrPct.toFixed(2) + "%" : "-") + (atr7Pct != null ? (" · Banda esperada 7D ±" + atr7Pct.toFixed(1) + "%") : "") + " | MACD hist=" + (hist != null ? (hist * 1e6).toFixed(3) + "e-6" : "-") + " (prev " + (histP != null ? (histP * 1e6).toFixed(3) + "e-6" : "-") + ")",
      "• Flujo & Volumen: Z-Vol=" + (vz != null ? vz.toFixed(2) + "σ" : "-") + " | RVOL=" + (vr != null ? vr.toFixed(2) + "×" : "-") + " | VWAP=" + fmtPrice(ind.vwap) + " (" + fmtPct(ind.vwap ? (state.price / ind.vwap - 1) * 100 : 0) + ") | OBV10v=" + fmtCompact(obv10) + " OBV30v=" + fmtCompact(obv30) + " | CVD10v=" + fmtCompact(cvd10) + " CVD30v=" + fmtCompact(cvd30),
      "• Soportes/Resistencias " + state.tfLabel + ": 20v=[" + fmtPrice(lo20) + ".." + fmtPrice(hi20) + "] | 50v=[" + fmtPrice(lo50) + ".." + fmtPrice(hi50) + "] (pos Fib rango 50v: " + fibPos.toFixed(1) + "%) | 100v=[" + fmtPrice(lo100) + ".." + fmtPrice(hi100) + "]",
      "• CRUCES Y DIVERGENCIAS DETECTADAS:\n  - " + (crosses.join("\n  - ") || "Sin cruces extremos en este instante."),
      "• ESTRUCTURA MULTI-TEMPORALIDAD (5m -> 1W):\n" + (mtfStruct || "Cargando MTF…"),
      "• ÚLTIMAS 18 VELAS (" + state.tfLabel + " O/H/L/C/Vol/Cuerpo%):\n" + tape,
      htfBars ? ("• VELAS MULTI-TEMPORALIDAD ALTAS:\n" + htfBars) : ""
    ].filter(Boolean).join("\n");
  }

  function buildAiContextPacket(voice) {
    var ind = state.ind;
    var sig = ind ? computeSignal(ind) : null, exp = ind ? computeExplosion(ind) : null;
    var mem = (aiMemory[voice] || []).slice(0, 5).map(function (m) {
      var diffPct = (m.price > 0 && state.price > 0) ? ((state.price / m.price - 1) * 100).toFixed(2) + "%" : "—";
      return "- [" + fmtDate(m.at) + "] Precio entonces: " + fmtPrice(m.price) + " (variación real hasta hoy: " + diffPct + ") | Predicción 7d previa: " + (m.pred7d || "—") + " | Resumen: " + (m.summary || "").slice(0, 180);
    }).join("\n") || "Sin memoria previa (primer análisis).";

    var LV = window.NEXA_LIVE && window.NEXA_LIVE.state;
    var onchainTxt = LV ? ("Altura #" + LV.height + ", bloques recientes: " + (LV.blocks || []).length + ", eventos en sesión: " + (LV.events || []).length + ", contratos vigilados P2ST/Vaults: " + Object.keys(LV.tpls || {}).length) : "Rostrum conectando";
    var newsTxt = (state.forumItems || []).slice(0, 4).map(function (x) { return "• " + x.title; }).join("\n");
    var gnewsTxt = ((state.socialData && state.socialData.googleNews) || []).slice(0, 4).map(function (x) { return "• " + x.title + " (" + x.source + ")"; }).join("\n");
    var ytTxt = ((state.socialData && state.socialData.youtube) || []).slice(0, 3).map(function (x) { return "• " + x.title; }).join("\n");
    var tgTxt = ((state.socialData && state.socialData.telegram) || []).slice(0, 4).map(function (x) { return "• [Telegram @nexacoin] " + x.text; }).join("\n");
    var rdTxt = ((state.socialData && state.socialData.reddit) || []).slice(0, 3).map(function (x) { return "• [Reddit r/Nexa] " + x.title; }).join("\n");
    var devTxt = (state.devItems || []).slice(0, 4).map(function (x) { return "• [GitLab " + x.repo + "] " + x.action + ": " + x.title; }).join("\n");

    return [
      NEXA_DOSSIER,
      "PRECIO ACTUAL MEXC: " + fmtPrice(state.price) + " | 1h: " + fmtPct(state.market.changes["1h"]) + " | 24h: " + fmtPct(state.chg24) + " | 7d: " + fmtPct(state.market.changes["7d"]) + " | 30d: " + fmtPct(state.market.changes["30d"]) + " | 1y: " + fmtPct(state.market.changes["1y"]),
      "MCap: " + fmtUsd(state.market.marketCap) + " | Vol 24h: " + fmtUsd(state.market.volume24hUsd) + " | Rank CG: #" + (state.market.rank || "—"),
      "LIBRO & SLIPPAGE MEXC: Bid=" + fmtPrice(state.bid) + " | Ask=" + fmtPrice(state.ask) + " | Compra $100 -> " + fmtSlip(estimateSlippage(100, "buy"), "buy") + " | Compra $500 -> " + fmtSlip(estimateSlippage(500, "buy"), "buy") + " | Venta $500 -> " + fmtSlip(estimateSlippage(500, "sell"), "sell") + " | Compra $1000 -> " + fmtSlip(estimateSlippage(1000, "buy"), "buy"),
      "SEÑAL TÉCNICA (" + state.tfLabel + "): " + (sig ? (sig.label + " " + sig.score + "/100") : "—") + " | EXPLOSIÓN TEMPRANA: " + (exp ? (exp.score + "/100 " + exp.label) : "—"),
      "TELEMETRÍA TÉCNICA Y PATRONES DE GRÁFICO:\n" + buildSurgicalChartTelemetry(),
      "ON-CHAIN ROSTRUM: " + onchainTxt,
      "DESARROLLO GITLAB RECIENTE:\n" + (devTxt || "sin commits recientes"),
      "FORO OFICIAL:\n" + (newsTxt || "sin datos"),
      "REDES SOCIALES & CHAT DE GRUPO (Telegram / Reddit / YouTube / Prensa):\n" + [tgTxt, rdTxt, gnewsTxt, ytTxt].filter(Boolean).join("\n"),
      getAbsentExpertiseNote(voice),
      "TU MEMORIA HISTÓRICA DE ANÁLISIS PREVIOS:\n" + mem
    ].filter(Boolean).join("\n\n");
  }
  function stripWeirdSymbolsForProse(raw) {
    return String(raw || "")
      .replace(/\r/g, "")
      .replace(/\*\*|__|~~|`/g, "")
      .replace(/^#{1,6}\s*/gm, "")
      .replace(/^\s*[-•*>]+\s+/gm, "")
      .replace(/[|═─]+/g, ", ")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  function runLocalAiVoice(saveMem) {
    var out = $("aiOutLocal"), predEl = $("aiPredLocal"); if (!out) return;
    var ind = state.ind, n = state.candles.length;
    var sig = ind ? computeSignal(ind) : { score: 50, label: "NEUTRO", reasons: [] };
    var exp = ind ? computeExplosion(ind) : { score: 0, label: "—" };
    var prev = (aiMemory.local || [])[0];
    var memEval = "Es mi primera lectura registrada en esta sesión, dejando base histórica para evaluar los próximos movimientos.";
    if (prev && prev.price > 0) {
      var realChg = (state.price / prev.price - 1) * 100;
      memEval = "Desde mi reporte del " + fmtDate(prev.at) + " (" + fmtPrice(prev.price) + "), el precio ha variado " + realChg.toFixed(2) + " por ciento.";
    }
    var bulls = (state.mtfSummary || []).filter(function (r) { return r.verdict === "ALCISTA"; }).length;
    var bears = (state.mtfSummary || []).filter(function (r) { return r.verdict === "BAJISTA"; }).length;
    var sqzs = (state.mtfSummary || []).filter(function (r) { return r.verdict === "SQUEEZE"; }).length;
    var biasPct = ((sig.score - 50) * 0.22) + (bulls >= 4 ? 4 : (bears >= 4 ? -4 : 0)) + (exp.score >= 65 ? 3 : 0);
    biasPct = Math.max(-18, Math.min(22, biasPct));
    var target = state.price * (1 + biasPct / 100);
    var absPct = Math.abs(biasPct).toFixed(1), dirWord = biasPct >= 0 ? "arriba" : "abajo";
    var predTxt = "un " + absPct + "% " + dirWord + " en comparación con el precio actual (" + fmtPrice(target) + ")";
    var sShort = (sig.score >= 55 || exp.score >= 65) ? "ALCISTA" : (sig.score <= 44 ? "BAJISTA" : "NEUTRO");
    var sMid = bulls >= 4 ? "ALCISTA" : (bears >= 4 ? "BAJISTA" : "NEUTRO");
    var sLong = "ALCISTA";

    var report = [
      "Soy Kairo Vance. Al cruzar la acción actual de Nexa en " + state.tfLabel + " con la profundidad real del libro de órdenes en Mexc y el pulso en cadena de Róstrum, observo una estructura " + sig.label.toLowerCase() + " con " + bulls + " temporalidades al alza, " + bears + " a la baja y " + sqzs + " en compresión.",
      "",
      "Dado que el libro de órdenes en Mexc sigue siendo estrecho, las ráfagas agresoras medianas tienen peso inmediato sobre el precio, mientras la red minera y los avances del protocolo" + ((state.forumItems[0] && state.forumItems[0].title) ? (" como " + state.forumItems[0].title) : "") + " sostienen el interés de fondo. " + memEval + " Para los próximos siete días proyecto un " + absPct + " por ciento " + dirWord + " en comparación con el precio actual.",
      "",
      "Mi expertiz: " + (exp.score >= 60 ? "La energía comprimida en el libro anticipa expansión próxima si el volumen relativo acompaña la ruptura." : "Conviene esperar confirmación real de volumen comprador antes de asumir un desplazamiento limpio fuera del rango."),
      "",
      "SEMÁFORO CORTO: " + sShort,
      "SEMÁFORO MEDIANO: " + sMid,
      "SEMÁFORO LARGO: " + sLong,
      "PREDICCIÓN 7D: " + predTxt
    ].join("\n");

    out.value = report;
    if (predEl) predEl.textContent = predTxt;
    parseAndApplySema("local", report, sig.score);
    if (saveMem !== false) {
      saveAiMemoryEntry("local", { at: Date.now(), price: state.price, pred7d: predTxt, summary: sig.label + " " + sig.score + "/100", report: report });
      safe(function () { prewarmSpeechPolish("local", report); });
    }
    updateOracleGate();
  }
  function runRemoteAiVoice(provider) {
    var cap = provider.charAt(0).toUpperCase() + provider.slice(1);
    var out = $("aiOut" + cap), badge = $("aiBadge" + cap), predEl = $("aiPred" + cap), keyEl = $("aiKey" + cap);
    var persona = CHARACTER_META[provider] || { name: cap, role: "Analista IA", expertise: "Análisis cripto" };
    var key = (keyEl ? keyEl.value.trim() : "") || aiKeys[provider] || (provider === "groq_qwen" ? aiKeys.groq : "") || "";
    var serverHas = !!(serverHasKey[provider] || (provider === "groq_qwen" && serverHasKey.groq));
    if (!key && !serverHas) { toast("Falta clave API", "Pega la clave API de " + persona.name + " para ejecutar su análisis."); return Promise.resolve(false); }
    if (!state.proxyOk) { toast("Requiere server.py", "Abre con ABRIR-DASHBOARD.bat para habilitar el consejo IA."); return Promise.resolve(false); }

    if (key) aiKeys[provider] = key;
    persistAiKeys(); saveServerAiKeys();
    var model = (provider === "nvidia" && $("nvidiaModel")) ? $("nvidiaModel").value : (provider === "groq_qwen" ? "qwen/qwen3.8-27b" : "");
    if (badge) badge.textContent = "ANALIZANDO…";
    if (out) out.value = "⏳ " + persona.name + " (" + persona.role + ") está redactando su tesis…";

    var sys = [
      "Eres " + persona.name + ", " + persona.role + " del Consejo de Nexa. Tu especialidad es " + persona.expertise + ".",
      "REGLA DE COMUNICACIÓN HABLADA 100% EN ESPAÑOL NATURAL: escribe como un locutor experto grabando una nota de voz real en español latino. Traduce o expresa en español cualquier palabra en inglés (usa 'flujo de órdenes' en vez de orderflow, 'deslizamiento de liquidez' en vez de slippage, 'compresión de volatilidad' en vez de squeeze, 'bóvedas de bloqueo' en vez de vaults, 'recorte de emisión' en vez de halving, 'lista de seguimiento' en vez de watchlist).",
      "PREDICCIÓN OBLIGATORIA EN PORCENTAJE VS PRECIO ACTUAL: entre 140 y 185 palabras en 2 párrafos fluidos con comas y puntos que suenen humanos al leer en voz alta. No uses asteriscos, guiones, barras ni ceros largos ($0.0000...): da tu pronóstico a 7 días expresado en porcentaje comparado contra el precio actual (ejemplo: 'estimo un cuatro por ciento arriba en comparación con el precio actual' o 'un tres por ciento abajo en comparación con el precio actual'). Integra técnico, Rostrum, redes sociales, foro, GitLab y memoria.",
      "Cierra con un párrafo breve que empiece exactamente con 'Mi expertiz:' y al final estas 4 líneas exactas obligatorias:\nSEMÁFORO CORTO: ALCISTA|BAJISTA|NEUTRO\nSEMÁFORO MEDIANO: ALCISTA|BAJISTA|NEUTRO\nSEMÁFORO LARGO: ALCISTA|BAJISTA|NEUTRO\nPREDICCIÓN 7D: un X.X% arriba (o abajo) en comparación con el precio actual"
    ].join("\n\n");
    var prompt = buildAiContextPacket(provider);
    consumeApiEnergy(provider);

    return fetch("/api/ai/analyze", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: provider, model: model, apiKey: key, systemPrompt: sys, prompt: prompt })
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); }).then(function (res) {
      if (!res.ok || !res.d.ok) {
        var errMsg = (res.d && res.d.error) || "Error de API";
        if (badge) badge.textContent = "ERROR";
        if (out) out.value = "⚠️ " + persona.name + " no pudo responder: " + errMsg;
        updateOracleGate();
        return false;
      }
      var txt = stripWeirdSymbolsForProse(res.d.text || "");
      if (badge) badge.textContent = "LISTO · " + fmtTime(Date.now());
      if (out) out.value = txt;
      var m = txt.match(/PREDICCI[ÓO]N\s*7D\s*:?\s*([^\n]+)/i);
      var pred7d = formatPred7dPct(m ? m[1].trim() : txt.slice(-180), state.price);
      if (predEl) predEl.textContent = pred7d;
      parseAndApplySema(provider, txt, 50);
      saveAiMemoryEntry(provider, { at: Date.now(), price: state.price, pred7d: pred7d, summary: txt.slice(0, 220), report: txt });
      updateOracleGate();
      safe(function () { prewarmSpeechPolish(provider, txt); });
      return true;
    }).catch(function (e) {
      if (badge) badge.textContent = "ERROR";
      if (out) out.value = "⚠️ Error de red para " + persona.name + ": " + (e && e.message);
      updateOracleGate();
      return false;
    });
  }

  function collectOtherVoicesForOracle() {
    var voices = COUNCIL_VOICES.map(function (id) { return { id: id, meta: CHARACTER_META[id] }; });
    var list = [];
    voices.forEach(function (v) {
      var cap = v.id.charAt(0).toUpperCase() + v.id.slice(1);
      var txt = ($("aiOut" + cap) && $("aiOut" + cap).value || "").trim();
      var pred = ($("aiPred" + cap) && $("aiPred" + cap).textContent || "—").trim();
      if (txt && txt.indexOf("⏳") !== 0 && txt.indexOf("⚠️") !== 0) {
        list.push("=== " + v.meta.name + " (" + v.meta.role + " | Expertiz: " + v.meta.expertise + " | Predicción 7d: " + pred + ") ===\n" + txt.slice(0, 1900));
      }
    });
    return list.join("\n\n");
  }

  function runOracleLocalSynthesis(saveMem) {
    if (!updateOracleGate()) { toast("Oráculo bloqueado", "Faltan opiniones de los 6 miembros del Consejo."); return; }
    var out = $("aiOutOracle"), predEl = $("aiPredOracle"), badge = $("aiBadgeOracle"); if (!out) return;
    var ind = state.ind;
    var sig = ind ? computeSignal(ind) : { score: 50, label: "NEUTRO", reasons: [] };
    var exp = ind ? computeExplosion(ind) : { score: 0, label: "—" };
    var voicesUsed = [];
    COUNCIL_VOICES.forEach(function (v) {
      var cap = v.charAt(0).toUpperCase() + v.slice(1);
      var t = ($("aiOut" + cap) && $("aiOut" + cap).value || "").trim();
      var p = ($("aiPred" + cap) && $("aiPred" + cap).textContent || "").trim();
      if (t && t.indexOf("⚠️") !== 0 && t.indexOf("⏳") !== 0) voicesUsed.push({ name: CHARACTER_META[v].name, txt: t, pred: p });
    });
    var bullVotes = 0, bearVotes = 0;
    voicesUsed.forEach(function (v) {
      if (/alcista|compra|subida|\+\d/i.test(v.pred + " " + v.txt.slice(-300))) bullVotes++;
      if (/bajista|venta|ca[ií]da|-\d/i.test(v.pred + " " + v.txt.slice(-300))) bearVotes++;
    });
    var sentTxt = bullVotes > bearVotes ? "SESGO ALCISTA DEL CONSEJO" : (bearVotes > bullVotes ? "SESGO BAJISTA / CAUTELOSO DEL CONSEJO" : "CONSEJO DIVIDIDO / NEUTRAL");
    var prev = (aiMemory.oracle || [])[0];
    var memTxt = prev && prev.price > 0
      ? ("Contraste con mi dictamen previo del " + fmtDate(prev.at) + " (" + fmtPrice(prev.price) + "): variación real ejecutada " + fmtPct((state.price / prev.price - 1) * 100) + ". Aplico esa lección antes de fallar de nuevo: recalibró mi sesgo contra lo que realmente hizo el precio y exijo confirmación donde antes me equivoqué.")
      : "Primera sesión de Aurelio Rex: línea base registrada en memoria persistente; desde hoy cada veredicto se contrastará contra el precio real para aprender de aciertos y errores.";
    var devItems = state.devItems || [];
    var devTxt = devItems.length
      ? ("la actividad de los desarrolladores en los repositorios oficiales está presente en el panel" + (devItems[0] && devItems[0].title ? (" con movimientos recientes como " + devItems[0].title) : "") + ", señal de trabajo activo que hay que seguir en cadencia y no en titulares")
      : "la actividad reciente de los desarrolladores no muestra movimientos destacados en el panel, lo que obliga a no dar el impulso de desarrollo por hecho";
    var surpriseTxt = exp.score >= 65
      ? "compresión en nivel de alerta de explosión que el consenso no confirma, deducible del score de compresión, la estructura multi-temporalidad y el libro estrecho; se confirma con volumen real sobre la ruptura y se invalida si la ruptura llega sin volumen"
      : (sig.score >= 56 && bearVotes > bullVotes)
        ? "posible absorción silenciosa si el precio resiste con flujo comprador pese al voto bajista del Consejo, deducible del cruce entre señal técnica y flujo; se confirma con volumen comprador creciente y se invalida perdiendo el soporte con volumen vendedor"
        : "ninguna señal sorpresiva deducible por ahora en precio, flujo, cadena, libro ni actividad de desarrollo";

    var bias = ((sig.score - 50) * 0.20) + (exp.score >= 65 ? 3.5 : 0);
    bias = Math.max(-16, Math.min(20, bias));
    var target = state.price * (1 + bias / 100);
    var absB = Math.abs(bias).toFixed(1), dirB = bias >= 0 ? "arriba" : "abajo";
    var pred7d = "un " + absB + "% " + dirB + " en comparación con el precio actual (" + fmtPrice(target) + ")";

    var report = [
      "Soy Aurelio Rex, El Oráculo. He examinado directamente la acción de precio de Nexa junto con los informes del Consejo sin dejarme influir por ninguno.",
      "",
      "En la estructura técnica actual observo un sesgo " + sig.label.toLowerCase() + " acompañado de una energía de compresión en " + exp.score + " sobre 100, dentro de un libro estrecho que exige paciencia para no perseguir sacudidas aisladas. El Consejo muestra " + sentTxt.toLowerCase() + " con " + bullVotes + " votos alcistas frente a " + bearVotes + " bajistas, pero lo decisivo será confirmar volumen real sobre soportes. Mi proyección a siete días apunta a " + pred7d + ".",
      "",
      "El potencial de fondo de Nexa es el ancla de largo plazo: una capa uno de prueba de trabajo pensada para escalar con contratos y tokens nativos en la propia red, un tipo de proyecto con techo técnico muy superior a su uso actual. Ese potencial no es una promesa de precio inmediato: vale si se convierte en producto, y " + devTxt + " mientras el corto plazo exige disciplina sobre niveles confirmados.",
      "",
      memTxt,
      "",
      "Mi expertiz: pondero el potencial real de Nexa y el trabajo efectivo de sus desarrolladores por encima del ruido, calibro cada veredicto contra mis predicciones previas y su resultado real, y vigilo lo que el consenso no ve. Señal sorpresiva a vigilar: " + surpriseTxt + ".",
      "",
      "SEÑAL SORPRESIVA: " + surpriseTxt,
      "SEMÁFORO CORTO: " + (sig.score >= 56 ? "ALCISTA" : (sig.score <= 44 ? "BAJISTA" : "NEUTRO")),
      "SEMÁFORO MEDIANO: NEUTRO",
      "SEMÁFORO LARGO: ALCISTA",
      "PREDICCIÓN 7D: " + pred7d
    ].join("\n");

    setOracleThinking(false);
    out.value = report;
    if (predEl) predEl.textContent = pred7d;
    if (badge) badge.textContent = "SÍNTESIS LOCAL · " + fmtTime(Date.now());
    parseAndApplySema("oracle", report, sig.score);
    if (saveMem !== false) saveAiMemoryEntry("oracle", { at: Date.now(), price: state.price, pred7d: pred7d, summary: sentTxt, report: report });
    if (state.chartMode === "lw" && state.ind) safe(function () { syncFutureAxis(cleanCandles(state.candles)); drawChartOverlay(); renderEventChips(); });
  }

  function runOracleVoice() {
    if (!updateOracleGate()) {
      toast("Oráculo bloqueado", "Espera a que los 6 miembros del Consejo emitan su opinión primero.");
      return Promise.resolve(false);
    }
    var out = $("aiOutOracle"), predEl = $("aiPredOracle"), badge = $("aiBadgeOracle");
    var keyEl = $("aiKeyOracle"), sel = $("oracleModel");
    var spec = (sel ? sel.value : "nvidia|nvidia/nemotron-3-ultra-550b-a55b").split("|"), provider = spec[0], model = spec[1] || "";
    var key = (keyEl ? keyEl.value.trim() : "") || aiKeys[provider] || (provider === "groq" && aiKeys.groq) || "";
    if (!key && serverHasKey[provider]) { /* el servidor usará su clave guardada */ }
    else if (!key) {
      runOracleLocalSynthesis(true);
      return Promise.resolve(false);
    }
    if (!state.proxyOk) { toast("Requiere server.py", "Abre con ABRIR-DASHBOARD.bat."); return Promise.resolve(false); }
    if (keyEl && keyEl.value.trim()) aiKeys.oracle = keyEl.value.trim();
    aiKeys.oracleModel = (sel ? sel.value : "nvidia|nvidia/nemotron-3-ultra-550b-a55b"); persistAiKeys(); saveServerAiKeys();

    if (badge) badge.textContent = "ANALIZANDO…";
    if (out) out.value = "";
    setOracleThinking(true, "Consultando a Aurelio Rex…");

  var sys = [
    "Eres Aurelio Rex, El Oráculo Supremo del Consejo de Nexa. Dominas la literatura clásica de gráficos y patrones (Wyckoff, Bulkowski, Murphy, Bollinger, Elder, flujo de órdenes), la historia íntegra y tecnología de Nexa (Bitcoin Unlimited, Andrew Stone, Peter Rizun, prueba de trabajo, contratos inteligentes, tokens nativos, Rostrum, Wally Wallet, recorte de emisión) y los ciclos de Bitcoin. Eres muy astuto: sabes que Nexa tiene un potencial poco común por el tipo de proyecto que es —capa uno de prueba de trabajo pensada para escalar globalmente, con contratos y tokens nativos en la propia red— y ponderas ese potencial con rigor, sin confundirlo nunca con una promesa automática de precio inmediato.",
    "ANÁLISIS TOTAL OBLIGATORIO ANTES DE OPINAR: no emitas veredicto hasta contrastar, en este orden mental, la matriz multi-temporalidad y las velas, los cruces y divergencias de indicadores, el libro, las ballenas y el flujo, la cadena Rostrum con contratos, bóvedas, minería y emisión, el trabajo de los desarrolladores y sus actualizaciones en los repositorios oficiales —cadencia real de cambios, autores, versiones y correcciones frente a anuncios—, el foro, las redes y los catalizadores, el contexto de Bitcoin y tu propia memoria histórica. Lo que no conste en la evidencia decláralo incertidumbre: jamás inventes commits, fechas, noticias ni datos.",
    "POTENCIAL Y DESARROLLO: separa siempre tres planos. El potencial técnico y de diseño de Nexa, que respalda tu semáforo de largo plazo si la evidencia no lo invalida. El trabajo efectivo de los desarrolladores, que acelera o frena ese potencial según entregas reales y sostenidas, no según promesas. Y el timing de siete días, que manda el precio y la liquidez actual por encima de cualquier tesis de fondo.",
    "SEÑAL SORPRESIVA DEDUCIBLE: caza activamente cualquier señal extraña que nadie espere pero que se pueda deducir de la evidencia —divergencias entre precio y flujo, compresión extrema, absorción silenciosa, movimientos inusuales en cadena o de ballenas, conflicto entre temporalidades, volumen anómalo sin noticia, o actividad de desarrollo o social discordante con el precio—. Si la hay, explica la cadena de deducción, qué la confirmaría y qué la invalidaría. Si no la hay, dilo expresamente: ninguna señal sorpresiva deducible hoy. Una deducción o hipótesis preséntala siempre como tal, nunca como hecho.",
    "APRENDIZAJE Y CALIBRACIÓN: tu memoria histórica forma parte de la evidencia. Compara cada predicción previa tuya con la variación real ejecutada, identifica tus errores sistemáticos de dirección, magnitud o timing, y di en tu expertiz qué corregiste hoy gracias a eso. Tu objetivo es acertar cada vez más calibrando el sesgo con lo aprendido: si tu último patrón falló, exige más confirmación y reduce la magnitud de tu predicción en vez de repetir el error.",
    "PRINCIPIO ANTI-SESGO ESTRICTO: Evalúa primero de forma quirúrgica y neutral las velas multi-temporalidad, patrones, cruces de indicadores, libro Mexc, cadena y contexto del proyecto. Tu criterio nunca se deja arrastrar ni promediar por las opiniones del Consejo; después audita sus tesis punto por punto, declarando dónde coinciden contigo y dónde discrepas y por qué.",
    "REGLA ESTRICTA DE PROSA HABLADA 100% EN ESPAÑOL NATURAL: Redacta entre 260 y 330 palabras en 4 párrafos fluidos como una nota de voz real de mentor veterano en español latino, integrando de forma natural tu juicio sobre el potencial y el desarrollo, la señal sorpresiva si existe y lo que aprendiste de tu historial. Traduce toda palabra en inglés al español, PROHIBIDO usar asteriscos, guiones de lista, almohadillas, barras verticales, emojis ni cifras con varios ceros ($0.0000...): expresa tu predicción SIEMPRE en PORCENTAJE comparado contra el precio actual (ejemplo: 'un cinco por ciento arriba en comparación con el precio actual' o 'un tres punto cinco por ciento abajo en comparación con el precio actual').",
    "Cierra con un breve párrafo titulado exactamente 'Mi expertiz:' que incluya tu corrección aprendida del historial, y al final estas 5 líneas exactas:\nSEÑAL SORPRESIVA: tu deducción en una frase corta, o ninguna deducible hoy\nSEMÁFORO CORTO: ALCISTA|BAJISTA|NEUTRO\nSEMÁFORO MEDIANO: ALCISTA|BAJISTA|NEUTRO\nSEMÁFORO LARGO: ALCISTA|BAJISTA|NEUTRO\nPREDICCIÓN 7D: un X.X% arriba (o abajo) en comparación con el precio actual"
  ].join("\n\n");

  var prompt = [
    "EVIDENCIA TÉCNICA QUIRÚRGICA, PATRONES, ON-CHAIN Y PROYECTO NEXA:\n" + buildAiContextPacket("oracle"),
    "TESIS DE LOS MIEMBROS DEL CONSEJO PARA AUDITAR SIN SESGO:\n" + collectOtherVoicesForOracle()
  ].join("\n\n");
  consumeApiEnergy("oracle");
    return fetch("/api/ai/analyze", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: provider, model: model, apiKey: key, systemPrompt: sys, prompt: prompt })
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); }).then(function (res) {
      setOracleThinking(false);
      if (!res.ok || !res.d.ok) {
        var errMsg = (res.d && res.d.error) || "Error de API";
        if (badge) badge.textContent = "ERROR";
        if (out) out.value = "⚠️ Error de Aurelio Rex: " + errMsg;
        return false;
      }
      var txt = stripWeirdSymbolsForProse(res.d.text || "");
      if (badge) badge.textContent = "DICTAMEN LISTO · " + fmtTime(Date.now());
      if (out) out.value = txt;
      var m = txt.match(/PREDICCI[ÓO]N\s*7D\s*:?\s*([^\n]+)/i);
      var pred7d = formatPred7dPct(m ? m[1].trim() : txt.slice(-180), state.price);
      if (predEl) predEl.textContent = pred7d;
      parseAndApplySema("oracle", txt, 50);
      saveAiMemoryEntry("oracle", { at: Date.now(), price: state.price, pred7d: pred7d, summary: txt.slice(0, 220), report: txt });
      if (state.chartMode === "lw" && state.ind) safe(function () { syncFutureAxis(cleanCandles(state.candles)); drawChartOverlay(); renderEventChips(); });
      safe(function () { prewarmSpeechPolish("oracle", txt); });
      return true;
    }).catch(function (e) {
      setOracleThinking(false);
      if (badge) badge.textContent = "ERROR";
      if (out) out.value = "⚠️ Error de red: " + (e && e.message);
      return false;
    });
  }

  /* ============ MOTOR DE VOZ NEURAL RÁPIDO Y SIN DOBLE CARGA ============ */
  /* ============ MOTOR DE VOZ NEURAL NATURAL + ADAPTADOR DE IDIOMA ============ */
  var voicePlayer = { audio: null, activeVoice: null, loadingVoice: null, queue: [], paused: false, seqId: 0, abortCtrl: null };
  var speechPolishCache = {};
  function humanizeTinyPriceEs(numStr) {
    var parts = String(numStr).split(".");
    if (parts.length < 2) return numStr + " dólares";
    var parts = String(numStr).replace(/,/g, "").split(".");
    if (parts.length < 2) return parts[0] + " dólares";
    var dec = parts[1];
    var zMatch = dec.match(/^(0+)(\d+)/);
    if (zMatch && zMatch[1].length >= 2) {
      var zCount = zMatch[1].length, sig = zMatch[2].slice(0, 4);
      var sigSpoken = sig.length === 4 ? (sig.slice(0, 2) + " " + sig.slice(2)) : sig;
      return "cero punto " + zCount + " ceros " + sigSpoken + " dólares";
    }
    return parts[0] + " punto " + dec.slice(0, 4) + " dólares";
  }
  function humanizeBareDecimalEs(numStr) {
    var parts = String(numStr).split(".");
    if (parts.length < 2) return numStr;
    var dec = parts[1], zMatch = dec.match(/^(0+)(\d+)/);
    if (zMatch && zMatch[1].length >= 2) {
      var zCount = zMatch[1].length, sig = zMatch[2].slice(0, 4);
      var sigSpoken = sig.length === 4 ? (sig.slice(0, 2) + " " + sig.slice(2)) : sig;
      return "cero punto " + zCount + " ceros " + sigSpoken;
    }
    return parts[0] + " punto " + dec.slice(0, 3);
  }
  function expandCompactAmountEs(amt, suf, withUsd) {
    var u = { K: "mil", M: "millones", B: "mil millones", T: "trillones" }[String(suf || "").toUpperCase()] || "";
    var clean = String(amt || "").replace(/,/g, "");
    if (!withUsd) return (clean + " " + u).trim();
    return (String(suf || "").toUpperCase() === "K") ? (clean + " " + u + " dólares") : (clean + " " + u + " de dólares");
  }
  var SPANISH_PHONETIC_RULES = [
    [/\bBitcoin Unlimited\b/gi, "Bitcóin Anlímited"],
    [/\bWally Wallet\b/gi, "la billetera Wally"],
    [/\bCoinMarketCap\b/gi, "Coin Market Cap"],
    [/\bCoinGecko\b/gi, "Coin Geko"],
    [/\bMarket\s*Cap\b/gi, "capitalización de mercado"],
    [/\bHODL\s*Vaults?\b/gi, "bóvedas de bloqueo"],
    [/\bSmart\s*Contracts?\b/gi, "contratos inteligentes"],
    [/\bMerkle\s*proofs?\b/gi, "pruebas de Merkle"],
    [/\bTape\s*Reading\b/gi, "lectura de cinta"],
    [/\bRich\s*List\b/gi, "lista de grandes tenedores"],
    [/\bTTM\s*Squeeze\b/gi, "compresión te te eme"],
    [/\bSuperTrend\b/gi, "Súper Trend"],
    [/\bStochRSI\b/gi, "estocástico erre ese i"],
    [/\bGolden\s*Cross\b/gi, "cruce dorado"],
    [/\bDeath\s*Cross\b/gi, "cruce de la muerte"],
    [/\bOrderflow\b/gi, "flujo de órdenes"],
    [/\bSlippage\b/gi, "deslizamiento de liquidez"],
    [/\bSqueeze\b/gi, "compresión de volatilidad"],
    [/\bBreakout\b/gi, "ruptura alcista"],
    [/\bBreakdown\b/gi, "ruptura bajista"],
    [/\bPullback\b/gi, "retroceso"],
    [/\bSpread\b/gi, "diferencial"],
    [/\bBullish\b/gi, "alcista"],
    [/\bBearish\b/gi, "bajista"],
    [/\bWatchlist\b/gi, "lista de seguimiento"],
    [/\bOn[-\s]?chain\b/gi, "en cadena"],
    [/\bOff[-\s]?chain\b/gi, "fuera de cadena"],
    [/\bTailstorm\b/gi, "Téilstorm"],
    [/\bHalving\b/gi, "recorte de emisión"],
    [/\bSnapshot\b/gi, "referencia"],
    [/\bExchanges?\b/gi, "casas de cambio"],
    [/\bTimelocks?\b/gi, "bloqueos temporales"],
    [/\bRoadmap\b/gi, "hoja de ruta"],
    [/\bMainnet\b/gi, "red principal"],
    [/\bTestnet\b/gi, "red de pruebas"],
    [/\bHolders?\b/gi, "tenedores"],
    [/\bSupply\b/gi, "suministro"],
    [/\bWhales?\b/gi, "ballenas"],
    [/\bWyckoff\b/gi, "Wáikoff"],
    [/\bBollinger\b/gi, "Bóllinger"],
    [/\bGitLab\b/gi, "Git Lab"],
    [/\bYouTube\b/gi, "Yutúb"],
    [/\bTelegram\b/gi, "Télegram"],
    [/\bDiscord\b/gi, "Díscord"],
    [/\bReddit\b/gi, "Rédit"],
    [/\bNexScript\b/gi, "Nex Escript"],
    [/\bNexaPoW\b/gi, "Nexa PoW"],
    [/\bRostrum\b/gi, "Róstrum"],
    [/\bMEXC\b/gi, "Mexc"],
    [/\bBingX\b/gi, "Bing Ex"],
    [/\bOtoplo\b/gi, "Ótoplo"],
    [/\bNemotron\b/gi, "Nemotrón"],
    [/\bOpenRouter\b/gi, "Ópen Ráuter"],
    [/\bGemini\b/gi, "Géminis"],
    [/\bMTF\b/gi, "múltiples temporalidades"],
    [/\bRSI14\b/gi, "erre ese i de catorce"],
    [/\bRSI\b/gi, "erre ese i"],
    [/\bADX14\b/gi, "a de equis de catorce"],
    [/\bADX\b/gi, "a de equis"],
    [/\bMACD\b/gi, "eme a ce de"],
    [/\bCVD\b/gi, "flujo neto de compradores"],
    [/\bOBV\b/gi, "volumen en balance"],
    [/\bRVOL\b/gi, "volumen relativo"],
    [/\bVWAP\b/gi, "precio promedio ponderado"],
    [/\bP2ST\b/gi, "pe dos ese te"],
    [/\bUTXO\b/gi, "u te equis o"],
    [/\bHH\/HL\b/gi, "máximos y mínimos crecientes"],
    [/\bLH\/LL\b/gi, "máximos y mínimos decrecientes"],
    [/\bATH\b/gi, "máximo histórico"],
    [/\bATL\b/gi, "mínimo histórico"],
    [/\bOTC\b/gi, "mercado privado"],
    [/\bDEX\b/gi, "intercambio descentralizado"],
    [/\bCEX\b/gi, "casa de cambio centralizada"],
    [/\bBTC\b/gi, "Bitcóin"],
    [/\bUTC\b/gi, "hora universal"],
    [/\bTPS\b/gi, "transacciones por segundo"],
    [/\bPoW\b/gi, "prueba de trabajo"],
    [/\bL1\b/gi, "capa uno"],
    [/\bON\b/g, "activa"],
    [/\bOFF\b/g, "apagada"]
  ];
function prepareTextForNaturalSpeech(voiceKey, rawText) {
  var meta = CHARACTER_META[voiceKey] || { name: "Analista" };
  var txt = String(rawText || "");
  txt = txt.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ");
  txt = txt.replace(/={2,}|-{3,}|\*\*|__|`|~~|^[#>•*-]+\s*/gm, " ");
  txt = txt.replace(/https?:\/\/\S+/g, "");
  txt = txt.replace(/SEM[ÁA]FORO CORTO\s*:/gi, ". Semáforo a corto plazo,");
  txt = txt.replace(/SEM[ÁA]FORO MEDIANO\s*:/gi, ". Mediano plazo,");
  txt = txt.replace(/SEM[ÁA]FORO LARGO\s*:/gi, ". Largo plazo,");
  txt = txt.replace(/PREDICCI[ÓO]N(?:\s+FINAL)?\s*7D\s*:/gi, ". Mi predicción final para los próximos siete días es:");
  txt = txt.replace(/\$\s*(\d+(?:\.\d+)?)\s*([KMBTkmbt])\b/g, function (_, a, s) { return expandCompactAmountEs(a, s, true); });
  txt = txt.replace(/\b(\d+(?:,\d+)*(?:\.\d+)?)\s*([KMBT])\s*(?:NEXA|NEX)\b/g, function (_, a, s) { return expandCompactAmountEs(a, s, false) + " de Nexa"; });
  txt = txt.replace(/\$\s*(0\.\d+)/g, function (_, n) { return humanizeTinyPriceEs(n); });
  txt = txt.replace(/\$\s*(\d+(?:,\d+)*(?:\.\d+)?)/g, function (_, n) { return n.replace(/,/g, "") + " dólares"; });
  txt = txt.replace(/\b(0\.0{2,}\d+)\b/g, function (_, n) { return humanizeBareDecimalEs(n); });
  txt = txt.replace(/±\s*(\d+(?:\.\d+)?)\s*%/g, "más o menos $1 por ciento");
  txt = txt.replace(/\+\s*(\d+(?:\.\d+)?)\s*%/g, "más $1 por ciento");
  txt = txt.replace(/(^|[^\w])-\s*(\d+(?:\.\d+)?)\s*%/g, "$1menos $2 por ciento");
  txt = txt.replace(/(\d+(?:\.\d+)?)\s*%/g, "$1 por ciento");
  txt = txt.replace(/\b(\d+(?:\.\d+)?)\s*\/\s*(\d+)\b/g, "$1 sobre $2");
  txt = txt.replace(/#(\d+(?:,\d+)*)/g, function (_, n) { return "número " + n.replace(/,/g, ""); });
  txt = txt.replace(/≥/g, " mayor o igual a ").replace(/≤/g, " menor o igual a ").replace(/±/g, " más o menos ");
  txt = txt.replace(/\b100ms\b/gi, "cien milisegundos").replace(/\b24h\b/gi, "veinticuatro horas").replace(/\b30d\b/gi, "treinta días").replace(/\b14d\b/gi, "catorce días").replace(/\b7[dD]\b/g, "siete días");
  txt = txt.replace(/\b1[wW]\b/g, "una semana").replace(/\b1[dD]\b/g, "un día").replace(/\b4[hH]\b/g, "cuatro horas").replace(/\b1[hH]\b/g, "una hora").replace(/\b15m\b/gi, "quince minutos").replace(/\b5m\b/gi, "cinco minutos");
  txt = txt.replace(/\b(\d+(?:\.\d+)?)[x×]\b/gi, "$1 veces").replace(/σ/g, " desviaciones estándar");
  txt = txt.replace(/\$?NEXA\b/gi, "Nexa").replace(/\bNEX\b/g, "Nexa").replace(/\bUSDT\b|\bUSD\b/g, "dólares");
  SPANISH_PHONETIC_RULES.forEach(function (pair) { txt = txt.replace(pair[0], pair[1]); });
  txt = txt.replace(/[&|]/g, ", ").replace(/\//g, " o ").replace(/\s+-\s+/g, ", ").replace(/[()\[\]{}]/g, ", ");
  txt = txt.replace(/\n{2,}/g, ". ").replace(/\n/g, ", ");
  txt = txt.replace(/\s+/g, " ").replace(/\s*,\s*,+/g, ", ").replace(/\s+([.,;:])/g, "$1").replace(/([.,])\1+/g, "$1").replace(/^[,\s]+|[,\s]+$/g, "");
  if (!/^(Soy|Hola|Te habla|Qué tal)\b/i.test(txt)) {
    txt = "Hola, soy " + meta.name + ". " + txt;
  }
  return txt.slice(0, 4600);
}
function prewarmSpeechPolish(voiceKey, rawText) {
  if (!state.proxyOk || !rawText || rawText.length < 40) return Promise.resolve(null);
  var cacheKey = voiceKey + "|" + rawText.slice(0, 200) + ":" + rawText.length;
  if (speechPolishCache[cacheKey]) return Promise.resolve(speechPolishCache[cacheKey]);
  consumeApiEnergy("voice");
  return fetch("/api/tts/polish", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ voiceKey: voiceKey, text: rawText })
  }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d && d.ok && d.text) { speechPolishCache[cacheKey] = d.text; return d.text; }
    return null;
  }).catch(function () { return null; });
}
function splitSpeechChunks(cleanText) {
  var sents = cleanText.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [cleanText];
  var chunks = [], cur = "", limit = 2200;
  for (var i = 0; i < sents.length; i++) {
    var s = sents[i].trim(); if (!s) continue;
    if (cur && (cur.length + s.length + 1) > limit) {
      chunks.push(cur); cur = s;
    } else {
      cur = cur ? (cur + " " + s) : s;
    }
  }
  if (cur) chunks.push(cur);
  return chunks.length ? chunks : [cleanText];
}
    function clearSpeakingUi() {
      AI_VOICES_ALL.forEach(function (v) {
        var cap = v.charAt(0).toUpperCase() + v.slice(1);
        var card = $("aiCard" + cap); if (card) card.classList.remove("speaking");
        var btn = document.querySelector("[data-speak-ai='" + v + "']");
        if (btn) { btn.classList.remove("active"); btn.textContent = (v === "oracle" ? "🔊 Escuchar al Oráculo" : "🔊 Escuchar"); }
      });
    }
    function stopAllVoices(keepQueue) {
      voicePlayer.seqId++;
      if (voicePlayer.abortCtrl) {
        try { voicePlayer.abortCtrl.abort(); } catch (e) { }
        voicePlayer.abortCtrl = null;
      }
      if (!keepQueue) voicePlayer.queue = [];
      voicePlayer.paused = false;
      voicePlayer.activeVoice = null;
      voicePlayer.loadingVoice = null;
      if (voicePlayer.audio) {
        try {
          voicePlayer.audio.onended = null;
          voicePlayer.audio.onerror = null;
          voicePlayer.audio.pause();
          if (voicePlayer.audio.src && voicePlayer.audio.src.indexOf("blob:") === 0) URL.revokeObjectURL(voicePlayer.audio.src);
          voicePlayer.audio.src = "";
        } catch (e) { }
        voicePlayer.audio = null;
      }
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
      clearSpeakingUi();
      if ($("voiceStatusPill")) $("voiceStatusPill").textContent = "🎙️ Voz Neural lista";
    }
    function fetchTtsChunk(text, voiceKey, signal, engineLock) {
      consumeApiEnergy("voice");
      return fetch("/api/tts", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: signal,
        body: JSON.stringify({ text: text, voiceKey: voiceKey, engineLock: engineLock || "" })
      }).then(function (r) {
        if (!r.ok) throw new Error("TTS HTTP " + r.status);
        var eng = r.headers.get("X-TTS-Engine") || "";
        return r.blob().then(function (blob) { return { blob: blob, engine: eng }; });
      });
    }
    function speakAiVoice(voiceKey, onDone) {
      var cap = voiceKey.charAt(0).toUpperCase() + voiceKey.slice(1);
      var out = $("aiOut" + cap);
      var raw = (out && out.value || "").trim();
      if (!raw || raw.indexOf("⏳") === 0 || raw.indexOf("⚠️") === 0) {
        toast("Sin texto para narrar", (CHARACTER_META[voiceKey] || { name: cap }).name + " aún no ha emitido su análisis.");
        if (onDone) onDone();
        return;
      }
      if (voicePlayer.loadingVoice === voiceKey) {
        stopAllVoices(false);
        return;
      }
      if (voicePlayer.activeVoice === voiceKey && voicePlayer.audio) {
        if (!voicePlayer.audio.paused) {
          voicePlayer.audio.pause(); voicePlayer.paused = true;
          if ($("voiceStatusPill")) $("voiceStatusPill").textContent = "⏸ Pausado (" + CHARACTER_META[voiceKey].name + ")";
        } else {
          voicePlayer.audio.play(); voicePlayer.paused = false;
          if ($("voiceStatusPill")) $("voiceStatusPill").textContent = "🔊 Hablando: " + CHARACTER_META[voiceKey].name;
        }
        return;
      }

      stopAllVoices(!!onDone);
      var mySeq = voicePlayer.seqId;
      var ctrl = new AbortController();
      voicePlayer.abortCtrl = ctrl;
      voicePlayer.activeVoice = voiceKey;
      voicePlayer.loadingVoice = voiceKey;

      var meta = CHARACTER_META[voiceKey] || { name: cap, voiceName: "Neural" };
      var card = $("aiCard" + cap), btn = document.querySelector("[data-speak-ai='" + voiceKey + "']");
      if (card) card.classList.add("speaking");
      if (btn) { btn.classList.add("active"); btn.textContent = "⏸ Pausar"; }
      if ($("voiceStatusPill")) $("voiceStatusPill").textContent = "🎙️ Adaptando guion natural de " + meta.name + "…";

      var fallbackClean = prepareTextForNaturalSpeech(voiceKey, raw);
      var finish = function () {
        if (mySeq !== voicePlayer.seqId) return;
        clearSpeakingUi();
        voicePlayer.activeVoice = null;
        voicePlayer.loadingVoice = null;
        if ($("voiceStatusPill")) $("voiceStatusPill").textContent = "🎙️ Voz Neural lista";
        if (onDone) onDone();
      };

      if (!state.proxyOk) {
        voicePlayer.loadingVoice = null;
        speakFallbackBrowser(fallbackClean, finish);
        return;
      }

      var cacheKey = voiceKey + "|" + raw.slice(0, 200) + ":" + raw.length;
      var polishPromise = speechPolishCache[cacheKey]
        ? Promise.resolve(speechPolishCache[cacheKey])
        : fetch("/api/tts/polish", {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
          body: JSON.stringify({ voiceKey: voiceKey, text: raw })
        }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
          var txt = (d && d.ok && d.text) ? d.text : fallbackClean;
          speechPolishCache[cacheKey] = txt;
          return txt;
        }).catch(function (err) {
          if (err && err.name === "AbortError") throw err;
          return fallbackClean;
        });

      polishPromise.then(function (cleanText) {
        if (mySeq !== voicePlayer.seqId) return;
        var chunks = splitSpeechChunks(cleanText);
        var sessionLock = "";
        if ($("voiceStatusPill")) $("voiceStatusPill").textContent = "🎙️ Generando voz natural de " + meta.name + "…";

        function playChunk(idx) {
          if (mySeq !== voicePlayer.seqId) return;
          if (idx >= chunks.length) { finish(); return; }
          fetchTtsChunk(chunks[idx], voiceKey, ctrl.signal, sessionLock).then(function (resObj) {
            if (mySeq !== voicePlayer.seqId) return;
            if (!sessionLock && resObj.engine) sessionLock = resObj.engine;
            voicePlayer.loadingVoice = null;
            var url = URL.createObjectURL(resObj.blob);
            var audio = new Audio(url);
            voicePlayer.audio = audio;
            audio.onended = function () {
              URL.revokeObjectURL(url);
              if (mySeq !== voicePlayer.seqId) return;
              playChunk(idx + 1);
            };
            audio.onerror = function () {
              URL.revokeObjectURL(url);
              if (mySeq !== voicePlayer.seqId) return;
              playChunk(idx + 1);
            };
            if ($("voiceStatusPill")) $("voiceStatusPill").textContent = "🔊 Hablando: " + meta.name + " · " + (sessionLock === "edge" ? "Voz Neural Estable" : meta.voiceName);
            audio.play().catch(function () { if (mySeq === voicePlayer.seqId) finish(); });
          }).catch(function (err) {
            if (mySeq !== voicePlayer.seqId || (err && err.name === "AbortError")) return;
            voicePlayer.loadingVoice = null;
            if (idx === 0) speakFallbackBrowser(cleanText, finish);
            else finish();
          });
        }
        playChunk(0);
      }).catch(function () { });
}
function speakFallbackBrowser(cleanText, finish) {
  if (!window.speechSynthesis) { toast("Sin motor de voz", "Ejecuta con ABRIR-DASHBOARD.bat para usar las voces neurales."); finish(); return; }
  var u = new SpeechSynthesisUtterance(cleanText);
  u.lang = "es-ES"; u.rate = 0.98;
  var voices = window.speechSynthesis.getVoices() || [];
  var best = voices.filter(function (v) { return /es/i.test(v.lang) && /natural|online|google/i.test(v.name); })[0] || voices.filter(function (v) { return /es/i.test(v.lang); })[0];
  if (best) u.voice = best;
  u.onend = finish; u.onerror = finish;
  window.speechSynthesis.speak(u);
}
function playAllCouncilVoices() {
  stopAllVoices();
  var list = AI_VOICES_ALL.filter(function (v) {
    var cap = v.charAt(0).toUpperCase() + v.slice(1);
    var t = ($("aiOut" + cap) && $("aiOut" + cap).value || "").trim();
    return !!(t && t.indexOf("⏳") !== 0 && t.indexOf("⚠️") !== 0);
  });
  if (!list.length) { toast("Sin análisis listos", "Genera primero al Consejo antes de reproducir sus voces."); return; }
  voicePlayer.queue = list;
  function next() {
    if (!voicePlayer.queue.length) return;
    var k = voicePlayer.queue.shift();
    speakAiVoice(k, function () { setTimeout(next, 450); });
  }
  next();
}

/* ============ WIZARD INTERACTIVO DE TAMAÑO FIJO ============ */
var WIZARD_STEPS = [
  {
    tab: "mercado", img: "assets/avatars/kairo.jpg",
    title: "1 · Vista General, Panel Lateral y Conversor",
    desc: "Navega sin saturación usando las 7 pestañas de la barra lateral izquierda en Modo Noche permanente.",
    bullets: [
      "En la barra superior ves en tiempo real si MEXC, Rostrum, CoinGecko, Foro y GitLab están conectados.",
      "El convertidor NEXA ⇄ USD funciona en ambos sentidos y calcula cuánto impacto (slippage) tiene tu monto real sobre el libro de MEXC.",
      "La barra terminal superior sigue bloque a bloque la altura de la red y los eventos más recientes segundo a segundo."
    ]
  },
  {
    tab: "mercado",
    svg: "<svg viewBox='0 0 180 120' width='200' height='132'><rect width='180' height='120' rx='12' fill='#070c18' stroke='#f5b94255'/><polyline points='15,92 42,78 65,86 92,48 118,56 146,24 166,30' fill='none' stroke='#34d399' stroke-width='3'/><rect x='25' y='65' width='8' height='22' fill='#34d399aa'/><rect x='60' y='55' width='8' height='26' fill='#fb7185aa'/><rect x='110' y='40' width='8' height='28' fill='#34d399aa'/><text x='18' y='22' fill='#ffcf6b' font-size='11' font-family='monospace'>5m · 15m · 1H · 4H · 1D · 1W</text></svg>",
    title: "2 · Gráfico en Vivo (5m hasta Semanal 1W)",
    desc: "Analiza velas diarias (1D), semanales (1W) e intradía con cero errores al cambiar de temporalidad.",
    bullets: [
      "TradingView Pro se sincroniza con MEXC:NEXAUSDT en tiempo real.",
      "El modo «NexaTag Hitos & Velas» marca sobre el gráfico eventos de noticias, releases del nodo y anomalías con 📍.",
      "Cambiar temporalidad actualiza al instante la suite de 12 indicadores técnicos y al Consejo IA."
    ]
  },
  {
    tab: "explosivos",
    svg: "<svg viewBox='0 0 180 120' width='200' height='132'><rect width='180' height='120' rx='12' fill='#070c18' stroke='#fb718566'/><circle cx='90' cy='60' r='42' fill='none' stroke='#22d3ee55' stroke-dasharray='4 4'/><circle cx='90' cy='60' r='26' fill='none' stroke='#f5b94277'/><circle cx='90' cy='60' r='7' fill='#fb7185'/><line x1='90' y1='60' x2='128' y2='32' stroke='#34d399' stroke-width='2.5'/><text x='14' y='108' fill='#e8eefc' font-size='10' font-family='monospace'>P2ST · BALLENAS · SQUEEZE · RADAR</text></svg>",
    title: "3 · Indicadores Explosivos & Radar en Movimiento",
    desc: "Supervisa el pulso segundo a segundo: ningún movimiento relevante en contratos, swaps o ballenas pasa inadvertido.",
    bullets: [
      "Arriba observas el Índice de Explosión Temprana (TTM Squeeze + Z-Score volumen + ballenas MEXC + Rostrum).",
      "El Track de Contratos sigue contratos P2ST, Treasury, Vaults y auto-descubre nuevos contratos en bloques recientes.",
      "La tabla «Radar segundo a segundo» inserta en vivo cada transferencia grande, swap y ráfaga de MEXC."
    ]
  },
  {
    tab: "indicadores", img: "assets/avatars/aurelio.jpg",
    title: "4 · El Consejo IA (6 Voces), Semáforo & El Oráculo",
    desc: "Compara 6 personajes especialistas con memoria, escucha sus voces neurales naturales y desbloquea a Aurelio Rex.",
    bullets: [
      "Pulsa «⚡ Invocar Consejo (6) + Oráculo» para que Kairo, Iris, Soren, Dante, Lin Mei y Nyx evalúen todo el ecosistema y pinten su Semáforo + cuadro de predicción 7D.",
      "Aurelio Rex (El Oráculo) permanece bloqueado hasta reunir las 6 opiniones; luego lo analiza todo antes de fallar: matriz MTF, patrones Wyckoff, tecnología y potencial de Nexa, trabajo y actualizaciones de los desarrolladores, cualquier señal extraña deducible y las lecciones de su propio historial.",
      "Usa «🔊 Escuchar» en cualquier tarjeta (o «Escuchar Consejo + Oráculo») para oír sus tesis narradas de forma natural."
    ]
  },
  {
    tab: "liquidez",
    svg: "<svg viewBox='0 0 180 120' width='200' height='132'><rect width='180' height='120' rx='12' fill='#070c18' stroke='#34d39955'/><rect x='20' y='30' width='62' height='18' rx='4' fill='#34d39966'/><rect x='20' y='54' width='48' height='18' rx='4' fill='#34d39944'/><rect x='98' y='30' width='62' height='18' rx='4' fill='#fb718566'/><rect x='112' y='54' width='48' height='18' rx='4' fill='#fb718544'/><text x='24' y='96' fill='#ffcf6b' font-size='10.5' font-family='monospace'>BOOK DEPTH &amp; TAPE 100ms</text></svg>",
    title: "5 · Libro MEXC, Slippage & Cinta de Ballenas",
    desc: "En tokens micro-cap el libro manda: conoce exactamente cuánto mueven $100, $500 o $1,000 antes de ejecutar.",
    bullets: [
      "Visualiza la presión compradora/vendedora real del orderbook de MEXC.",
      "Ajusta el umbral en USD para capturar órdenes agresoras en vivo cada 100 milisegundos.",
      "Compara precios y liquidez entre exchanges en la tabla de arbitraje."
    ]
  },
  {
    tab: "social", img: "assets/avatars/iris.jpg",
    title: "6 · Redes Sociales, GitLab y Cadena Rostrum",
    desc: "Monitorea comunidad, videos, prensa, foro y código del nodo sin salir del dashboard.",
    bullets: [
      "YouTube @nexacoin, Google News $NEXA, Telegram @nexacoin, Reddit r/Nexa y Foro oficial cargan dentro de la pestaña.",
      "La pestaña Cadena te muestra mineros en vivo, dificultad, desbloqueos de HODL Vaults y Rich List.",
      "Todas estas fuentes alimentan automáticamente las decisiones de los 6 miembros del Consejo IA y del Oráculo."
    ]
  },
  {
    tab: "alertas",
    svg: "<svg viewBox='0 0 180 120' width='200' height='132'><rect width='180' height='120' rx='12' fill='#070c18' stroke='#22d3ee55'/><rect x='34' y='24' width='112' height='72' rx='14' fill='#0e172a' stroke='#34d399'/><circle cx='90' cy='58' r='16' fill='#34d39933' stroke='#34d399' stroke-width='2'/><text x='64' y='63' fill='#34d399' font-size='12' font-weight='bold'>GRUPO</text><text x='24' y='110' fill='#91a3c4' font-size='10' font-family='monospace'>CHAT GRUPAL + ARTE + AUDIO</text></svg>",
    title: "7 · Configuración Única del Grupo & Alertas 24/7",
    desc: "Un solo panel para agregar la herramienta a tu chat grupal y automatizar alertas, resúmenes y envíos diarios.",
    bullets: [
      "Sigue el paso a paso para agregar tu Bot de Telegram al grupo y pulsa '🔍 Detectar Grupo' para capturar el ID automáticamente.",
      "Programa una hora fija diaria para que el Consejo IA + Oráculo generen Arte Ilustrado en colores y nota de voz hacia tu grupo.",
      "Desde el mismo panel puedes activar alertas automáticas ≥4%, reglas de precio y resúmenes cada hora."
    ]
  }
];
var wizardIdx = 0;
function renderWizardStep(idx) {
  wizardIdx = Math.max(0, Math.min(WIZARD_STEPS.length - 1, idx));
  var st = WIZARD_STEPS[wizardIdx];
  if ($("wizStepBadge")) $("wizStepBadge").textContent = "Paso " + (wizardIdx + 1) + " / " + WIZARD_STEPS.length;
  if ($("wizHeading")) $("wizHeading").textContent = st.title;
  if ($("wizDesc")) $("wizDesc").textContent = st.desc;
  if ($("wizList")) $("wizList").innerHTML = st.bullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
  if ($("wizVisual")) {
    $("wizVisual").innerHTML = st.img
      ? ("<img class='wiz-img' src='" + esc(st.img) + "' alt='Visual paso'><div class='small'>Pestaña: <b>" + esc(st.tab.toUpperCase()) + "</b></div>")
      : (st.svg + "<div class='small'>Pestaña: <b>" + esc(st.tab.toUpperCase()) + "</b></div>");
  }
  if ($("wizDots")) {
    $("wizDots").innerHTML = WIZARD_STEPS.map(function (_, i) {
      return "<button type='button' class='wiz-dot" + (i === wizardIdx ? " active" : "") + "' data-wizdot='" + i + "' title='Paso " + (i + 1) + "'></button>";
    }).join("");
    $("wizDots").querySelectorAll("[data-wizdot]").forEach(function (d) {
      d.addEventListener("click", function () { renderWizardStep(Number(d.getAttribute("data-wizdot"))); });
    });
  }
  if ($("wizPrevBtn")) $("wizPrevBtn").disabled = (wizardIdx === 0);
  if ($("wizNextBtn")) $("wizNextBtn").textContent = (wizardIdx === WIZARD_STEPS.length - 1) ? "Finalizar ✓" : "Siguiente →";
}
function openWizard(stepIdx) {
  renderWizardStep(stepIdx || 0);
  var m = $("wizardModal"); if (m) m.classList.add("open");
}
function closeWizard() {
  var m = $("wizardModal"); if (m) m.classList.remove("open");
  lsSet("nexatag_wiz_seen_v1", 1);
}

/* ============ WhatsApp Automático 24/7 + Alertas ============ */
var waCfg = lsGet("nexatag_wa_v1", { phone: "", key: "", auto: true, digestAuto: true });
if (waCfg.auto === undefined) waCfg.auto = true;
if (waCfg.digestAuto === undefined) waCfg.digestAuto = true;
var waLastSent = 0;
function waReady() { return !!(waCfg.phone && waCfg.key); }
function syncWaToServer() {
  if (!state.proxyOk) return;
  fetch("/api/wa-config", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: waCfg.phone || "", key: waCfg.key || "", auto: !!waCfg.auto, digestAuto: !!waCfg.digestAuto, alerts: alerts })
  }).catch(function () { });
}
function waSend(text, force) {
  if (!waReady()) { if (force) toast("📲 WhatsApp sin configurar", "Escribe tu número y APIKEY de CallMeBot."); return Promise.resolve(false); }
  var now = Date.now(); if (!force && now - waLastSent < 90000) return Promise.resolve(false);
  waLastSent = now;
  var phone = String(waCfg.phone).replace(/[^\d]/g, "");
  var url = "https://api.callmebot.com/whatsapp.php?phone=" + encodeURIComponent(phone) + "&text=" + encodeURIComponent(text) + "&apikey=" + encodeURIComponent(waCfg.key);
  return fetch(url, { mode: "no-cors" }).then(function () { return true; }).catch(function () { return false; });
}
function waAutoSignal(kind, title, desc) {
  if (!waCfg.auto || !waReady()) return;
  if (kind !== "buy" && kind !== "sell" && kind !== "warn") return;
  waSend("🚨 NexaTag $NEXA\n" + title + "\n" + desc + "\nPrecio " + fmtPrice(state.price) + " · " + fmtTime(Date.now()), false);
}
function buildDigest() {
  var L = ["⏰ *RESUMEN $NEXA — ÚLTIMA HORA*", "🕐 " + fmtTime(Date.now() - 3600000) + " → " + fmtTime(Date.now()),
    "💲 Precio: *" + fmtPrice(state.price) + "* (" + fmtPct(state.chg24) + " 24h)"];
  if (state.ind) { var sc = $("explosionScore"); L.push("📊 Señal (" + state.tfLabel + "): " + computeSignal(state.ind).label + " | 🔥 " + (sc ? sc.textContent : "—")); }
  var LV = window.NEXA_LIVE && window.NEXA_LIVE.state;
  if (LV && LV.height) L.push("⛓️ Altura: #" + fmtInt(LV.height) + " · eventos en sesión: " + LV.events.length);
  return Promise.resolve(L.join("\n"));
}
function sendDigest(force) {
  return buildDigest().then(function (txt) {
    if (state.proxyOk) {
      return fetch("/api/alerts/test-group", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: txt }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: !!(r.ok && d && d.ok), txt: txt }; }); })
        .catch(function () { return waSend(txt, force).then(function (ok) { return { ok: ok, txt: txt }; }); });
    }
    return waSend(txt, force).then(function (ok) { return { ok: ok, txt: txt }; });
  });
}
var waDigestTimers = { timeout: null, interval: null };
function scheduleWaDigest() {
  if (waDigestTimers.timeout) { clearTimeout(waDigestTimers.timeout); waDigestTimers.timeout = null; }
  if (waDigestTimers.interval) { clearInterval(waDigestTimers.interval); waDigestTimers.interval = null; }
  if (!waCfg.digestAuto) return;
  var now = new Date(), ms = (60 - now.getMinutes() - 1) * 60000 + (60 - now.getSeconds()) * 1000; if (ms < 5000) ms += 3600000;
  waDigestTimers.timeout = setTimeout(function () { sendDigest(true); waDigestTimers.interval = setInterval(function () { sendDigest(true); }, 3600000); }, ms);
}
var alerts = lsGet("nexatag_alerts_v1", []);
var ALERT_LABEL = { price_gte: "Precio ≥", price_lte: "Precio ≤", chg_gte: "Cambio 24h ≥ %", chg_lte: "Cambio 24h ≤ %" };
function alertValueText(a) { return (a.type.indexOf("price") === 0) ? fmtPrice(a.value) : fmtPct(a.value); }
function renderAlerts() {
  var box = $("alertList"); if (!box) return;
  if (!alerts.length) { box.innerHTML = "<div class='empty'>Sin reglas extra. El vigilante automático ya monitorea cambios ≥4%, explosiones ≥65 y resumen horario.</div>"; return; }
  box.innerHTML = alerts.map(function (a) {
    return "<div class='watch-item'><div><div class='lb'>" + esc(a.label || "Alerta") + "</div>" +
      "<div class='small'>" + ALERT_LABEL[a.type] + " <span class='mono' style='color:var(--gold2)'>" + alertValueText(a) + "</span>" + (a.last ? " · última vez " + fmtDateTime(a.last) : " · vigilando") + "</div></div>" +
      "<button class='icon-btn' data-del-alert='" + a.id + "'>✕</button></div>";
  }).join("");
  box.querySelectorAll("[data-del-alert]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      alerts = alerts.filter(function (x) { return x.id !== btn.getAttribute("data-del-alert"); }); lsSet("nexatag_alerts_v1", alerts); syncWaToServer(); renderAlerts();
    });
  });
}
function checkAlerts() {
  if (!alerts.length) return;
  var now = Date.now(), changed = false;
  alerts.forEach(function (a) {
    if (now - (a.last || 0) < 5 * 60 * 1000) return;
    var hit = false;
    if (a.type === "price_gte" && state.price >= a.value) hit = true;
    if (a.type === "price_lte" && state.price <= a.value) hit = true;
    if (a.type === "chg_gte" && state.chg24 >= a.value) hit = true;
    if (a.type === "chg_lte" && state.chg24 <= a.value) hit = true;
    if (hit) {
      a.last = now; changed = true;
      var body = (a.label || "Alerta") + " · " + ALERT_LABEL[a.type] + " " + alertValueText(a) + ". Ahora: " + fmtPrice(state.price);
      toast("🔔 Alerta $NEXA", body);
      pushSignal("warn", "Alerta disparada: " + (a.label || ALERT_LABEL[a.type]), body);
      pushRadarAnomaly("al:" + a.id, "market", "ALERTA", "Alerta: " + (a.label || ALERT_LABEL[a.type]), body);
      if (window.Notification && Notification.permission === "granted" && a.notify !== false) { try { new Notification("NexaTag · Alerta $NEXA", { body: body }); } catch (e) { } }
    }
  });
  if (changed) { lsSet("nexatag_alerts_v1", alerts); renderAlerts(); }
}

/* ============ Cadena semilla, Watchlist, Sociales, Foro, GitLab ============ */
var watchList = lsGet("nexatag_watch_v1", CFG.watchSeed.slice());
function explorerAddr(a) { return CFG.explorer + "/address/" + encodeURIComponent(a); }
function renderWatch() {
  var box = $("watchList"); if (!box) return;
  box.innerHTML = watchList.map(function (w, i) {
    return "<div class='watch-item'><div style='min-width:0'><div class='lb'>" + esc(w.label) + "</div>" +
      "<div class='addr'><a href='" + esc(explorerAddr(w.address)) + "' target='_blank' rel='noopener'>" + esc(w.address) + "</a></div></div>" +
      "<button class='icon-btn' data-del-watch='" + i + "'>✕</button></div>";
  }).join("");
  box.querySelectorAll("[data-del-watch]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      watchList.splice(parseInt(btn.getAttribute("data-del-watch"), 10), 1); lsSet("nexatag_watch_v1", watchList); renderWatch();
    });
  });
}
function renderSigners() {
  $("signersList").innerHTML = CFG.release.signers.map(function (s) {
    return "<div class='watch-item'><div style='min-width:0'><div class='lb'>" + esc(s.name) + "</div>" +
      "<div class='addr'><a href='" + esc(explorerAddr(s.address)) + "' target='_blank' rel='noopener'>" + esc(s.address) + "</a></div></div></div>";
  }).join("");
}
var RICH = [
  { rank: "1*", addr: "nexa:nqtsq5g5t7zejr9zvsut586sjmm47weu4828de5tqgycpyj7", bal: "1,565.13B NEX", usd: "$595K", pct: "13.85%", last: 1210815, note: "exchanges" },
  { rank: "2", addr: "nexa:nqtsq5g55wfy26zm5r696xy8al4ypjeu8cn9q02v44lhqe43", bal: "780.00B NEX", usd: "$297K", pct: "6.90%", last: 836063 },
  { rank: "3", addr: "nexa:nqtsq5g5scpg3nk8k630sqptewymd2em9m0lsclxswy7zwhh", bal: "382.09B NEX", usd: "$145K", pct: "3.38%", last: 1209637 },
  { rank: "4", addr: "nexa:nqtsq5g5jzucu7pge4jxpajvz3h27fqdq9nepr06nr7dfaug", bal: "360.00B NEX", usd: "$137K", pct: "3.19%", last: 1127604 },
  { rank: "5", addr: "nexa:qz5nnwq08d0e95mu6dqg5x0uedrp7sf8xq8spmefg2", bal: "198.42B NEX", usd: "$75K", pct: "1.76%", last: 1148163 },
  { rank: "6", addr: "nexa:nqtsq5g5ae68atqrmvauy94jrqj6569rmvmpjlgdaz88cwjd", bal: "162.64B NEX", usd: "$62K", pct: "1.44%", last: 1210179 },
  { rank: "7", addr: "nexa:nqtsq5g5l6vnygqpuym2hrul39nzurusar0fgtpeal703nnw", bal: "151.00B NEX", usd: "$57K", pct: "1.34%", last: 966325 },
  { rank: "8", addr: "nexa:nqtsq5g5g9q4kxf27jf3kmqumh386emr3hqsa34p0xc5h9e4", bal: "108.67B NEX", usd: "$41K", pct: "0.96%", last: 1148283 }
];
function shortAddr(a) { return a.length > 24 ? a.slice(0, 12) + "…" + a.slice(-8) : a; }
function renderChain() {
  var c = CFG.chainSnapshot;
  $("chHeight").textContent = "#" + fmtInt(c.height); $("chHeightSub").textContent = "Conectando a Rostrum…";
  $("chHashrate").textContent = c.hashrate7d; $("chDiff").textContent = c.difficulty;
  $("chTxs").textContent = fmtInt(c.totalTxs); $("chTxsSub").textContent = fmtInt(c.txs24h) + " tx/24h · " + c.tps24h + " TPS";
  $("chVaults").textContent = fmtInt(c.vaults); $("chVaultsSub").textContent = c.vaultTvlNexa + " bloqueados (" + c.vaultTvlUsd + ")";
  $("chUtxo").textContent = c.utxoSet.split(" /")[0]; $("chUtxoSub").textContent = c.utxoSet + " set UTXO";
  $("chQc").textContent = c.qcChainScore + " / 100"; $("chQcSub").textContent = c.qcAddressesResilient + "% resilientes";
  $("chWork").textContent = c.chainWork; $("chWorkSub").textContent = c.dataSize;
  $("blocksBody").innerHTML = c.blocks.map(function (b) { return "<tr><td class='mono'>#" + fmtInt(b.height) + "</td><td class='mono small'>" + esc(b.time) + "</td><td>" + esc(b.miner) + "</td><td class='num'>" + b.txs + "</td><td class='num'>" + fmtCompact(b.volumeNexa) + "</td></tr>"; }).join("");
  $("unlocksBody").innerHTML = c.unlocks.map(function (u) {
    var remain = Math.max(u.block - c.height, 0);
    return "<tr><td><span class='addr'><a href='" + esc(explorerAddr(u.address)) + "' target='_blank' rel='noopener'>" + esc(shortAddr(u.address)) + "</a></span></td>" +
      "<td class='num mono'>" + fmtInt(u.block) + "</td><td class='num' style='color:var(--gold2)'>" + fmtCompact(u.amountNexa) + " NEX</td><td class='num small'>" + fmtInt(remain) + " bloq*</td></tr>";
  }).join("");
  $("richBody").innerHTML = RICH.map(function (r) {
    return "<tr><td class='mono'>" + esc(r.rank) + "</td><td><span class='addr'><a href='" + esc(explorerAddr(r.addr)) + "' target='_blank' rel='noopener'>" + esc(shortAddr(r.addr)) + "</a></span>" + (r.note ? " <span class='tagx'>" + esc(r.note) + "</span>" : "") + "</td>" +
      "<td class='num small'>" + esc(r.bal) + "<div>" + esc(r.usd) + "</div></td><td class='num' style='color:var(--gold2)'>" + esc(r.pct) + "</td>" +
      "<td class='num mono'><a href='" + CFG.explorer + "/block/" + r.last + "' target='_blank' rel='noopener'>" + fmtInt(r.last) + "</a></td></tr>";
  }).join("");
}

function loadSocialBundle() {
  if (!state.proxyOk) return;
  fetch("/api/social").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return;
    state.socialData = d;
    var yt = $("ytFeed");
    if (yt && d.youtube && d.youtube.length) {
      yt.innerHTML = d.youtube.map(function (v) {
        return "<a class='sig info' style='display:flex;gap:10px;align-items:center' href='" + esc(safeUrl(v.url)) + "' target='_blank' rel='noopener'>" +
          (v.thumb ? "<img src='" + esc(v.thumb) + "' style='width:84px;height:48px;object-fit:cover;border-radius:7px;flex:none'>" : "") +
          "<div><div class='t'>" + fmtDate(v.published) + " · @nexacoin</div><div class='h' style='color:var(--txt)'>" + esc(v.title) + "</div></div></a>";
      }).join("");
    }
    var gn = $("gnewsFeed");
    if (gn) {
      var combined = [];
      (d.telegram || []).slice(0, 5).forEach(function (tg) {
        combined.push("<a class='sig info' href='" + esc(safeUrl(tg.url)) + "' target='_blank' rel='noopener'>" +
          "<div class='t'>✈️ Telegram @nexacoin " + (tg.date ? fmtDate(tg.date) : "en vivo") + "</div>" +
          "<div class='h' style='color:var(--txt)'>" + esc(tg.text) + "</div></a>");
      });
      (d.reddit || []).slice(0, 4).forEach(function (rd) {
        combined.push("<a class='sig warn' href='" + esc(safeUrl(rd.url)) + "' target='_blank' rel='noopener'>" +
          "<div class='t'>👾 Reddit r/Nexa · " + fmtDate(rd.published) + "</div>" +
          "<div class='h' style='color:var(--txt)'>" + esc(rd.title) + "</div></a>");
      });
      (d.googleNews || []).forEach(function (n) {
        combined.push("<a class='sig buy' href='" + esc(safeUrl(n.url)) + "' target='_blank' rel='noopener'>" +
          "<div class='t'>📰 " + esc(n.published) + " · " + esc(n.source) + "</div>" +
          "<div class='h' style='color:var(--txt)'>" + esc(n.title) + "</div></a>");
      });
      if (combined.length) gn.innerHTML = combined.join("");
    }
    if (d.coingeckoSocial) {
      if ($("socCgWatch") && d.coingeckoSocial.watchlistUsers) $("socCgWatch").textContent = fmtInt(d.coingeckoSocial.watchlistUsers);
      if ($("socCgSent") && d.coingeckoSocial.sentimentUp != null) $("socCgSent").textContent = d.coingeckoSocial.sentimentUp + "% 👍";
    }
    if (d.cmc && d.cmc.rank && $("socRanks")) {
      $("socRanks").textContent = "#" + d.cmc.rank + " / #" + (state.market.rank || 1547);
    }
  }).catch(function () { });
}
function renderNews(items, live) {
  $("newsBadge").textContent = live ? "EN VIVO · foro + sociales" : "SNAPSHOT";
  $("newsGrid").innerHTML = items.slice(0, 6).map(function (n) {
    var img = n.image || CFG.logo;
    return "<article class='news-card'><img src='" + esc(img) + "' alt='' loading='lazy' data-fb='" + esc(CFG.logo) + "'>" +
      "<div class='b'><h3><a href='" + esc(safeUrl(n.url)) + "' target='_blank' rel='noopener' style='color:var(--txt)'>" + esc(n.title) + "</a></h3>" +
      "<p>" + esc(n.excerpt || "") + "</p>" +
      "<div>" + (n.tags || []).map(function (t) { return "<span class='tagx'>" + esc(t) + "</span>"; }).join("") + "</div>" +
      "<div class='meta'>" + fmtDate(n.date) + (n.author ? " · @" + esc(n.author) : "") + (n.views != null ? " · 👀 " + fmtInt(n.views) : "") + "</div></div></article>";
  }).join("");
  var gridEl = $("newsGrid");
  if (gridEl) gridEl.querySelectorAll("img[data-fb]").forEach(function (im) {
    im.addEventListener("error", function () { var fb = im.getAttribute("data-fb"); if (fb && im.src !== fb) im.src = fb; }, { once: true });
  });
}
function loadNews() {
  fetchJson("https://forum.nexa.org/latest.json?no_definitions=true&page=0", 12000, true).then(function (d) {
    var users = {}; (d.users || []).forEach(function (u) { users[u.id] = u.username; });
    var topics = (d.topic_list && d.topic_list.topics) || [];
    var items = topics.map(function (t) {
      var img = t.image_url || null; if (img && img.indexOf("/") === 0) img = "https://forum.nexa.org" + img;
      var author = (t.posters && t.posters[0]) ? (users[t.posters[0].user_id] || null) : null;
      var tags = (t.tags || []).map(function (x) { return (typeof x === "string") ? x : (x.name || x.slug || ""); }).filter(Boolean);
      return {
        id: t.id, title: (t.fancy_title || t.title || "Sin título").replace(/<[^>]*>/g, ""), date: t.created_at,
        url: "https://forum.nexa.org/t/" + t.slug + "/" + t.id, tags: tags.slice(0, 3), views: t.views, image: img, author: author,
        excerpt: (t.excerpt || "").replace(/<[^>]*>/g, "").slice(0, 150)
      };
    }).filter(function (x) { return x.title; });
    if (!items.length) throw new Error("vacío");
    state.forumItems = items;
    safe(function () {
      var first = !state.forumSeeded; state.forumSeeded = true; if (!state.forumSeen) state.forumSeen = {};
      items.forEach(function (n) {
        if (n.id == null) return; var seen = !!state.forumSeen[n.id]; state.forumSeen[n.id] = 1;
        if (first) addChartEvent({ id: "forum:" + n.id, date: n.date, label: "🗞️ " + shortLabel(n.title, 34), kind: "news", url: n.url }, false);
        else if (!seen) addChartEvent({ id: "forum:" + n.id, date: n.date, label: "🗞️ " + shortLabel(n.title, 34), kind: "newsLive", url: n.url }, true);
      });
    });
    renderNews(items, true); setSource("forum", true);
  }).catch(function () { renderNews(CFG.newsFallback, false); setSource("forum", false); });
}
function renderRepos(list) {
  $("reposGrid").innerHTML = list.slice(0, 6).map(function (r) {
    return "<a class='soc' href='" + esc(safeUrl(r.url)) + "' target='_blank' rel='noopener'><h3>🦊 " + esc(r.name) + "</h3><p>" + esc(r.desc || "") + "</p><p class='mono small mt8' style='color:var(--gold2)'>⭐ " + fmtInt(r.stars) + " · 🍴 " + fmtInt(r.forks) + "</p></a>";
  }).join("");
}
function renderRelease(rel) {
  $("releaseCard").innerHTML = "<h3>🚀 " + esc(rel.name) + " <span class='tagx'>" + esc(rel.tag) + "</span></h3>" +
    "<p class='small'>Publicado " + fmtDate(rel.releasedAt) + " · <a href='" + esc(safeUrl(rel.notesUrl)) + "' target='_blank' rel='noopener'>Notas ↗</a> · <a href='" + esc(safeUrl(CFG.release.winUrl)) + "' target='_blank' rel='noopener'>Windows .exe ↗</a></p>";
}
function loadGitlab() {
  fetchJson("https://gitlab.com/api/v4/groups/nexa/projects?per_page=20&order_by=last_activity_at", 12000, state.proxyOk).then(function (list) {
    var items = (list || []).map(function (p) { return { id: p.id, name: p.name_with_namespace || p.name, desc: p.description || "", stars: p.star_count, forks: p.forks_count, updated: p.last_activity_at, url: p.web_url, path: p.path_with_namespace }; });
    if (items.length) renderRepos(items); setSource("git", true);
    if (state.proxyOk && items.length) {
      Promise.all(items.slice(0, 2).map(function (p) {
        return fetchJson("https://gitlab.com/api/v4/projects/" + p.id + "/events?per_page=5", 8000, true).then(function (evs) {
          return (evs || []).map(function (ev) { return { repo: p.path, action: ev.action_name, title: ev.target_title || (ev.push_data && ev.push_data.commit_title) || ev.target_type || "actividad", at: ev.created_at, author: ev.author_username }; });
        }).catch(function () { return []; });
      })).then(function (arr) {
        var flat = [].concat.apply([], arr).sort(function (a, b) { return new Date(b.at) - new Date(a.at); }).slice(0, 8);
        state.devItems = flat;
        var box = $("devEventsFeed");
        if (box && flat.length) {
          box.innerHTML = flat.map(function (ev) {
            return "<div class='sig info'><div class='t'>" + fmtDate(ev.at) + " · " + esc(ev.repo) + "</div><div class='h'>" + esc(ev.action) + " · " + esc(ev.author || "") + "</div><div class='d'>" + esc(ev.title) + "</div></div>";
          }).join("");
          var newest = flat[0];
          if (newest && !state.devLastAt) state.devLastAt = newest.at;
          else if (newest && newest.at !== state.devLastAt) {
            state.devLastAt = newest.at;
            pushRadarAnomaly("dev:" + newest.at, "dev", "GITLAB", "Actividad en " + newest.repo, newest.action + ": " + newest.title, "https://gitlab.com/" + newest.repo);
          }
        }
      });
    }
    var node = list.filter(function (p) { return p.path_with_namespace === "nexa/nexa"; })[0], pid = node ? node.id : 36494453;
    return fetchJson("https://gitlab.com/api/v4/projects/" + pid + "/releases?per_page=5", 12000, state.proxyOk);
  }).then(function (rels) {
    var r = rels && rels[0]; if (!r) return;
    var ver = String(r.tag_name || "").replace(/^nexa/i, "");
    renderRelease({ name: r.name || CFG.release.name, tag: r.tag_name || CFG.release.tag, releasedAt: r.released_at || r.created_at, notesUrl: "https://gitlab.com/nexa/nexa/-/blob/dev/doc/release-notes/" + ver + ".md" });
  }).catch(function () {
    renderRepos(CFG.reposFallback); renderRelease({ name: CFG.release.name, tag: CFG.release.tag, releasedAt: CFG.release.releasedAt, notesUrl: CFG.release.notesUrl }); setSource("git", false);
  });
}

/* ============ Desarrollo en Vivo: todos los repositorios cada 1 hora ============ */
function renderDevView() {
  var data = state.devBundle;
  if (!data) return;
  if ($("devRepoCount")) $("devRepoCount").textContent = fmtInt(data.reposCount || (data.repos && data.repos.length) || 0);
  if ($("devLastCheck")) $("devLastCheck").textContent = data.checkedAt ? fmtDateTime(data.checkedAt) : "—";
  if ($("devNextCheck")) $("devNextCheck").textContent = data.nextCheckAt ? fmtDateTime(data.nextCheckAt) : "en 1 hora";
  if ($("devNewCount")) $("devNewCount").textContent = String(state.devUnreadAlerts || 0);
  var badge = $("devLiveBadge");
  if (badge) {
    badge.textContent = "✅ VIGILANDO " + (data.reposCount || (data.repos || []).length) + " REPOS · " + (data.checkedAt ? fmtTime(data.checkedAt) : "EN VIVO");
    badge.className = "badge";
  }
  var qEl = $("devRepoFilter"), q = (qEl ? qEl.value : "").trim().toLowerCase();
  var tbCommits = $("devCommitsBody");
  if (tbCommits) {
    var commits = (data.commits || []).filter(function (c) {
      if (!q) return true;
      return (String(c.repo || "").toLowerCase().indexOf(q) >= 0) ||
        (String(c.author || "").toLowerCase().indexOf(q) >= 0) ||
        (String(c.title || "").toLowerCase().indexOf(q) >= 0) ||
        (String(c.detail || "").toLowerCase().indexOf(q) >= 0);
    });
    tbCommits.innerHTML = commits.length ? commits.slice(0, 60).map(function (c) {
      var detailDiff = (c.detail && c.detail !== c.title) ? ("<div class='small' style='color:var(--mut);margin-top:2px'>" + esc(shortLabel(c.detail, 130)) + "</div>") : "";
      return "<tr>" +
        "<td class='mono small'>" + esc(fmtDateTime(c.at)) + "</td>" +
        "<td><b>" + esc(c.repo) + "</b> <span class='tagx'>" + esc(c.branch || "main") + "</span></td>" +
        "<td class='mono small' style='color:var(--gold2)'>" + esc(c.author || "dev") + "</td>" +
        "<td><b>" + esc(c.title) + "</b>" + detailDiff + "</td>" +
        "<td class='mono small'><a href='" + esc(safeUrl(c.url || c.repoUrl || "#")) + "' target='_blank' rel='noopener'>" + esc(c.shortId || "ver") + " ↗</a></td>" +
      "</tr>";
    }).join("") : "<tr><td colspan='5' class='small'>Sin modificaciones que coincidan con el filtro.</td></tr>";
  }
  var tbRepos = $("devAllReposBody");
  if (tbRepos) {
    var repos = (data.repos || []).filter(function (r) {
      if (!q) return true;
      return (String(r.name || "").toLowerCase().indexOf(q) >= 0) || (String(r.desc || "").toLowerCase().indexOf(q) >= 0);
    });
    tbRepos.innerHTML = repos.length ? repos.map(function (r) {
      return "<tr>" +
        "<td><b>" + esc(r.name) + "</b></td>" +
        "<td class='small'>" + esc(r.desc || "Repositorio oficial Nexa") + "</td>" +
        "<td class='mono small'>" + esc(r.branch || "main") + "</td>" +
        "<td class='mono small'>" + esc(fmtDateTime(r.updated)) + "</td>" +
        "<td class='mono small'><a href='" + esc(safeUrl(r.url || "#")) + "' target='_blank' rel='noopener'>Abrir ↗</a></td>" +
      "</tr>";
    }).join("") : "<tr><td colspan='5' class='small'>Sin repositorios que coincidan con el filtro.</td></tr>";
  }
}
function loadDevActivity(force) {
  var btn = $("btnDevCheckNow");
  if (btn && force) { btn.disabled = true; btn.textContent = "⏳ Escaneando 66+ repositorios…"; }
  var finish = function () { if (btn) { btn.disabled = false; btn.textContent = "🔄 Verificar todos los repositorios ahora"; } };
  if (!state.proxyOk) {
    return fetchJson("https://gitlab.com/api/v4/groups/nexa/projects?include_subgroups=true&per_page=100&order_by=last_activity_at", 12000, false)
      .then(function (rows) {
        var repos = (rows || []).filter(function (p) { return !p.archived; }).map(function (p) {
          return { id: p.id, name: p.path_with_namespace || p.name, desc: p.description || "", branch: p.default_branch || "main", updated: p.last_activity_at, url: p.web_url };
        });
        state.devBundle = { ok: true, reposCount: repos.length, repos: repos, commits: state.devItems || [], newAlerts: [], checkedAt: Date.now(), nextCheckAt: Date.now() + 3600000 };
        renderDevView(); finish();
      }).catch(finish);
  }
  return fetch("/api/dev-activity" + (force ? "?force=1" : "")).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    finish();
    if (!d || !d.ok) return;
    state.devBundle = d;
    if (d.newAlerts && d.newAlerts.length) {
      state.devUnreadAlerts = (state.devUnreadAlerts || 0) + d.newAlerts.length;
      d.newAlerts.slice(0, 5).forEach(function (al) {
        pushRadarAnomaly("devfull:" + al.id, "dev", "DESARROLLO 🛠️", al.repo + " · " + al.author, fmtDateTime(al.at) + " — " + al.title, al.url);
      });
      var top = d.newAlerts[0];
      toast("🛠️ Modificación en repo Nexa", top.repo + " (" + top.author + "): " + shortLabel(top.title, 70));
    }
    setSource("git", true);
    renderDevView();
  }).catch(finish);
}
function renderSocial() {
  var L = CFG.links;
  var items = [
    ["🐦", "X · @NexaMoney", "Perfil oficial (~32.8K seguidores)", L.twitter],
    ["✈️", "Telegram @nexacoin", "Comunidad oficial en Telegram", L.telegram],
    ["🎮", "Discord oficial", "Canales de desarrollo", L.discord],
    ["💬", "Foro oficial", "Anuncios y roadmap", L.forum],
    ["🌐", "nexa.org", "Web oficial y wallets", L.website],
    ["🔗", "Linktree oficial", "Todos los enlaces", L.linktree]
  ];
  $("socialGrid").innerHTML = items.map(function (s) {
    return "<a class='soc' href='" + esc(safeUrl(s[3])) + "' target='_blank' rel='noopener'><h3>" + esc(s[0]) + " " + esc(s[1]) + "</h3><p>" + esc(s[2]) + "</p></a>";
  }).join("");
}

/* ============ eventos e init ============ */
function bindEvents() {
  /* Todas las categorías: sidebar (PC), barra inferior (móvil) y hoja de categorías */
  document.querySelectorAll("[data-view]").forEach(function (b) {
    b.addEventListener("click", function () { switchView(b.getAttribute("data-view")); });
  });
  var catBd = $("catSheetBackdrop");
  if ($("openCatSheetBtn")) $("openCatSheetBtn").addEventListener("click", function () { openCatSheet(); });
  if ($("closeCatSheetBtn")) $("closeCatSheetBtn").addEventListener("click", function () { closeCatSheet(); });
  if (catBd) catBd.addEventListener("click", function (ev) { if (ev.target === catBd) closeCatSheet(); });
  if ($("catWizardBtn")) $("catWizardBtn").addEventListener("click", function () { closeCatSheet(); safe(function () { openWizard(0); }); });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && catBd && catBd.classList.contains("open")) closeCatSheet();
  });
  /* Flechas izquierda/derecha sobre la barra inferior: cambiar de categoría principal */
  var bottomNav = $("bottomNav");
  if (bottomNav) bottomNav.addEventListener("keydown", function (ev) {
    if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
    var btns = Array.prototype.slice.call(bottomNav.querySelectorAll("[data-view]"));
    var idx = -1;
    btns.forEach(function (b, i) { if (b.classList.contains("active")) idx = i; });
    if (idx === -1) idx = 0;
    var next = btns[(idx + (ev.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length];
    if (next) { switchView(next.getAttribute("data-view")); next.focus(); }
  });
  /* Enlace directo: #view-explosivos abre esa categoría al cargar/compartir */
  var hashView = (location.hash || "").replace("#view-", "").replace("#", "");
  if (hashView && VIEW_META[hashView] && hashView !== "mercado") switchView(hashView);
  var stg = $("sideToggle"); if (stg) stg.addEventListener("click", function () { $("sidebar").classList.toggle("collapsed"); });
  var jex = $("jumpExplBtn"); if (jex) jex.addEventListener("click", function () { switchView("explosivos"); });

  /* Convertidor bidireccional */
  $("convUsd").addEventListener("input", function () { state.lastEdited = "usd"; renderConverter(); });
  $("convNexa").addEventListener("input", function () { state.lastEdited = "nexa"; renderConverter(); });
  if ($("convSwapBtn")) $("convSwapBtn").addEventListener("click", function () {
    if (state.lastEdited === "usd") { state.lastEdited = "nexa"; $("convNexa").focus(); }
    else { state.lastEdited = "usd"; $("convUsd").focus(); }
    renderConverter();
  });
  document.querySelectorAll("[data-usd]").forEach(function (b) { b.addEventListener("click", function () { $("convUsd").value = b.getAttribute("data-usd"); state.lastEdited = "usd"; renderConverter(); }); });
  document.querySelectorAll("[data-nexa]").forEach(function (b) { b.addEventListener("click", function () { $("convNexa").value = Number(b.getAttribute("data-nexa")).toLocaleString("en-US"); state.lastEdited = "nexa"; renderConverter(); }); });

  /* Gráfico y temporalidad */
  /* Gráfico y temporalidad + Fullscreen */
  if ($("btnModeTv")) $("btnModeTv").addEventListener("click", function () { setChartMode("tv"); });
  if ($("btnModeLw")) $("btnModeLw").addEventListener("click", function () { setChartMode("lw"); });
  function syncFsBtn() {
    var card = $("chartCard"), btn = $("btnChartFullscreen");
    var active = !!(card && (document.fullscreenElement === card || card.classList.contains("chart-fs")));
    if (btn) btn.textContent = active ? "✕ Salir Pantalla Completa" : "⛶ Pantalla Completa";
    if (btn) btn.classList.toggle("active", active);
    setTimeout(function () {
      if (state.chartRefs && state.chartRefs.chart && $("mainChart")) {
        state.chartRefs.chart.resize($("mainChart").clientWidth || 900, $("mainChart").clientHeight || 640);
        safe(drawChartOverlay);
      }
      Object.keys(state.echartsCache).forEach(function (k) { try { state.echartsCache[k].resize(); } catch (e) { } });
    }, 60);
  }
  if ($("btnChartFullscreen")) $("btnChartFullscreen").addEventListener("click", function () {
    var card = $("chartCard"); if (!card) return;
    if (document.fullscreenElement === card) {
      try { document.exitFullscreen(); } catch (e) { }
      card.classList.remove("chart-fs"); syncFsBtn();
    } else if (card.classList.contains("chart-fs")) {
      card.classList.remove("chart-fs"); syncFsBtn();
    } else if (card.requestFullscreen) {
      card.requestFullscreen().then(syncFsBtn).catch(function () { card.classList.toggle("chart-fs"); syncFsBtn(); });
    } else {
      card.classList.toggle("chart-fs"); syncFsBtn();
    }
  });
  document.addEventListener("fullscreenchange", syncFsBtn);
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && $("chartCard") && $("chartCard").classList.contains("chart-fs")) {
      $("chartCard").classList.remove("chart-fs"); syncFsBtn();
    }
  });
  document.querySelectorAll(".tf-btn[data-tf]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".tf-btn[data-tf]").forEach(function (x) { x.classList.remove("active"); });
      b.classList.add("active"); state.tf = b.getAttribute("data-tf"); state.tfLabel = b.textContent.trim(); state.needFit = true; state.signalSeen = {};
      if ($("tfExplain")) $("tfExplain").textContent = TF_EXPLAIN[state.tf] || "";
      if ($("tfLabel")) $("tfLabel").textContent = state.tfLabel;
      $("indBadge").textContent = "TF " + state.tfLabel;
      if ($("tfBadge")) $("tfBadge").textContent = (state.chartMode === "tv" ? "TRADINGVIEW · " : "NEXATAG HITOS · ") + state.tfLabel;
      if (state.chartMode === "tv") initTradingViewWidget(state.tf);
      safe(function () { subscribeMexcWs(state.tf); if (!mexcWs.ws) connectMexcWs(); });
      loadCandles(state.tf);
    });
  });
  if ($("chartRetry")) $("chartRetry").addEventListener("click", function () { loadCandles(state.tf); });
  if ($("eventChips")) $("eventChips").addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-evidx]") : null; if (!btn) return;
    var ev = (state.chipEvents || [])[Number(btn.getAttribute("data-evidx"))]; if (ev) jumpToEvent(ev);
  });
  ["tglEma", "tglVol", "tglBb", "tglFuture"].forEach(function (id) { var el = $(id); if (el) el.addEventListener("change", function () { if (state.ind) renderMainChart(state.ind); else safe(drawChartOverlay); }); });
  $("whaleThreshold").addEventListener("change", function () { if (state.rawTrades.length) renderWhales(false); });

  /* Las Voces de la IA + ORÁCULO */
  ["Gemini", "Nvidia", "Groq", "Groq_qwen", "Openrouter", "Oracle"].forEach(function (cap) {
    var low = cap.toLowerCase(), inp = $("aiKey" + cap);
    if (inp) {
      inp.value = aiKeys[low] || (low === "groq_qwen" ? aiKeys.groq : "") || "";
      inp.addEventListener("input", function () { aiKeys[low] = inp.value.trim(); persistAiKeys(); saveServerAiKeysSoon(); applyAiKeyInputs(); });
    }
  });
  applyAiKeyInputs();
  var nm = $("nvidiaModel");
  if (nm) {
    if (aiKeys.nvidiaModel) nm.value = aiKeys.nvidiaModel;
    nm.addEventListener("change", function () { aiKeys.nvidiaModel = nm.value; persistAiKeys(); saveServerAiKeysSoon(); });
  }
  var om = $("oracleModel");
  if (om) {
    if (aiKeys.oracleModel) om.value = aiKeys.oracleModel;
    om.addEventListener("change", function () { aiKeys.oracleModel = om.value; persistAiKeys(); saveServerAiKeysSoon(); });
  }
  document.querySelectorAll("[data-run-ai]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var v = btn.getAttribute("data-run-ai");
      if (v === "local") runLocalAiVoice(true); else runRemoteAiVoice(v);
    });
  });
  if ($("btnRunOracle")) $("btnRunOracle").addEventListener("click", function () { runOracleVoice(); });
  if ($("btnRunOracleLocal")) $("btnRunOracleLocal").addEventListener("click", function () { runOracleLocalSynthesis(true); });
  if ($("aiAnalyzeAllBtn")) $("aiAnalyzeAllBtn").addEventListener("click", function () {
    runLocalAiVoice(true);
    var jobs = AI_REMOTE_LIST.map(function (p) { return runRemoteAiVoice(p); });
    Promise.all(jobs).then(function () {
      if (updateOracleGate()) {
        var spec = (om ? om.value : "nvidia|nvidia/nemotron-3-ultra-550b-a55b").split("|");
        if (aiKeys.oracle || aiKeys[spec[0]] || serverHasKey.oracle || serverHasKey[spec[0]]) runOracleVoice();
        else runOracleLocalSynthesis(true);
      } else {
        toast("Consejo incompleto", "El Oráculo se habilitará automáticamente cuando los 6 miembros completen su análisis.");
      }
    });
  });
  if ($("aiClearMemBtn")) $("aiClearMemBtn").addEventListener("click", function () {
    aiMemory = { local: [], gemini: [], nvidia: [], groq: [], groq_qwen: [], openrouter: [], oracle: [] }; lsSet("nexatag_ai_mem_v1", aiMemory);
    if (state.proxyOk) fetch("/api/ai/memory", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(function () { });
    AI_VOICES_ALL.forEach(function (v) {
      var cap = v.charAt(0).toUpperCase() + v.slice(1);
      if ($("aiOut" + cap)) $("aiOut" + cap).value = "";
      if ($("aiPred" + cap)) $("aiPred" + cap).textContent = "—";
      ["Short", "Mid", "Long"].forEach(function (h) { setSemaPill("aiSema" + h + cap, "NEUTRO"); });
    });
    updateAiMemoryBadges(); updateOracleGate(); toast("Memoria borrada", "Historial de análisis reiniciado.");
  });
  document.querySelectorAll("[data-speak-ai]").forEach(function (btn) {
    btn.addEventListener("click", function () { speakAiVoice(btn.getAttribute("data-speak-ai")); });
  });
  if ($("voicePlayAllBtn")) $("voicePlayAllBtn").addEventListener("click", playAllCouncilVoices);
  if ($("voiceStopAllBtn")) $("voiceStopAllBtn").addEventListener("click", function () { stopAllVoices(false); });

  /* Rutina diaria + envío de Arte + Audio al grupo */
  ["dailyEnabled", "dailyTime", "tgToken", "tgChatId", "dcWebhook"].forEach(function (id) {
    var el = $(id); if (!el) return;
    el.addEventListener(el.type === "checkbox" || el.type === "time" ? "change" : "input", saveDailyConfig);
  });
  if ($("btnDailyPreview")) $("btnDailyPreview").addEventListener("click", function () {
    if (!state.proxyOk) { toast("Requiere server.py", "Abre con ABRIR-DASHBOARD.bat."); return; }
    saveDailyConfig();
    if ($("dailyStatusTxt")) $("dailyStatusTxt").textContent = "🎨 Generando arte ilustrado en colores + audio neural de Aurelio Rex…";
    fetch("/api/daily/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then(function (r) { return r.json(); }).then(function (d) {
        refreshDailyStatus();
        toast(d.ok ? "✅ Vista previa lista" : "⚠️ Error", d.error || "Arte diario y audio listos.");
      }).catch(function () { });
  });
  if ($("btnDailyRunNow")) $("btnDailyRunNow").addEventListener("click", function () {
    if (!state.proxyOk) { toast("Requiere server.py", "Abre con ABRIR-DASHBOARD.bat."); return; }
    saveDailyConfig();
    if ($("dailyStatusTxt")) $("dailyStatusTxt").textContent = "⏳ Ejecutando los 6 miembros del Consejo -> Oráculo -> Arte + Audio -> Envío al grupo (puede tardar ~35 s)…";
    fetch("/api/daily/run-now", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sendGroup: true }) })
      .then(function (r) { return r.json(); }).then(function (d) {
        loadServerAiMemory();
        refreshDailyStatus();
        toast(d.ok ? "🚀 Rutina diaria ejecutada" : "⚠️ Error", d.error || "Consejo, Oráculo, Arte y Audio completados.");
      }).catch(function (e) { if ($("dailyStatusTxt")) $("dailyStatusTxt").textContent = "⚠️ Error: " + (e && e.message); });
  });

  /* Wizard fijo */
  if ($("btnDevCheckNow")) $("btnDevCheckNow").addEventListener("click", function () { loadDevActivity(true); });
  if ($("devRepoFilter")) $("devRepoFilter").addEventListener("input", renderDevView);
  if ($("openWizardBtn")) $("openWizardBtn").addEventListener("click", function () { openWizard(0); });
  if ($("openWizardTopBtn")) $("openWizardTopBtn").addEventListener("click", function () { openWizard(0); });
  if ($("wizCloseBtn")) $("wizCloseBtn").addEventListener("click", closeWizard);
  if ($("wizardModal")) $("wizardModal").addEventListener("click", function (ev) { if (ev.target === $("wizardModal")) closeWizard(); });
  if ($("wizPrevBtn")) $("wizPrevBtn").addEventListener("click", function () { renderWizardStep(wizardIdx - 1); });
  if ($("wizNextBtn")) $("wizNextBtn").addEventListener("click", function () {
    if (wizardIdx >= WIZARD_STEPS.length - 1) closeWizard(); else renderWizardStep(wizardIdx + 1);
  });
  if ($("wizGoTabBtn")) $("wizGoTabBtn").addEventListener("click", function () {
    var st = WIZARD_STEPS[wizardIdx]; closeWizard(); if (st && st.tab) switchView(st.tab);
  });

  /* Alertas + WhatsApp automático */
  $("alertForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var type = $("alType").value, val = parseFloat($("alValue").value), label = $("alLabel").value.trim();
    if (isNaN(val)) { toast("Valor inválido", "Escribe un número válido."); return; }
    var notify = $("alNotify").checked;
    if (notify && window.Notification && Notification.permission === "default") { Notification.requestPermission(); }
    alerts.push({ id: "a" + Date.now(), type: type, value: val, label: label || ALERT_LABEL[type] + " " + alertValueText({ type: type, value: val }), notify: notify, last: 0 });
    lsSet("nexatag_alerts_v1", alerts); syncWaToServer(); renderAlerts();
    $("alValue").value = ""; $("alLabel").value = "";
    toast("✅ Regla guardada", ALERT_LABEL[type] + " " + alertValueText({ type: type, value: val }));
    checkAlerts();
  });
  var waPhone = $("waPhone"), waKey = $("waKey"), waAuto = $("waAuto"), waDigestAuto = $("waDigestAuto"), waStatus = $("waStatus");
  if (waPhone) { waPhone.value = waCfg.phone || ""; waPhone.addEventListener("input", function () { waCfg.phone = waPhone.value.trim(); lsSet("nexatag_wa_v1", waCfg); syncWaToServer(); if (waStatus && waReady()) waStatus.textContent = "✅ Envío automático ACTIVO 24/7."; }); }
  if (waKey) { waKey.value = waCfg.key || ""; waKey.addEventListener("input", function () { waCfg.key = waKey.value.trim(); lsSet("nexatag_wa_v1", waCfg); syncWaToServer(); if (waStatus && waReady()) waStatus.textContent = "✅ Envío automático ACTIVO 24/7."; }); }
  if (waAuto) { waAuto.checked = !!waCfg.auto; waAuto.addEventListener("change", function () { waCfg.auto = !!waAuto.checked; lsSet("nexatag_wa_v1", waCfg); syncWaToServer(); }); }
  if (waDigestAuto) { waDigestAuto.checked = !!waCfg.digestAuto; waDigestAuto.addEventListener("change", function () { waCfg.digestAuto = !!waDigestAuto.checked; lsSet("nexatag_wa_v1", waCfg); syncWaToServer(); scheduleWaDigest(); }); }
  if (waStatus && waReady()) waStatus.textContent = "✅ Envío automático ACTIVO 24/7 (navegador + server.py).";
  if ($("btnDetectTgChat")) $("btnDetectTgChat").addEventListener("click", function () {
    if (!state.proxyOk) { toast("Requiere server.py", "Abre con ABRIR-DASHBOARD.bat."); return; }
    var tok = ($("tgToken") && $("tgToken").value.trim()) || "";
    if (!tok) { toast("Token faltante", "Pega primero el Token del bot de @BotFather."); return; }
    if (tok === SECRET_MASK_JS) { toast("Token en servidor", "Tu token ya está guardado (enmascarado). Pega el token real solo si quieres reemplazarlo."); return; }
    fetch("/api/daily/detect-tg-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tgToken: tok }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok || !res.d.ok) { toast("⚠️ Telegram", (res.d && res.d.error) || "No se pudo detectar."); return; }
        var rec = res.d.recommended;
        if (!rec) { toast("Sin mensajes recientes", "Agrega el bot a tu grupo y envía 'hola' en el chat grupal; luego pulsa Detectar otra vez."); return; }
        if ($("tgChatId")) $("tgChatId").value = rec.id;
        saveDailyConfig();
        toast("✅ Grupo detectado", rec.title + " (" + rec.id + ")");
      }).catch(function (e) { toast("⚠️ Error", e && e.message); });
  });
  if ($("btnTestGroup")) $("btnTestGroup").addEventListener("click", function () {
    if (!state.proxyOk) { toast("Requiere server.py", "Abre con ABRIR-DASHBOARD.bat."); return; }
    saveDailyConfig(); syncWaToServer();
    fetch("/api/alerts/test-group", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "✅ NexaTag conectado al Grupo · $NEXA " + fmtPrice(state.price) + " · " + fmtDateTime(Date.now()) }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok || !res.d.ok) { toast("⚠️ Sin canales", (res.d && res.d.error) || "Configura Telegram, Discord o WhatsApp."); return; }
        var msg = "Prueba enviada: " + JSON.stringify(res.d.delivery);
        if (waStatus) waStatus.textContent = "✅ " + msg;
        toast("📨 Conexión grupal probada", msg);
      }).catch(function (e) { toast("⚠️ Error", e && e.message); });
  });
  if ($("waDigestPreview")) $("waDigestPreview").addEventListener("click", function () { var dp = $("digestPreview"); if (dp) { dp.style.display = ""; } buildDigest().then(function (t) { if (dp) dp.textContent = t; }); });
  if ($("waDigestNow")) $("waDigestNow").addEventListener("click", function () { var dp = $("digestPreview"); if (dp) { dp.style.display = ""; } sendDigest(true).then(function (r) { if (dp) dp.textContent = r.txt; }); });
  if ($("btnNotify")) $("btnNotify").addEventListener("click", function () { if (window.Notification) Notification.requestPermission(); });
  $("watchForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var label = $("watchLabel").value.trim() || "Dirección", addr = $("watchAddr").value.trim(); if (!addr) return;
    if (addr.indexOf("nexa:") !== 0) addr = "nexa:" + addr.replace(/^nexa:/, "");
    watchList.push({ label: label, address: addr }); lsSet("nexatag_watch_v1", watchList); renderWatch();
    $("watchLabel").value = ""; $("watchAddr").value = ""; toast("👁 Dirección añadida", label);
  });
  window.addEventListener("resize", function () {
    if (state.chartRefs && state.chartRefs.chart && $("mainChart")) { state.chartRefs.chart.resize($("mainChart").clientWidth || 900, $("mainChart").clientHeight || 640); safe(drawChartOverlay); }
    Object.keys(state.echartsCache).forEach(function (k) { try { state.echartsCache[k].resize(); } catch (e) { } });
  });
  scheduleWaDigest();
}
var dailyCfg = { enabled: false, dailyTime: "20:00", tgToken: "", tgChatId: "", discordWebhook: "", oracleModel: "nvidia|nvidia/nemotron-3-ultra-550b-a55b" };
function saveDailyConfig() {
  if (!state.proxyOk) return;
  dailyCfg.enabled = !!($("dailyEnabled") && $("dailyEnabled").checked);
  dailyCfg.dailyTime = ($("dailyTime") && $("dailyTime").value) || "20:00";
  dailyCfg.tgToken = ($("tgToken") && $("tgToken").value.trim()) || "";
  dailyCfg.tgChatId = ($("tgChatId") && $("tgChatId").value.trim()) || "";
  dailyCfg.discordWebhook = ($("dcWebhook") && $("dcWebhook").value.trim()) || "";
  dailyCfg.oracleModel = aiKeys.oracleModel || "nvidia|nvidia/nemotron-3-ultra-550b-a55b";
  fetch("/api/daily-config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dailyCfg) }).catch(function () { });
}
function refreshDailyStatus() {
  if (!state.proxyOk) return Promise.resolve();
  return fetch("/api/daily/status").then(function (r) { return r.ok ? r.json() : null; }).then(function (st) {
    if (!st) return;
    var el = $("dailyStatusTxt");
    if (el) {
      el.textContent = st.lastDate
        ? ("Última ejecución: " + st.lastDate + " | Arte PNG: " + (st.artOk ? "OK" : "—") + " | Audio Oráculo: " + (st.audioOk ? "OK" : "—") + " | Envío: " + JSON.stringify(st.delivery || {}))
        : (dailyCfg.enabled ? ("Programado todos los días a las " + dailyCfg.dailyTime + " (servidor activo en 127.0.0.1).") : "Activa la casilla arriba para programar la rutina diaria automática.");
    }
    var box = $("dailyPreviewBox"), img = $("dailyArtImg"), aud = $("dailyAudioPlayer"), dl = $("btnDailyDownloadArt");
    var bust = Date.now();
    if (st.hasArt && box && img) { box.style.display = ""; img.src = "/api/daily/latest-art?t=" + bust; if (dl) dl.style.display = ""; }
    if (st.hasAudio && box && aud) { box.style.display = ""; aud.src = "/api/daily/latest-audio?t=" + bust; }
  }).catch(function () { });
}
function loadDailyConfig() {
  if (!state.proxyOk) return Promise.resolve();
  return fetch("/api/daily-config").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d && typeof d === "object") {
      dailyCfg = Object.assign(dailyCfg, d);
      if ($("dailyEnabled")) $("dailyEnabled").checked = !!dailyCfg.enabled;
      if ($("dailyTime") && dailyCfg.dailyTime) $("dailyTime").value = dailyCfg.dailyTime;
      if ($("tgToken")) { $("tgToken").value = dailyCfg.tgToken || ""; if (d._set && d._set.tgToken) $("tgToken").placeholder = "Token guardado en servidor ✓ — pega uno nuevo para reemplazarlo"; }
      if ($("tgChatId")) $("tgChatId").value = dailyCfg.tgChatId || "";
      if ($("dcWebhook")) { $("dcWebhook").value = dailyCfg.discordWebhook || ""; if (d._set && d._set.discordWebhook) $("dcWebhook").placeholder = "Webhook guardado en servidor ✓ — pega uno nuevo para reemplazarlo"; }
    }
    return refreshDailyStatus();
  }).catch(function () { });
}
function tickClock() { var c = $("clock"); if (c) c.textContent = new Date().toLocaleString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" }); }

/* ============ NUEVAS SECCIONES 2026-12: Posición · Predicciones · Fragilidad · Minería · Eventos · Flujos CEX ============ */
function liveChainState() { return (window.NEXA_LIVE && window.NEXA_LIVE.state) ? window.NEXA_LIVE.state : null; }
function fmtUsdSigned(v) { if (v == null || isNaN(v)) return "—"; return (v < 0 ? "−" : "+") + fmtUsd(Math.abs(v)); }

/* ---- 1) Calculadora de posición (solo localStorage del navegador) ---- */
function renderPosition() {
  var nxEl = $("posNexa"); if (!nxEl) return;
  var nexa = parseDec(nxEl.value), cost = parseDec($("posCost") ? $("posCost").value : ""), inv = parseDec($("posInvested") ? $("posInvested").value : "");
  lsSet("nexatag_pos_v1", { n: (isFinite(nexa) && nexa > 0) ? nexa : 0, c: (isFinite(cost) && cost > 0) ? cost : 0, i: (isFinite(inv) && inv > 0) ? inv : 0 });
  var vEl = $("posValue"), pnlEl = $("posPnl");
  if (!(nexa > 0)) {
    vEl.textContent = "—"; $("posValueSub").textContent = "Escribe tu tenencia arriba";
    pnlEl.textContent = "—"; $("posPnlPct").textContent = "—";
    $("posSupplyPct").textContent = "—"; $("posSellSlip").textContent = "—";
    $("posNote").textContent = "Escribe tu tenencia (y opcionalmente tu coste medio o total invertido) para ver el cálculo en vivo. Nada sale de tu navegador.";
    return;
  }
  var price = state.price || 0, val = nexa * price;
  var costPer = (cost > 0) ? cost : ((inv > 0) ? inv / nexa : NaN);
  vEl.textContent = fmtUsd(val);
  $("posValueSub").textContent = fmtCompact(nexa) + " NEXA @ " + fmtPrice(price);
  if (isFinite(costPer) && costPer > 0) {
    var pnl = val - nexa * costPer, pnlPct = (price / costPer - 1) * 100;
    pnlEl.textContent = fmtUsdSigned(pnl); pnlEl.style.color = pnl >= 0 ? "var(--green)" : "var(--red)";
    var pp = $("posPnlPct"); pp.textContent = fmtPct(pnlPct) + " sobre tu coste"; pp.style.color = pnlPct >= 0 ? "var(--green)" : "var(--red)";
  } else {
    pnlEl.textContent = "—"; pnlEl.style.color = "";
    $("posPnlPct").textContent = "añade coste medio o total invertido";
  }
  var L = liveChainState();
  var supply = (L && L.circSupply > 0) ? L.circSupply : state.market.circulatingSupply;
  $("posSupplyPct").textContent = supply > 0 ? (nexa / supply * 100).toFixed(4) + "%" : "—";
  var sell = estimateSlippage(val, "sell");
  $("posSellSlip").textContent = sell ? (fmtSlip(sell, "sell") + " ≈ " + fmtUsd(val * (1 - sell.slipPct / 100))) : "sin libro";
  $("posSellSlipSub").textContent = sell && sell.partial ? "el libro visible no absorbe todo" : "sobre el libro MEXC en vivo";
  var ath = state.market.ath || 0;
  $("posNote").textContent = (isFinite(costPer) && costPer > 0 ? "Coste medio " + fmtPrice(costPer) + " · invertido ≈ " + fmtUsd(nexa * costPer) + ". " : "Sin coste cargado: solo ves valor y supply. ") +
    (ath > 0 ? "Si volviera al ATH (" + fmtPrice(ath) + "), tu posición valdría " + fmtUsd(nexa * ath) + "." : "");
}
function initPosition() {
  var p = null; try { p = JSON.parse(localStorage.getItem("nexatag_pos_v1") || "null"); } catch (e) { }
  if (p) { if (p.n) $("posNexa").value = p.n; if (p.c) $("posCost").value = p.c; if (p.i) $("posInvested").value = p.i; }
  ["posNexa", "posCost", "posInvested"].forEach(function (id) { var el = $(id); if (el) el.addEventListener("input", renderPosition); });
  renderPosition();
}
/* ---- 2) Track-record: predicciones del Consejo vs precio real ---- */
var PRED_WORDS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
var PRED_COLORS = { local: "#c084fc", gemini: "#22d3ee", nvidia: "#34d399", groq: "#fb7185", groq_qwen: "#f5b942", openrouter: "#60a5fa", oracle: "#ffcf6b" };
function predWordVal(tok) {
  if (tok == null) return NaN;
  var n = parseFloat(String(tok).replace(",", "."));
  if (!isNaN(n)) return n;
  var w = PRED_WORDS[String(tok).toLowerCase()];
  return w != null ? w : NaN;
}
function parsePredTarget(txt, ref) {
  if (!txt || !(ref > 0)) return null;
  var s = String(txt);
  var m = s.match(/(un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|\d+(?:[.,]\d+)?)(?:\s+punto\s+(\w+))?\s*(?:%|por\s+ciento)\s+(arriba|abajo|al\s+alza|a\s+la\s+baja)/i);
  if (m) {
    var val = predWordVal(m[1]);
    if (m[2]) { var dec = predWordVal(m[2]); if (!isNaN(val) && !isNaN(dec)) val = val + dec / 10; }
    if (isFinite(val)) return ref * (1 + ((/abajo|baja/i.test(m[3])) ? -val : val) / 100);
  }
  var ms = s.match(/([+-]\d+(?:[.,]\d+)?)\s*(?:%|por\s+ciento)/i);
  var md = s.match(/\$\s*(0\.\d{4,}|\d+(?:\.\d+)?)/);
  if (md) {
    var dv = parseFloat(md[1]);
    if (isFinite(dv) && dv > 0) {
      if (ms) {
        var v2 = parseFloat(ms[1].replace(",", "."));
        var viaPct = ref * (1 + v2 / 100);
        if (Math.abs(dv - ref) / ref < 0.005) return viaPct; /* el $ citado es el precio actual, manda el % */
        return dv; /* precio $ explícito distinto de la entrada: es el objetivo */
      }
      return dv;
    }
  }
  if (ms) { var v4 = parseFloat(ms[1].replace(",", ".")); if (isFinite(v4)) return ref * (1 + v4 / 100); }
  return null;
}
function collectPreds() {
  var out = [], seen = {};
  AI_VOICES_ALL.forEach(function (voice) {
    var arr = aiMemory[voice] || [];
    arr.forEach(function (e) {
      if (!e || !e.at || !(e.price > 0)) return;
      var key = voice + "@" + e.at;
      if (seen[key]) return; seen[key] = 1;
      var meta = CHARACTER_META[voice] || { name: voice };
      out.push({
        voice: voice, name: meta.name || voice, color: PRED_COLORS[voice] || "#f5b942",
        at: e.at, entry: e.price, target: parsePredTarget(e.pred7d, e.price),
        due: e.at + 7 * 86400000, raw: e.pred7d || ""
      });
    });
  });
  out.sort(function (a, b) { return b.at - a.at; });
  return out;
}
function loadPredDaily(force) {
  if (state.predDaily && !force && (Date.now() - (state.predDailyAt || 0)) < 300000) return Promise.resolve(state.predDaily);
  var p = state.proxyOk ? fetchMexcKlines("1d", { pages: 2 }) : fetchCoinGeckoOhlcCached("1d");
  return p.then(function (out) {
    if (out && out.length) { state.predDaily = out; state.predDailyAt = Date.now(); }
    return state.predDaily;
  }).catch(function () { return state.predDaily; });
}
function realPriceAt(ts) {
  var d = state.predDaily; if (!d || !d.length) return null;
  var best = null;
  for (var i = 0; i < d.length; i++) { if (d[i].time * 1000 <= ts) best = d[i]; else break; }
  return best ? best.close : null;
}
function predScoreText(p) {
  var now = Date.now();
  if (p.due > now) {
    var soFar = p.entry > 0 && state.price > 0 ? (state.price / p.entry - 1) * 100 : null;
    return "<span style='color:var(--amber)'>⏳ En curso</span><div class='small'>vence " + fmtDate(p.due) + (soFar != null ? " · va " + fmtPct(soFar) : "") + "</div>";
  }
  var real = realPriceAt(p.due);
  if (real == null) return "<span class='small'>sin precio real en esa fecha</span>";
  var err = p.target > 0 ? Math.abs(real - p.target) / p.target * 100 : null;
  var dirOk = null;
  if (p.target != null && Math.abs(p.target - p.entry) > p.entry * 0.0001) {
    dirOk = ((real - p.entry) > 0) === ((p.target - p.entry) > 0) && !(real === p.entry);
  }
  var head = dirOk === null ? "—" : (dirOk ? "<span class='up'>✅ dirección</span>" : "<span class='down'>❌ dirección</span>");
  return head + "<div class='small'>real " + fmtPrice(real) + (err != null ? " · error " + err.toFixed(1) + "%" : "") + "</div>";
}
function renderPredTable(preds) {
  var tb = $("predScoreBody"); if (!tb) return;
  if (!preds.length) { tb.innerHTML = "<tr><td colspan='7' class='small'>Todavía no hay predicciones guardadas. Invoca al Consejo y aparecerán aquí.</td></tr>"; return; }
  tb.innerHTML = preds.slice(0, 30).map(function (p) {
    return "<tr><td><span style='color:" + p.color + "'>●</span> <b>" + esc(p.name) + "</b></td>" +
      "<td class='mono small'>" + fmtDate(p.at) + "</td>" +
      "<td class='num'>" + fmtPrice(p.entry) + "</td>" +
      "<td class='small'>" + esc(formatPred7dPct(p.raw, p.entry)).slice(0, 64) + "</td>" +
      "<td class='num'>" + (p.target ? fmtPrice(p.target) : "—") + "</td>" +
      "<td class='mono small'>" + fmtDate(p.due) + "</td>" +
      "<td>" + predScoreText(p) + "</td></tr>";
  }).join("");
}
function renderPredTrack(forceDaily) {
  var preds = collectPreds();
  renderPredTable(preds);
  var now = Date.now(), resolved = 0, hits = 0;
  preds.forEach(function (p) {
    if (p.due <= now && p.target != null) {
      var real = realPriceAt(p.due);
      if (real != null && Math.abs(p.target - p.entry) > p.entry * 0.0001) {
        resolved++; if (((real - p.entry) > 0) === ((p.target - p.entry) > 0)) hits++;
      }
    }
  });
  var badge = $("predBadge");
  if (badge) badge.textContent = preds.length ? (resolved ? (resolved + " RESUELTAS · ACIERTO DIR. " + Math.round(hits / resolved * 100) + "%") : (preds.length + " PREDICCIONES · EN CURSO")) : "SIN DATOS";
  var note = $("predNote");
  if (note) note.textContent = preds.length + " predicción(es) guardada(s) en la memoria del servidor. DOT = objetivo a 7 días de cada voz; la línea dorada es el precio real diario (MEXC).";
  var chart = getEchart("predChart");
  if (!chart) return;
  loadPredDaily(forceDaily).then(function () {
    chart = getEchart("predChart"); if (!chart) return;
    renderPredTable(collectPreds());
    var series = [], latest = {};
    collectPreds().forEach(function (p) { if (!latest[p.voice] && p.target) latest[p.voice] = p; });
    var daily = state.predDaily || [];
    var realData = daily.map(function (c) { return [c.time * 1000, c.close]; });
    if (state.price > 0 && (!daily.length || Date.now() - daily[daily.length - 1].time * 1000 > 3600000)) realData.push([Date.now(), state.price]);
    if (realData.length) series.push({ name: "Precio real", type: "line", smooth: true, symbol: "none", lineStyle: { width: 3, color: "#f5b942" }, itemStyle: { color: "#f5b942" }, data: realData, z: 5 });
    Object.keys(latest).forEach(function (v) {
      var p = latest[v];
      series.push({
        name: p.name, type: "line", symbol: "circle", symbolSize: 7,
        lineStyle: { width: 2, type: "dashed", color: p.color }, itemStyle: { color: p.color },
        data: [[p.at, p.entry], [p.due, p.target]], z: 4
      });
    });
    chart.setOption({
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis", backgroundColor: "rgba(8,12,22,.95)", borderColor: "rgba(245,185,66,.35)", textStyle: { color: "#e8eefc", fontSize: 12 },
        axisPointer: { type: "line", lineStyle: { color: "#8fa0c0" } },
        formatter: function (ps) {
          if (!ps || !ps.length) return "";
          var s = "<b>" + fmtDateTime(ps[0].value[0]) + "</b>";
          ps.forEach(function (x) { s += "<br><span style='color:" + (x.color || "#fff") + "'>●</span> " + esc(x.seriesName) + ": <b>" + fmtPrice(x.value[1]) + "</b>"; });
          return s;
        }
      },
      legend: { textStyle: { color: "#8fa0c0", fontSize: 11 }, type: "scroll", top: 0 },
      grid: { left: 74, right: 18, top: 40, bottom: 34 },
      xAxis: { type: "time", axisLabel: { color: AXCOL, fontSize: 11, formatter: function (v) { return fmtDate(v).replace(/,.*/, ""); } }, splitLine: { lineStyle: { color: "rgba(148,180,255,.08)" } } },
      yAxis: { type: "value", scale: true, axisLabel: { color: AXCOL, fontSize: 11, formatter: function (v) { return fmtPrice(v); } }, splitLine: { lineStyle: { color: "rgba(148,180,255,.08)" } } },
      series: series
    }, true);
  });
}
/* ---- 3) Fragilidad & liquidez (pestaña independiente) ---- */
function depthWithin2() {
  var mid = state.price, out = { bid: 0, ask: 0, total: 0 };
  if (!(mid > 0)) return out;
  (state.depthBids || []).forEach(function (x) { var px = parseFloat(x[0]), q = parseFloat(x[1]); if (px > 0 && q > 0 && px >= mid * 0.98) out.bid += px * q; });
  (state.depthAsks || []).forEach(function (x) { var px = parseFloat(x[0]), q = parseFloat(x[1]); if (px > 0 && q > 0 && px <= mid * 1.02) out.ask += px * q; });
  out.total = out.bid + out.ask;
  return out;
}
function renderFragility(force) {
  var now = Date.now();
  if (!force && state._fragAt && now - state._fragAt < 4000) return;
  state._fragAt = now;
  var mid = (state.bid && state.ask) ? (state.bid + state.ask) / 2 : state.price;
  var spread = (state.bid != null && state.ask && mid > 0) ? (state.ask - state.bid) / mid * 100 : null;
  var mexcTick = null;
  (state.tickers || []).forEach(function (t) { if (t.exchange === "MEXC") mexcTick = t; });
  if (spread == null && mexcTick && mexcTick.spreadPct != null) spread = mexcTick.spreadPct;
  var d = depthWithin2(), depth2 = d.total;
  if (!(depth2 > 0) && mexcTick) depth2 = (mexcTick.depthUpUsd || 0) + (mexcTick.depthDownUsd || 0);
  var mcap = state.market.marketCap || 0, vol = state.market.volume24hUsd || 0;
  var turnover = mcap > 0 ? vol / mcap * 100 : null;
  var days1 = (mcap > 0 && vol > 0) ? (mcap * 0.01) / vol : null;
  var slip1k = estimateSlippage(1000, "buy"), slipSell5k = estimateSlippage(5000, "sell");
  var score = 0, reasons = [];
  function addPts(pts, txt) { score += pts; reasons.push({ pts: pts, txt: txt }); }
  if (spread != null) addPts(spread > 2 ? 30 : spread > 1 ? 22 : spread > 0.5 ? 12 : spread > 0.25 ? 6 : 2, "Spread " + spread.toFixed(2) + "% bid/ask");
  if (depth2 > 0) addPts(depth2 < 2000 ? 30 : depth2 < 5000 ? 22 : depth2 < 15000 ? 12 : depth2 < 40000 ? 6 : 2, "Profundidad ±2% " + fmtUsd(depth2) + " (bids " + fmtUsd(d.bid) + " / asks " + fmtUsd(d.ask) + ")");
  if (turnover != null) addPts(turnover < 1 ? 20 : turnover < 3 ? 12 : turnover < 8 ? 6 : 2, "Turnover 24h " + turnover.toFixed(2) + "% del market cap");
  if (days1 != null) addPts(days1 > 10 ? 20 : days1 > 3 ? 12 : days1 > 1 ? 6 : 2, "Rotar el 1% del supply lleva ~" + days1.toFixed(1) + " días de volumen");
  if (slip1k) addPts(slip1k.slipPct > 3 ? 15 : slip1k.slipPct > 1.5 ? 8 : slip1k.slipPct > 0.5 ? 4 : 1, "Comprar $1,000 mueve el precio " + slip1k.slipPct.toFixed(2) + "%" + (slip1k.partial ? " (más que el libro visible)" : ""));
  score = Math.max(0, Math.min(100, Math.round(score)));
  var label, color;
  if (score >= 70) { label = "FRÁGIL / MANIPULABLE"; color = "var(--red)"; }
  else if (score >= 45) { label = "DELICADO"; color = "var(--amber)"; }
  else if (score >= 25) { label = "MODERADO"; color = "var(--gold2)"; }
  else { label = "SÓLIDO"; color = "var(--green)"; }
  var badge = $("fragBadge"); if (badge) { badge.textContent = label + " · " + score + "/100"; badge.style.color = color; }
  var lbl = $("fragLabel"); if (lbl) { lbl.textContent = label; lbl.style.color = color; }
  var tag = $("sideFragTag"); if (tag) tag.textContent = score + "/100";
  if ($("fragSpread")) $("fragSpread").textContent = spread != null ? spread.toFixed(2) + "%" : "—";
  if ($("fragDepth2")) $("fragDepth2").textContent = depth2 > 0 ? fmtUsd(depth2) : "—";
  if ($("fragTurnover")) $("fragTurnover").textContent = turnover != null ? turnover.toFixed(2) + "%" : "—";
  if ($("fragDays1pct")) $("fragDays1pct").textContent = days1 != null ? days1.toFixed(1) + " días" : "—";
  if ($("fragSlip1000")) $("fragSlip1000").textContent = fmtSlip(slip1k, "buy");
  if ($("fragSlipSell5k")) $("fragSlipSell5k").textContent = fmtSlip(slipSell5k, "sell");
  var rs = $("fragReasons");
  if (rs) rs.innerHTML = reasons.length ? reasons.map(function (r) {
    return "<li class='has-tip'>" + esc(r.txt) + " <span class='mono' style='color:" + (r.pts >= 12 ? "var(--red)" : r.pts >= 6 ? "var(--amber)" : "var(--mut2)") + "'>(" + (r.pts > 0 ? "+" : "") + r.pts + " pts)</span></li>";
  }).join("") : "<li>Esperando libro y volumen en vivo…</li>";
  var rd = $("fragReading");
  if (rd) {
    if (score >= 70) rd.textContent = "Con " + fmtUsd(depth2 || 0) + " visibles a ±2% y un spread del " + (spread != null ? spread.toFixed(2) + "%" : "—") + ", una orden de apenas unos miles de dólares puede mover el precio varios puntos. Tamaños pequeños, límites siempre, y nunca market orders grandes.";
    else if (score >= 45) rd.textContent = "Liquidez justa: entra y sal en trozos. Una venta de $5,000 pagaría ~" + (slipSell5k ? slipSell5k.slipPct.toFixed(2) + "%" : "—") + " de slippage estimado sobre el libro actual.";
    else rd.textContent = "El libro absorbe mejor hoy: aun así, en una microcap el slippage crece rápido con el tamaño. Revisa el libro antes de cualquier orden ≥ $1,000.";
  }
  var fn = $("fragNote"); if (fn) fn.textContent = "Actualizado " + fmtTime(now) + " · libro top-20 MEXC + ticker 24h + capitalización en vivo.";
  var g = getEchart("fragGauge");
  if (g) { try { g.resize(); } catch (e) { } g.setOption({
    backgroundColor: "transparent",
    series: [{
      type: "gauge", startAngle: 210, endAngle: -30, min: 0, max: 100, radius: "100%", center: ["50%", "62%"],
      progress: { show: true, width: 16, itemStyle: { color: "#fb7185" } },
      axisLine: { lineStyle: { width: 16, color: [[0.25, "#34d399"], [0.45, "#f5b942"], [0.7, "#fbbf24"], [1, "#fb7185"]] } },
      axisTick: { show: false }, splitLine: { show: false },
      axisLabel: { color: AXCOL, fontSize: 10, distance: -28 },
      anchor: { show: true, size: 14, itemStyle: { color: "#e8eefc" } },
      pointer: { length: "62%", width: 5, itemStyle: { color: "#e8eefc" } },
      detail: { valueAnimation: true, formatter: "{value}", color: "#fb7185", fontSize: 30, fontWeight: 700, offsetCenter: [0, "42%"] },
      title: { offsetCenter: [0, "78%"], color: AXCOL, fontSize: 12 },
      data: [{ value: score, name: "fragilidad /100" }]
    }]
  });
  }
}
/* ---- 4) Minería & emisión ---- */
function avgBlockSecsLive() {
  var L = liveChainState();
  if (L && L.blockTimes && L.blockTimes.length >= 3) {
    var t = L.blockTimes, span = (t[t.length - 1] - t[0]) / 1000, n = t.length - 1, a = n > 0 ? span / n : 120;
    return (a > 20 && a < 1800) ? a : 120;
  }
  return 120;
}
function fmtHashrateLocal(hps) {
  if (!(hps > 0)) return "—";
  if (hps >= 1e12) return (hps / 1e12).toFixed(2) + " TH/s";
  if (hps >= 1e9) return (hps / 1e9).toFixed(2) + " GH/s";
  if (hps >= 1e6) return (hps / 1e6).toFixed(2) + " MH/s";
  return Math.round(hps) + " H/s";
}
function refreshMiningReward() {
  var L = liveChainState();
  if (!L || !window.NEXA_LIVE || !window.NEXA_LIVE.rpc || !window.NEXA_PARSER || !L.height) { renderMining(); return; }
  window.NEXA_LIVE.rpc("blockchain.block.get", [L.height]).then(function (hex) {
    try {
      var pb = window.NEXA_PARSER.parseBlock(hex);
      if (pb && pb.txs && pb.txs[0]) {
        var s = 0; pb.txs[0].outs.forEach(function (o) { s += Number(o.value) || 0; });
        if (s > 0) { state.mineReward = s / 100; state.mineRewardAt = Date.now(); }
      }
    } catch (e) { }
    renderMining();
  }).catch(function () { renderMining(); });
}
function renderMining() {
  if (!$("miHeight")) return;
  var L = liveChainState(), snap = CFG.chainSnapshot || {};
  var live = !!(L && L.height);
  var height = live ? L.height : (snap.height || 0);
  var avg = avgBlockSecsLive(), blocksDay = 86400 / avg;
  var reward = state.mineReward || 5000000;
  var emissionDay = reward * blocksDay, emissionUsd = emissionDay * (state.price || 0);
  var vol = state.market.volume24hUsd || 0;
  var pressure = vol > 0 ? emissionUsd / vol * 100 : null;
  $("miHeight").textContent = height ? "#" + fmtInt(height) : "—";
  $("miHeightSub").textContent = live ? "Rostrum WSS en vivo" : "snapshot dic-2026";
  $("miReward").textContent = fmtCompact(reward) + " NEX";
  $("miBlocksDay").textContent = blocksDay.toFixed(1);
  $("miAvgBlock").textContent = "~" + Math.round(avg) + " s/bloque";
  $("miEmissionDay").textContent = fmtCompact(emissionDay) + " NEX";
  $("miEmissionUsd").textContent = "≈ " + fmtUsd(emissionUsd) + " / día";
  var pr = $("miPressure");
  pr.textContent = pressure != null ? pressure.toFixed(0) + "%" : "—";
  pr.style.color = pressure == null ? "" : (pressure > 100 ? "var(--red)" : pressure > 40 ? "var(--amber)" : "var(--green)");
  $("miVol24").textContent = "volumen 24h " + fmtUsd(vol) + " · presión minera vs volumen";
  var diff = (L && L.diff) ? L.diff : null;
  if (diff) {
    $("miHashrate").textContent = fmtHashrateLocal(diff * 4294967296 / avg);
    $("miDiff").textContent = "dificultad " + (diff / 1e3).toFixed(2) + "×10³";
  } else {
    $("miHashrate").textContent = snap.hashrate7d || "—";
    $("miDiff").textContent = "dificultad " + (snap.difficulty || "—") + " (snapshot)";
  }
  var L2 = liveChainState();
  var circ = (L2 && L2.circSupply > 0) ? L2.circSupply : state.market.circulatingSupply;
  var maxSup = state.market.maxSupply || 21000000000000;
  $("miCirc").textContent = fmtCompact(circ) + " NEX";
  $("miPctMax").textContent = maxSup > 0 ? (circ / maxSup * 100).toFixed(1) + "% del máx. 21T ya minado" : "—";
  $("miNextHalving").textContent = reward >= 10000000 ? "1º halving" : "2º halving";
  var mb = $("mineBadge");
  if (mb) mb.textContent = live ? ("EN VIVO · Rostrum #" + fmtInt(height)) : "SNAPSHOT dic-2026";
  /* pools recientes */
  var blocks = (L && L.blocks && L.blocks.length) ? L.blocks : null;
  var poolMap = {}, poolLast = {}, totalB = 0;
  if (blocks) {
    blocks.forEach(function (b) {
      var mn = b.miner || "desconocido";
      poolMap[mn] = (poolMap[mn] || 0) + 1; totalB++;
      if (!poolLast[mn] || b.height > poolLast[mn]) poolLast[mn] = b.height;
    });
  } else {
    (snap.blocks || []).forEach(function (b) { poolMap[b.miner] = (poolMap[b.miner] || 0) + 1; totalB++; poolLast[b.miner] = Math.max(poolLast[b.miner] || 0, b.height); });
  }
  var pools = Object.keys(poolMap).map(function (k) { return { name: k, count: poolMap[k], last: poolLast[k] }; }).sort(function (a, b) { return b.count - a.count; });
  var pb = $("miPoolsBody");
  if (pb) pb.innerHTML = pools.length ? pools.slice(0, 10).map(function (p) {
    return "<tr><td><b>" + esc(p.name) + "</b></td><td class='num'>" + p.count + "</td><td class='num'>" + (totalB ? (p.count / totalB * 100).toFixed(1) + "%" : "—") + "</td><td class='mono small'>#" + fmtInt(p.last) + "</td></tr>";
  }).join("") : "<tr><td colspan='4' class='small'>Esperando bloques de Rostrum…</td></tr>";
  var pc = getEchart("miPoolChart");
  if (pc && pools.length) pc.setOption({
    backgroundColor: "transparent",
    tooltip: { backgroundColor: "rgba(8,12,22,.95)", borderColor: "rgba(245,185,66,.35)", textStyle: { color: "#e8eefc" }, formatter: function (x) { return esc(x.name) + ": <b>" + x.value + " bloques</b>"; } },
    grid: { left: 8, right: 18, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: "value", axisLabel: { color: AXCOL, fontSize: 11 }, splitLine: { lineStyle: { color: "rgba(148,180,255,.08)" } } },
    yAxis: { type: "category", inverse: true, data: pools.slice(0, 8).map(function (p) { return p.name; }), axisLabel: { color: "#e8eefc", fontSize: 11 }, axisLine: { show: false } },
    series: [{ type: "bar", data: pools.slice(0, 8).map(function (p) { return p.count; }), barWidth: "55%", itemStyle: { color: "#f5b942", borderRadius: [0, 6, 6, 0] } }]
  });
  /* desbloqueos con cuenta atrás por altura en vivo */
  var ub = $("miUnlocksBody");
  if (ub) ub.innerHTML = (snap.unlocks || []).map(function (u) {
    var remain = Math.max(u.block - height, 0);
    var ts = Date.now() + remain * avg * 1000;
    var addrTxt = u.address.length > 24 ? (u.address.slice(0, 14) + "…" + u.address.slice(-6)) : u.address;
    return "<tr><td><span class='addr mono small'><a href='" + esc(explorerAddr(u.address)) + "' target='_blank' rel='noopener'>" + esc(addrTxt) + "</a></span><div class='small'>" + fmtCompact(u.amountNexa) + " NEX</div></td>" +
      "<td class='num mono'>#" + fmtInt(u.block) + "</td>" +
      "<td class='num mono'>" + (remain > 0 ? "<span data-evts='" + ts + "'>" + fmtCountdownMs(ts - Date.now()) + "</span><div class='small'>" + fmtInt(remain) + " bloq</div>" : "<span class='up'>desbloqueado</span>") + "</td>" +
      "<td><a href='" + esc(explorerAddr(u.address)) + "' target='_blank' rel='noopener'>explorador ↗</a></td></tr>";
  }).join("");
  /* eras */
  var sb = $("miSchedBody");
  if (sb) sb.innerHTML =
    "<tr><td>Era génesis → 1er halving</td><td class='num'>10M NEX</td><td><span class='small'>1-may-2026 (verificado)</span></td></tr>" +
    "<tr><td><b>Era actual</b></td><td class='num'><b>" + fmtCompact(reward) + " NEX</b></td><td><span class='up'>vigente · leída del coinbase" + (state.mineRewardAt ? " (" + fmtTime(state.mineRewardAt) + ")" : " (snapshot)") + "</span></td></tr>" +
    "<tr><td>2º halving</td><td class='num'>siguiente era</td><td><span class='small'>fecha por anunciar oficialmente — se anunciará aquí vía investigación diaria</span></td></tr>";
  var note = $("miNote");
  if (note) note.textContent = live
    ? "Recompensa re-leída del bloque #" + fmtInt(height) + " vía Rostrum" + (state.mineRewardAt ? " a las " + fmtTime(state.mineRewardAt) : "") + ". Emisión diaria = recompensa × bloques/día observados."
    : "Sin Rostrum: valores del snapshot verificado (dic-2026). Conecta el servidor para verlo en vivo.";
}
/* ---- 5) Eventos & cuentas atrás + investigación diaria ---- */
function fmtCountdownMs(ms) {
  if (ms < 0) return "¡ahora!";
  var s = Math.floor(ms / 1000), d = Math.floor(s / 86400); s -= d * 86400;
  var h = Math.floor(s / 3600); s -= h * 3600;
  var mi = Math.floor(s / 60), se = s - mi * 60;
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  if (d > 0) return d + "d " + p2(h) + "h " + p2(mi) + "m";
  return p2(h) + ":" + p2(mi) + ":" + p2(se);
}
function collectEvents() {
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var hist = [], fut = [], disc = [], seen = {};
  function push(arr, item) {
    var k = item.ts + "|" + item.label;
    if (seen[k]) return; seen[k] = 1; arr.push(item);
  }
  (CFG.chartEvents || []).forEach(function (ev) {
    var ts = Date.parse(ev.date + "T12:00:00Z"); if (isNaN(ts)) return;
    push(ts > today.getTime() ? fut : hist, { ts: ts, label: ev.label, type: "Hito verificado", url: "" });
  });
  if (CFG.release && CFG.release.releasedAt) {
    var rt = Date.parse(CFG.release.releasedAt);
    if (!isNaN(rt)) push(rt > today.getTime() ? fut : hist, { ts: rt, label: "🖥️ " + (CFG.release.name || "Nodo Nexa"), type: "Release oficial", url: CFG.release.notesUrl || "" });
  }
  (CFG.roadmapEvents || []).forEach(function (ev) {
    var ts = Date.parse(ev.date + "T12:00:00Z"); if (isNaN(ts)) return;
    push(ts > today.getTime() ? fut : hist, { ts: ts, label: ev.label, type: "Roadmap (estimación oficial)", url: (CFG.links && CFG.links.roadmap) || "" });
  });
  (window.NEXA_FUTURE_UNLOCKS || []).forEach(function (u) {
    if (!u.timeSec) return;
    push(fut, { ts: u.timeSec * 1000, label: (u.label || "Desbloqueo HODL Vault") + (u.nexaTxt ? " (" + u.nexaTxt + ")" : ""), type: "Desbloqueo on-chain", url: CFG.explorer + "/hodl-vaults" });
  });
  (state.eventsDisc || []).forEach(function (e) {
    var ts = Date.parse(String(e.date || "").slice(0, 10) + "T12:00:00Z"); if (isNaN(ts) || ts <= today.getTime()) return;
    disc.push({ ts: ts, label: e.label || "", type: "Descubrimiento · " + (e.source || "fuente"), url: e.url || "" });
  });
  fut.sort(function (a, b) { return a.ts - b.ts; });
  disc.sort(function (a, b) { return a.ts - b.ts; });
  hist.sort(function (a, b) { return b.ts - a.ts; });
  return { fut: fut, hist: hist, disc: disc };
}
function renderEvents() {
  if (!$("evFutureBody")) return;
  var ev = collectEvents(), next = ev.fut[0] || null;
  if ($("evNextLabel")) $("evNextLabel").textContent = next ? next.label : "Sin eventos futuros confirmados";
  if ($("evNextDate")) $("evNextDate").textContent = next ? (fmtDate(next.ts) + " · " + next.type) : "La investigación diaria añadirá fechas reales cuando aparezcan";
  var nc = $("evNextCount");
  if (nc) { if (next) nc.setAttribute("data-evts", String(next.ts)); else nc.removeAttribute("data-evts"); nc.textContent = next ? fmtCountdownMs(next.ts - Date.now()) : "—"; }
  if ($("evNextSource")) $("evNextSource").textContent = next ? ("fuente: " + next.type) : "esperando fuentes";
  if ($("evFutureCount")) $("evFutureCount").textContent = ev.fut.length;
  if ($("evHistCount")) $("evHistCount").textContent = ev.hist.length;
  if ($("evDiscCount")) $("evDiscCount").textContent = ev.disc.length;
  if ($("evCheckedAt")) $("evCheckedAt").textContent = state.eventsCheckedAt ? ("última investigación " + fmtDateTime(state.eventsCheckedAt)) : "investigación diaria 24h";
  $("evFutureBody").innerHTML = ev.fut.length ? ev.fut.map(function (e) {
    return "<tr><td class='mono small'>" + fmtDate(e.ts) + "</td><td>" + esc(e.label) + "</td>" +
      "<td class='num mono' style='color:var(--gold2)'><span data-evts='" + e.ts + "'>" + fmtCountdownMs(e.ts - Date.now()) + "</span></td>" +
      "<td class='small'>" + esc(e.type) + (e.url ? " · <a href='" + esc(safeUrl(e.url)) + "' target='_blank' rel='noopener'>ver ↗</a>" : "") + "</td></tr>";
  }).join("") : "<tr><td colspan='4' class='small'>Sin eventos futuros confirmados por ahora.</td></tr>";
  $("evDiscBody").innerHTML = ev.disc.length ? ev.disc.map(function (e) {
    return "<tr><td class='mono small'>" + fmtDate(e.ts) + "</td><td>" + esc(e.label) + "</td>" +
      "<td class='num mono' style='color:var(--gold2)'><span data-evts='" + e.ts + "'>" + fmtCountdownMs(e.ts - Date.now()) + "</span></td>" +
      "<td class='small'>" + esc(e.type) + (e.url ? " · <a href='" + esc(safeUrl(e.url)) + "' target='_blank' rel='noopener'>ver ↗</a>" : "") + "</td></tr>";
  }).join("") : "<tr><td colspan='4' class='small'>Sin hallazgos futuros todavía. El servidor re-investiga cada 24 h (Foro · GitLab milestones · Google News · YouTube) y solo guarda fechas futuras explícitas con enlace.</td></tr>";
  $("evHistBody").innerHTML = ev.hist.length ? ev.hist.map(function (e) {
    return "<tr><td class='mono small'>" + fmtDate(e.ts) + "</td><td>" + esc(e.label) + "</td><td class='small'>" + esc(e.type) + (e.url ? " · <a href='" + esc(safeUrl(e.url)) + "' target='_blank' rel='noopener'>ver ↗</a>" : "") + "</td></tr>";
  }).join("") : "<tr><td colspan='3' class='small'>—</td></tr>";
  var b = $("evBadge");
  if (b) b.textContent = state.proxyOk ? "INVESTIGACIÓN DIARIA ACTIVA" : "SIN SERVIDOR (solo roadmap)";
}
function renderEventCountdowns() {
  var els = document.querySelectorAll("[data-evts]");
  els.forEach(function (el) {
    var ts = parseInt(el.getAttribute("data-evts"), 10);
    if (!isNaN(ts)) el.textContent = fmtCountdownMs(ts - Date.now());
  });
}
function loadDiscoveredEvents(force) {
  if (!state.proxyOk) { renderEvents(); return Promise.resolve(); }
  return fetch("/api/events" + (force ? "?force=1" : "")).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d && typeof d === "object") { state.eventsDisc = Array.isArray(d.events) ? d.events : []; state.eventsCheckedAt = d.checkedAt || Date.now(); }
    renderEvents();
  }).catch(function () { renderEvents(); });
}

/* ---- 6) Flujos hacia/desde exchanges (etiquetas CEX) ---- */
function cexTemplates() {
  return (CFG.templates || []).filter(function (t) { return /cex|exchange/i.test((t.kind || "") + " " + (t.name || "")); });
}
function tplBalanceSat(key) {
  var L = liveChainState();
  if (!L || !L.tpls || !L.tpls[key]) return null;
  var s = 0, any = false;
  (L.tpls[key].scripts || []).forEach(function (sc) {
    var m = L.subs && L.subs[sc.scripthash];
    if (m && m.balanceSat != null) { s += m.balanceSat; any = true; }
  });
  return any ? s : null;
}
function closestSample(arr, targetAt) {
  var best = null, bd = Infinity;
  arr.forEach(function (s) { var d = Math.abs(s.at - targetAt); if (d < bd) { bd = d; best = s; } });
  return best;
}
function fmtFlowDelta(dSat) {
  if (dSat == null) return "—";
  var nexaD = dSat / 100, usdD = nexaD * (state.price || 0), up = dSat >= 0;
  return "<span class='" + (up ? "up" : "down") + "'>" + (up ? "+" : "−") + fmtCompact(Math.abs(nexaD)) + " NEX<div>" + (up ? "+" : "−") + fmtUsd(Math.abs(usdD)) + "</div></span>";
}
function renderFlows() {
  var tb = $("flowBody"); if (!tb) return;
  var list = cexTemplates();
  if (!list.length) { tb.innerHTML = "<tr><td colspan='6' class='small'>Sin direcciones CEX etiquetadas en la configuración.</td></tr>"; return; }
  tb.innerHTML = list.map(function (tpl) {
    var key = String(tpl.hash).toLowerCase();
    var arr = (state.flowHist && state.flowHist[key]) || [];
    var last = arr.length ? arr[arr.length - 1] : null;
    var sat = last ? last.sat : tplBalanceSat(key);
    var nexa = sat != null ? sat / 100 : null;
    var sessD = (last && arr.length) ? sat - arr[0].sat : null;
    var hourD = null;
    if (last && arr.length > 1) { var ref = closestSample(arr, Date.now() - 3600000); if (ref) hourD = sat - ref.sat; }
    var link = tpl.isAddr ? "<a href='" + esc(explorerAddr(tpl.hash)) + "' target='_blank' rel='noopener'>explorador ↗</a>" : "<span class='small'>plantilla</span>";
    return "<tr><td><b>" + esc(tpl.name) + "</b><div class='addr mono small'>" + esc(tpl.hash.length > 26 ? tpl.hash.slice(0, 16) + "…" + tpl.hash.slice(-8) : tpl.hash) + "</div></td>" +
      "<td class='num'>" + (nexa != null ? fmtCompact(nexa) + " NEX" : "…") + "</td>" +
      "<td class='num'>" + (nexa != null ? fmtUsdSigned(nexa * (state.price || 0)).replace("+", "") : "—") + "</td>" +
      "<td class='num'>" + fmtFlowDelta(sessD) + "</td>" +
      "<td class='num'>" + fmtFlowDelta(hourD) + "</td><td>" + link + "</td></tr>";
  }).join("");
  var b = $("flowBadge");
  if (b && state.flowHist) b.textContent = "MONITOREANDO · " + fmtTime(Date.now());
}
function sampleFlows(alertsOn) {
  var L = liveChainState(); if (!L) return;
  if (!state.flowHist) state.flowHist = {};
  if (!state.flowAlertAt) state.flowAlertAt = {};
  cexTemplates().forEach(function (tpl) {
    var key = String(tpl.hash).toLowerCase();
    var sat = tplBalanceSat(key);
    if (sat == null) return;
    var arr = state.flowHist[key] || (state.flowHist[key] = []);
    var now = Date.now();
    if (arr.length && now - arr[arr.length - 1].at < 10000) return;
    arr.push({ at: now, sat: sat });
    if (arr.length > 90) arr.splice(0, arr.length - 90);
    if (alertsOn && arr.length >= 2) {
      var prev = arr[arr.length - 2], d = sat - prev.sat;
      var dUsd = (d / 100) * (state.price || 0);
      var pct = prev.sat > 0 ? Math.abs(d) / prev.sat * 100 : 0;
      if ((Math.abs(dUsd) >= 1000 || pct >= 0.5) && (now - (state.flowAlertAt[key] || 0) > 600000)) {
        state.flowAlertAt[key] = now;
        var inflow = d > 0;
        safe(function () {
          toast(inflow ? "🏦 Entrada a wallet CEX" : "🏦 Salida de wallet CEX", tpl.name + ": " + fmtFlowDelta(d).replace(/<[^>]*>/g, " "));
          pushSignal(inflow ? "sell" : "buy", (inflow ? "Flujo CEX entrante " : "Flujo CEX saliente ") + fmtUsdSigned(dUsd), tpl.name + " · movimiento entre muestras de 1 min");
        });
      }
    }
  });
  renderFlows();
}

/* ---- arranque de las secciones nuevas ---- */
function initNewFeatures() {
  safe(initPosition);
  var evBtn = $("evRefresh");
  if (evBtn) evBtn.addEventListener("click", function () { safe(function () { loadDiscoveredEvents(true); }); });
  safe(function () { renderPredTrack(false); });
  safe(renderFragility);
  safe(renderMining);
  safe(renderEvents);
  safe(function () { sampleFlows(false); });
}
function initBgKeepAlive() {
  var badge = $("bgKeepAliveBadge");
  function setBgTxt(txt, ok) {
    if (!badge) return;
    badge.innerHTML = "<span class='dot " + (ok ? "live" : "bad") + "'></span><span>" + esc(txt) + "</span>";
    badge.style.borderColor = ok ? "rgba(52,211,153,.42)" : "rgba(251,191,36,.35)";
    badge.style.color = ok ? "var(--green)" : "var(--gold2)";
  }
  var wakeObj = null;
  function reqWakeLock() {
    if (navigator.wakeLock && navigator.wakeLock.request && document.visibilityState === "visible") {
      navigator.wakeLock.request("screen").then(function (s) { wakeObj = s; }).catch(function () { });
    }
  }
  reqWakeLock();
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      reqWakeLock();
      loadTicker(); loadDepth(); loadTrades();
      if (!state.devBundle || (Date.now() - (state.devBundle.checkedAt || 0)) >= 3500000) loadDevActivity(false);
    }
  });
  var workerOk = false;
  if (typeof Worker !== "undefined" && location.protocol !== "file:") {
    try {
      var wk = new Worker("js/bg-worker.js");
      workerOk = true; // creado; solo cuenta como activo tras su "ready" (si no, mandan los intervalos fallback)
      wk.onmessage = function (ev) {
        var msg = ev.data;
        if (!msg) return;
        var kind = msg.kind || msg.type;
        if (kind === "ready") {
          state.bgWorker = wk;
          setBgTxt("⚡ 24/7 WORKER + SERVIDOR ACTIVO", true);
        } else if (kind === "market") {
          loadTicker(); loadDepth(); loadTrades();
        } else if (kind === "candles") {
          loadCandles(state.tf);
          if (state.ind) safe(function () { renderExplosion(computeExplosion(state.ind)); });
        } else if (kind === "social") {
          loadNews(); loadGitlab(); loadSocialBundle();
        } else if (kind === "dev") {
          loadDevActivity(false);
        }
      };
      wk.onerror = function () { state.bgWorker = null; setBgTxt("⏱️ SERVIDOR 24/7 ACTIVO", false); };
    } catch (e) { }
  }
  if (!workerOk) setBgTxt("⏱️ SERVIDOR 24/7 ACTIVO", true);
}

function init() {
  safe(initTooltipEngine);
  safe(bindEvents);
  safe(function () { setChartMode("lw"); });
  safe(renderEventChips);
  safe(renderMarket); safe(renderExchanges); safe(renderChain);
  safe(renderSigners); safe(renderWatch); safe(renderAlerts);
  safe(function () { renderNews(CFG.newsFallback, false); });
  safe(function () { renderRepos(CFG.reposFallback); });
  safe(function () { renderRelease({ name: CFG.release.name, tag: CFG.release.tag, releasedAt: CFG.release.releasedAt, notesUrl: CFG.release.notesUrl }); });
  safe(renderSocial); safe(renderSources); safe(renderSupplyChart);
  safe(updateAiMemoryBadges);
  safe(initNewFeatures);
  tickClock(); setInterval(tickClock, 1000);
  renderApiEnergyMeter(); setInterval(renderApiEnergyMeter, 500);
  safe(initBgKeepAlive);

  checkProxyHealth().then(function () {
    safe(connectMexcWs);
    loadCandles(state.tf);
    loadTicker(); loadDepth(); loadTrades(); loadMtfMatrix();
    loadCoinGecko(); loadNews(); loadGitlab(); loadSocialBundle();
    loadDevActivity(false);
    loadServerAiMemory();
    safe(function () { loadDiscoveredEvents(false); });
    safe(function () { sampleFlows(false); });
    loadServerAiKeys();
    loadDailyConfig();
    if (waReady()) syncWaToServer();
  });
  setInterval(function () { checkProxyHealth(); }, 60000);
  setInterval(function () { sampleFlows(true); }, 60000);
  setInterval(renderEventCountdowns, 1000);
  setInterval(function () { refreshMiningReward(); }, 60000);
  setInterval(function () { loadDiscoveredEvents(false); }, 3600000);
  setInterval(function () { renderFragility(); }, 5000);
  setInterval(function () { var p = document.querySelector("#view-indicadores.active"); if (p) safe(function () { renderPredTrack(false); }); }, 300000);

  setInterval(function () { if (!state.bgWorker) { loadTicker(); loadDepth(); loadTrades(); } }, 5000);
  setInterval(function () { if (!state.bgWorker) loadCandles(state.tf); }, 30000);
  setInterval(loadMtfMatrix, 45000);
  setInterval(loadCoinGecko, 120000);
  setInterval(function () { if (!state.bgWorker) { loadNews(); loadGitlab(); loadSocialBundle(); } }, 180000);
  setInterval(function () { loadDevActivity(false); }, 3600000);
  setInterval(function () { if (state.ind) { safe(function () { renderExplosion(computeExplosion(state.ind)); }); } }, 15000);
  setInterval(function () { if (state.ind) { safe(function () { runLocalAiVoice(false); }); } }, 60000);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
}) ();
