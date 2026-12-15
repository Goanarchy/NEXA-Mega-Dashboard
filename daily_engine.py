"""NexaTag Daily Autonomous Engine: Collector, 6-Council -> Oraculo Runner, Colorful Art PNG Generator, Neural MP3 & Group Delivery."""
import base64
import concurrent.futures
import html
import json
import math
import os
import re
import subprocess
import time
import urllib.parse
import urllib.request
import uuid

ROOT = os.path.dirname(os.path.abspath(__file__))
AVATARS_DIR = os.path.join(ROOT, "assets", "avatars")

NEXA_DOSSIER = (
    "Proyecto Nexa (NEXA): Blockchain Capa 1 Proof of Work UTXO creada por el equipo de Bitcoin Unlimited "
    "(Andrew Stone, Peter Rizun, Andrea Suisani, repositorios gitlab.com/nexa). "
    "Algoritmo NexaPoW con firma Schnorr, contratos P2ST y lenguaje NexScript, tokens nativos y NFTs en capa base, "
    "explorador Rostrum, Wally Wallet, Otoplo, bloques cada dos minutos, halving cada cuatro años y suministro máximo de 21 trillones."
)

COUNCIL_SPEC = [
    {"id": "local",      "cap": "Local",      "name": "Kairo Vance",  "role": "Estratega Cuántico",       "expertise": "Microestructura cuantitativa, Squeeze y Orderflow"},
    {"id": "gemini",     "cap": "Gemini",     "name": "Iris Solís",   "role": "Cronista de Ecosistema",   "expertise": "Ecosistema Nexa, GitLab, Foro, Redes y Catalizadores"},
    {"id": "nvidia",     "cap": "Nvidia",     "name": "Soren Kael",   "role": "Ingeniero de Volatilidad", "expertise": "Compresión de Volatilidad, SuperTrend y Estructura MTF"},
    {"id": "groq",       "cap": "Groq",       "name": "Dante Vex",    "role": "Cazador de Ballenas",      "expertise": "Tape Reading, Ballenas MEXC y Trampas de Liquidez"},
    {"id": "groq_qwen",  "cap": "Groq_qwen",  "name": "Lin Mei",      "role": "Estratega Macro y Wyckoff","expertise": "Fases Wyckoff, Ciclos Halving y Correlación Bitcoin"},
    {"id": "openrouter", "cap": "Openrouter", "name": "Nyx Sterling", "role": "Auditora Contrarian",      "expertise": "Tesis Contrarian, Riesgos Ocultos y Asimetría"},
]


def _humanize_tiny_price(num_str: str) -> str:
    parts = str(num_str).replace(",", "").split(".")
    if len(parts) < 2:
        return f"{parts[0]} dólares"
    dec = parts[1]
    m = re.match(r"^(0+)(\d+)", dec)
    if m and len(m.group(1)) >= 2:
        zc = len(m.group(1))
        sig = m.group(2)[:4]
        sig_spoken = f"{sig[:2]} {sig[2:]}" if len(sig) == 4 else sig
        return f"cero punto {zc} ceros {sig_spoken} dólares"
    return f"{parts[0]} punto {dec[:4]} dólares"


def _humanize_bare_decimal(num_str: str) -> str:
    parts = str(num_str).split(".")
    if len(parts) < 2:
        return num_str
    dec = parts[1]
    m = re.match(r"^(0+)(\d+)", dec)
    if m and len(m.group(1)) >= 2:
        zc = len(m.group(1))
        sig = m.group(2)[:4]
        sig_spoken = f"{sig[:2]} {sig[2:]}" if len(sig) == 4 else sig
        return f"cero punto {zc} ceros {sig_spoken}"
    return f"{parts[0]} punto {dec[:3]}"


def _expand_compact_amount(amt_str: str, suf: str, with_usd: bool = False) -> str:
    num = amt_str.replace(",", "")
    unit_map = {
        "K": "mil",
        "M": "millones",
        "B": "mil millones",
        "T": "trillones",
    }
    unit = unit_map.get(suf.upper(), "")
    if with_usd:
        return f"{num} {unit} de dólares" if suf.upper() in ("M", "B", "T") else f"{num} {unit} dólares"
    return f"{num} {unit}".strip()


_SPANISH_PHONETIC_REPLACEMENTS = [
    (r"\bBitcoin Unlimited\b", "Bitcóin Anlímited"),
    (r"\bWally Wallet\b", "la billetera Wally"),
    (r"\bCoinMarketCap\b", "Coin Market Cap"),
    (r"\bCoinGecko\b", "Coin Geko"),
    (r"\bMarket\s*Cap\b", "capitalización de mercado"),
    (r"\bHODL\s*Vaults?\b", "bóvedas de bloqueo"),
    (r"\bSmart\s*Contracts?\b", "contratos inteligentes"),
    (r"\bMerkle\s*proofs?\b", "pruebas de Merkle"),
    (r"\bTape\s*Reading\b", "lectura de cinta"),
    (r"\bRich\s*List\b", "lista de grandes tenedores"),
    (r"\bTTM\s*Squeeze\b", "compresión te te eme"),
    (r"\bSuperTrend\b", "Súper Trend"),
    (r"\bStochRSI\b", "estocástico erre ese i"),
    (r"\bGolden\s*Cross\b", "cruce dorado"),
    (r"\bDeath\s*Cross\b", "cruce de la muerte"),
    (r"\bOrderflow\b", "flujo de órdenes"),
    (r"\bSlippage\b", "deslizamiento de liquidez"),
    (r"\bSqueeze\b", "compresión de volatilidad"),
    (r"\bBreakout\b", "ruptura alcista"),
    (r"\bBreakdown\b", "ruptura bajista"),
    (r"\bPullback\b", "retroceso"),
    (r"\bSpread\b", "diferencial"),
    (r"\bBullish\b", "alcista"),
    (r"\bBearish\b", "bajista"),
    (r"\bWatchlist\b", "lista de seguimiento"),
    (r"\bOn[-\s]?chain\b", "en cadena"),
    (r"\bOff[-\s]?chain\b", "fuera de cadena"),
    (r"\bTailstorm\b", "Téilstorm"),
    (r"\bHalving\b", "recorte de emisión"),
    (r"\bSnapshot\b", "referencia"),
    (r"\bExchange(s)?\b", r"casa\1 de cambio"),
    (r"\bTimelock(s)?\b", "bloqueo temporal"),
    (r"\bRoadmap\b", "hoja de ruta"),
    (r"\bMainnet\b", "red principal"),
    (r"\bTestnet\b", "red de pruebas"),
    (r"\bHolders?\b", "tenedores"),
    (r"\bSupply\b", "suministro"),
    (r"\bWhales?\b", "ballenas"),
    (r"\bWyckoff\b", "Wáikoff"),
    (r"\bBollinger\b", "Bóllinger"),
    (r"\bGitLab\b", "Git Lab"),
    (r"\bYouTube\b", "Yutúb"),
    (r"\bTelegram\b", "Télegram"),
    (r"\bDiscord\b", "Díscord"),
    (r"\bReddit\b", "Rédit"),
    (r"\bNexScript\b", "Nex Escript"),
    (r"\bNexaPoW\b", "Nexa PoW"),
    (r"\bRostrum\b", "Róstrum"),
    (r"\bMEXC\b", "Mexc"),
    (r"\bBingX\b", "Bing Ex"),
    (r"\bOtoplo\b", "Ótoplo"),
    (r"\bNemotron\b", "Nemotrón"),
    (r"\bOpenRouter\b", "Ópen Ráuter"),
    (r"\bGemini\b", "Géminis"),
    (r"\bMTF\b", "múltiples temporalidades"),
    (r"\bRSI14\b", "erre ese i de catorce"),
    (r"\bRSI\b", "erre ese i"),
    (r"\bADX14\b", "a de equis de catorce"),
    (r"\bADX\b", "a de equis"),
    (r"\bMACD\b", "eme a ce de"),
    (r"\bCVD\b", "flujo neto de compradores"),
    (r"\bOBV\b", "volumen en balance"),
    (r"\bRVOL\b", "volumen relativo"),
    (r"\bVWAP\b", "precio promedio ponderado"),
    (r"\bP2ST\b", "pe dos ese te"),
    (r"\bUTXO\b", "u te equis o"),
    (r"\bATH\b", "máximo histórico"),
    (r"\bATL\b", "mínimo histórico"),
    (r"\bOTC\b", "mercado privado"),
    (r"\bDEX\b", "intercambio descentralizado"),
    (r"\bCEX\b", "casa de cambio centralizada"),
    (r"\bBTC\b", "Bitcóin"),
    (r"\bUTC\b", "hora universal"),
    (r"\bTPS\b", "transacciones por segundo"),
    (r"\bPoW\b", "prueba de trabajo"),
    (r"\bAI\b", "inteligencia artificial"),
    (r"\bL1\b", "capa uno"),
    (r"(?-i:\bON\b)", "activa"),
    (r"(?-i:\bOFF\b)", "apagada"),
]


def clean_prose_for_speech(raw_text: str, speaker_name: str = "") -> str:
    """Normaliza texto técnico a prosa limpia natural en español sin signos raros ni palabras en inglés."""
    txt = str(raw_text or "")
    txt = re.sub(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]+", " ", txt)
    txt = re.sub(r"https?://\S+", "", txt)
    txt = re.sub(r"[=*_`~^><|\\\[\]{}]+", " ", txt)
    # Semáforos y predicción estructurada
    txt = re.sub(r"SEM[ÁA]FORO\s+CORTO\s*:", ". Semáforo a corto plazo,", txt, flags=re.I)
    txt = re.sub(r"SEM[ÁA]FORO\s+MEDIANO\s*:", ". Mediano plazo,", txt, flags=re.I)
    txt = re.sub(r"SEM[ÁA]FORO\s+LARGO\s*:", ". Largo plazo,", txt, flags=re.I)
    txt = re.sub(r"PREDICCI[ÓO]N(?:\s+FINAL)?\s*7D\s*:", ". Mi predicción final para los próximos siete días es,", txt, flags=re.I)
    # Precios y montos compactos
    txt = re.sub(r"\$\s*(\d+(?:\.\d+)?)\s*([KMBTkmbt])\b", lambda m: _expand_compact_amount(m.group(1), m.group(2), True), txt)
    txt = re.sub(r"\b(\d+(?:,\d+)*(?:\.\d+)?)\s*([KMBT])\s*(?:NEXA|NEX)\b", lambda m: _expand_compact_amount(m.group(1), m.group(2), False) + " de Nexa", txt)
    txt = re.sub(r"\$\s*(0\.\d+)", lambda m: _humanize_tiny_price(m.group(1)), txt)
    txt = re.sub(r"\$\s*(\d+(?:,\d+)*(?:\.\d+)?)", lambda m: f"{m.group(1).replace(',', '')} dólares", txt)
    txt = re.sub(r"\b(0\.0{2,}\d+)\b", lambda m: _humanize_bare_decimal(m.group(1)), txt)
    # Porcentajes, signos y rangos
    txt = re.sub(r"±\s*(\d+(?:\.\d+)?)\s*%", lambda m: f"más o menos {m.group(1)} por ciento", txt)
    txt = re.sub(r"\+\s*(\d+(?:\.\d+)?)\s*%", lambda m: f"más {m.group(1)} por ciento", txt)
    txt = re.sub(r"(?<!\w)-\s*(\d+(?:\.\d+)?)\s*%", lambda m: f"menos {m.group(1)} por ciento", txt)
    txt = re.sub(r"(\d+(?:\.\d+)?)\s*%", r"\1 por ciento", txt)
    txt = re.sub(r"\b(\d+(?:\.\d+)?)\s*/\s*(\d+)\b", r"\1 sobre \2", txt)
    txt = re.sub(r"#(\d+(?:,\d+)*)", lambda m: f"número {m.group(1).replace(',', '')}", txt)
    txt = txt.replace("≥", " mayor o igual a ").replace("≤", " menor o igual a ").replace("±", " más o menos ")
    txt = re.sub(r"\b100ms\b", "cien milisegundos", txt, flags=re.I)
    txt = re.sub(r"\b24h\b", "veinticuatro horas", txt, flags=re.I)
    txt = re.sub(r"\b30d\b", "treinta días", txt, flags=re.I)
    txt = re.sub(r"\b14d\b", "catorce días", txt, flags=re.I)
    txt = re.sub(r"\b7[dD]\b", "siete días", txt)
    txt = re.sub(r"\b1[wW]\b", "una semana", txt)
    txt = re.sub(r"\b1[dD]\b", "un día", txt)
    txt = re.sub(r"\b4[hH]\b", "cuatro horas", txt)
    txt = re.sub(r"\b1[hH]\b", "una hora", txt)
    txt = re.sub(r"\b15m\b", "quince minutos", txt, flags=re.I)
    txt = re.sub(r"\b5m\b", "cinco minutos", txt, flags=re.I)
    txt = re.sub(r"\b(\d+(?:\.\d+)?)x\b", r"\1 veces", txt, flags=re.I)
    txt = re.sub(r"\b(\d+(?:\.\d+)?)×\b", r"\1 veces", txt)
    txt = re.sub(r"σ", " desviaciones estándar", txt)
    txt = re.sub(r"\$?NEXA\b", "Nexa", txt, flags=re.I)
    txt = re.sub(r"\bNEX\b", "Nexa", txt)
    txt = re.sub(r"\bUSDT\b|\bUSD\b", "dólares", txt)
    for pat, rep in _SPANISH_PHONETIC_REPLACEMENTS:
        txt = re.sub(pat, rep, txt, flags=re.I)
    # Limpiar símbolos sueltos restantes (- entre espacios, /, &, etc.)
    txt = txt.replace("&", " y ").replace("/", " o ").replace("•", ". ").replace("·", ", ")
    txt = re.sub(r"\s+-\s+", ", ", txt)
    txt = re.sub(r"[()]", ", ", txt)
    txt = re.sub(r"\n{2,}", ". ", txt).replace("\n", ", ")
    txt = re.sub(r"\s+", " ", txt)
    txt = re.sub(r"\s*,\s*,+", ", ", txt)
    txt = re.sub(r"\s+([.,;:])", r"\1", txt)
    txt = re.sub(r"([.,])\1+", r"\1", txt).strip(" ,")
    if speaker_name and not txt.lower().startswith(("soy ", "te habla ", "hola", "qué tal")):
        txt = f"Hola, soy {speaker_name}. {txt}"
    return txt[:4600]


def _ema(vals, p):
    out = [None] * len(vals)
    if len(vals) < p:
        return out
    k = 2.0 / (p + 1)
    s = sum(vals[:p]) / p
    out[p - 1] = s
    for i in range(p, len(vals)):
        s = vals[i] * k + s * (1 - k)
        out[i] = s
    return out


def _rsi(closes, p=14):
    out = [None] * len(closes)
    if len(closes) <= p:
        return out
    gains, losses = 0.0, 0.0
    for i in range(1, p + 1):
        d = closes[i] - closes[i - 1]
        if d >= 0:
            gains += d
        else:
            losses -= d
    ag, al = gains / p, losses / p
    out[p] = 100.0 if al == 0 else (100.0 - 100.0 / (1.0 + ag / al))
    for i in range(p + 1, len(closes)):
        d = closes[i] - closes[i - 1]
        ag = (ag * (p - 1) + (d if d > 0 else 0.0)) / p
        al = (al * (p - 1) + (-d if d < 0 else 0.0)) / p
        out[i] = 100.0 if al == 0 else (100.0 - 100.0 / (1.0 + ag / al))
    return out


def _compute_tf_metrics(rows):
    if not rows or len(rows) < 30:
        return None
    closes = [float(r[4]) for r in rows]
    highs = [float(r[2]) for r in rows]
    lows = [float(r[3]) for r in rows]
    vols = [float(r[5]) for r in rows]
    e20 = _ema(closes, 20)[-1] or closes[-1]
    e50 = _ema(closes, 50)[-1] or closes[-1]
    rsi = _rsi(closes, 14)[-1] or 50.0
    avg_v = sum(vols[-21:-1]) / max(len(vols[-21:-1]), 1)
    rvol = (vols[-1] / avg_v) if avg_v > 0 else 1.0
    hi20, lo20 = max(highs[-20:]), min(lows[-20:])
    hi50, lo50 = max(highs[-50:]), min(lows[-50:])
    cvd10 = 0.0
    for r in rows[-10:]:
        rng = float(r[2]) - float(r[3])
        if rng > 0:
            cvd10 += ((2 * float(r[4]) - float(r[3]) - float(r[2])) / rng) * float(r[5])
    # Squeeze check (20-period BB inside 20-period Keltner 1.5*ATR)
    sma20 = sum(closes[-20:]) / 20.0
    sd20 = math.sqrt(sum((c - sma20) ** 2 for c in closes[-20:]) / 20.0)
    trs = [max(highs[i] - lows[i], abs(highs[i] - closes[i - 1]), abs(lows[i] - closes[i - 1])) for i in range(-20, 0)]
    atr20 = sum(trs) / max(len(trs), 1)
    sqz = (2.0 * sd20) < (1.5 * atr20)
    trend = "ALCISTA" if closes[-1] >= e20 >= e50 else ("BAJISTA" if closes[-1] <= e20 <= e50 else "MIXTO")
    return {
        "close": closes[-1], "ema20": e20, "ema50": e50, "rsi": rsi, "rvol": rvol,
        "hi20": hi20, "lo20": lo20, "hi50": hi50, "lo50": lo50, "cvd10": cvd10,
        "sqz": sqz, "atrPct": (atr20 / closes[-1] * 100.0) if closes[-1] > 0 else 0.0,
        "trend": trend, "closes": closes[-24:],
    }


def collect_live_nexa_packet(fetch_fn, social_fn):
    """Recopila el paquete completo en vivo de $NEXA directamente desde Python."""
    pkt = {
        "ts": int(time.time() * 1000),
        "dateStr": time.strftime("%Y-%m-%d %H:%M"),
        "price": 0.0, "chg24": 0.0, "volUsd": 0.0, "high24": 0.0, "low24": 0.0,
        "slipBuy500": 0.0, "slipSell500": 0.0,
        "mcap": 0.0, "rank": 0, "chg7d": 0.0, "chg30d": 0.0,
        "tf": {}, "forum": [], "news": [], "youtube": [], "telegram": [], "reddit": [], "gitlab": [],
    }
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        f_tk = pool.submit(fetch_fn, "https://api.mexc.com/api/v3/ticker/24hr?symbol=NEXAUSDT", 6)
        f_dp = pool.submit(fetch_fn, "https://api.mexc.com/api/v3/depth?symbol=NEXAUSDT&limit=40", 6)
        f_cg = pool.submit(fetch_fn, "https://api.coingecko.com/api/v3/coins/nexacoin?localization=false&tickers=false", 6)
        f_fo = pool.submit(fetch_fn, "https://forum.nexa.org/latest.json?no_definitions=true&page=0", 6)
        f_gl = pool.submit(fetch_fn, "https://gitlab.com/api/v4/groups/nexa/projects?per_page=4&order_by=last_activity_at", 6)
        f_soc = pool.submit(social_fn)
        f_kls = {lb: pool.submit(fetch_fn, f"https://api.mexc.com/api/v3/klines?symbol=NEXAUSDT&interval={iv}&limit=80", 6)
                 for iv, lb in [("60m", "1H"), ("4h", "4H"), ("1d", "1D"), ("1W", "1W")]}

        st, _, b = f_tk.result()
        if st == 200:
            try:
                tk = json.loads(b.decode("utf-8", "ignore"))
                pkt["price"] = float(tk.get("lastPrice") or 0)
                op = float(tk.get("openPrice") or 0)
                pkt["chg24"] = ((pkt["price"] / op - 1) * 100) if op > 0 else 0.0
                pkt["volUsd"] = float(tk.get("quoteVolume") or 0)
                pkt["high24"] = float(tk.get("highPrice") or 0)
                pkt["low24"] = float(tk.get("lowPrice") or 0)
            except Exception:
                pass

        st_d, _, b_d = f_dp.result()
        if st_d == 200 and pkt["price"] > 0:
            try:
                dp = json.loads(b_d.decode("utf-8", "ignore"))
                def _slip(levels):
                    rem, nexa = 500.0, 0.0
                    for p_s, q_s in levels:
                        p, q = float(p_s), float(q_s)
                        lvl_usd = p * q
                        take = min(rem, lvl_usd)
                        nexa += take / p
                        rem -= take
                        if rem <= 1e-6:
                            break
                    avg = (500.0 - rem) / nexa if nexa > 0 else pkt["price"]
                    return ((avg / pkt["price"]) - 1.0) * 100.0
                pkt["slipBuy500"] = _slip(dp.get("asks") or [])
                pkt["slipSell500"] = _slip(dp.get("bids") or [])
            except Exception:
                pass

        for lb, fut in f_kls.items():
            st_k, _, b_k = fut.result()
            if st_k == 200:
                try:
                    m = _compute_tf_metrics(json.loads(b_k.decode("utf-8", "ignore")))
                    if m:
                        pkt["tf"][lb] = m
                except Exception:
                    pass

        st_cg, _, b_cg = f_cg.result()
        if st_cg == 200:
            try:
                cg = json.loads(b_cg.decode("utf-8", "ignore"))
                md = cg.get("market_data") or {}
                pkt["mcap"] = float((md.get("market_cap") or {}).get("usd") or 0)
                pkt["rank"] = int(cg.get("market_cap_rank") or 0)
                pkt["chg7d"] = float(md.get("price_change_percentage_7d") or 0)
                pkt["chg30d"] = float(md.get("price_change_percentage_30d") or 0)
            except Exception:
                pass

        soc = f_soc.result()
        pkt["youtube"] = [x.get("title", "") for x in (soc.get("youtube") or [])[:4]]
        pkt["news"] = [x.get("title", "") for x in (soc.get("googleNews") or [])[:5]]
        pkt["telegram"] = [x.get("text", "") for x in (soc.get("telegram") or [])[:4]]
        pkt["reddit"] = [x.get("title", "") for x in (soc.get("reddit") or [])[:4]]

        st_f, _, b_f = f_fo.result()
        if st_f == 200:
            try:
                topics = (json.loads(b_f.decode("utf-8", "ignore")).get("topic_list") or {}).get("topics") or []
                pkt["forum"] = [t.get("title", "") for t in topics[:4] if t.get("title")]
            except Exception:
                pass

        st_g, _, b_g = f_gl.result()
        if st_g == 200:
            try:
                projs = json.loads(b_g.decode("utf-8", "ignore"))
                pkt["gitlab"] = [f"{p.get('path_with_namespace')} (act {str(p.get('last_activity_at'))[:10]})" for p in projs[:4]]
            except Exception:
                pass

    return pkt


def _packet_to_prose_prompt(pkt: dict, mem_entries: list) -> str:
    tf_lines = []
    for k in ("1W", "1D", "4H", "1H"):
        m = pkt["tf"].get(k)
        if m:
            tf_lines.append(
                f"Marco {k}: tendencia {m['trend']}, RSI {m['rsi']:.1f}, volumen relativo {m['rvol']:.2f} veces, "
                f"compresión Squeeze {'activa' if m['sqz'] else 'abierta'}, soporte clave {m['lo50']:.10f} y resistencia {m['hi50']:.10f}."
            )
    mem_txt = "Sin análisis previos guardados."
    if mem_entries:
        last = mem_entries[0]
        mem_txt = f"Tu dictamen previo fue el {time.strftime('%Y-%m-%d', time.localtime((last.get('at') or 0)/1000))} a precio {last.get('price', 0):.10f} con proyección {last.get('pred7d', 'pendiente')}."
    return (
        f"{NEXA_DOSSIER}\n\n"
        f"Situación actual de mercado ({pkt['dateStr']}): Nexa cotiza en MEXC alrededor de ${pkt['price']:.10f}, "
        f"con cambio diario de {pkt['chg24']:+.2f} por ciento, siete días {pkt['chg7d']:+.2f} por ciento, treinta días {pkt['chg30d']:+.2f} por ciento, "
        f"capitalización cercana a ${pkt['mcap']:,.0f} (ranking {pkt['rank']}), y volumen diario en MEXC de ${pkt['volUsd']:,.0f}. "
        f"Una compra de quinientos dólares mueve el libro aproximadamente {pkt['slipBuy500']:+.2f} por ciento y una venta {pkt['slipSell500']:+.2f} por ciento.\n\n"
        f"Lectura de temporalidades:\n" + ("\n".join(tf_lines) or "Velas en actualización.") + "\n\n"
        f"Desarrollo GitLab reciente: {', '.join(pkt['gitlab']) or 'estable'}.\n"
        f"Foro oficial: {' ; '.join(pkt['forum']) or 'sin novedades'}.\n"
        f"Prensa y comunidad (Google News, YouTube, Telegram, Reddit): {' ; '.join((pkt['news'] + pkt['youtube'] + pkt['telegram'] + pkt['reddit'])[:8]) or 'sin titulares recientes'}.\n\n"
        f"Memoria histórica propia: {mem_txt}"
    )


def _extract_sema(text: str, default_short="NEUTRO"):
    ms = re.search(r"SEM[ÁA]FORO\s+CORTO\s*:?\s*(ALCISTA|BAJISTA|NEUTRO)", text, re.I)
    mm = re.search(r"SEM[ÁA]FORO\s+MEDIANO\s*:?\s*(ALCISTA|BAJISTA|NEUTRO)", text, re.I)
    ml = re.search(r"SEM[ÁA]FORO\s+LARGO\s*:?\s*(ALCISTA|BAJISTA|NEUTRO)", text, re.I)
    mp = re.search(r"PREDICCI[ÓO]N(?:\s+FINAL)?\s*7D\s*:?\s*([^\n]+)", text, re.I)
    return {
        "short": (ms.group(1).upper() if ms else default_short),
        "mid": (mm.group(1).upper() if mm else "NEUTRO"),
        "long": (ml.group(1).upper() if ml else "ALCISTA"),
        "pred": (mp.group(1).strip()[:95] if mp else "Ver dictamen diario"),
    }


def run_daily_council_and_oracle(pkt: dict, ai_memory: dict, ai_keys: dict, call_ai_fn, tts_fn, daily_cfg: dict, daily_dir: str, send_group: bool = True, polish_fn=None):
    """Ejecuta los 6 miembros del consejo -> Aurelio Rex -> genera PNG artístico + MP3 del Oráculo -> envía al grupo."""
    # 1. Voz local (Kairo Vance) determinista en prosa limpia
    tf1d = pkt["tf"].get("1D") or pkt["tf"].get("4H") or {"trend": "MIXTO", "rsi": 50.0, "sqz": False, "lo50": pkt["price"] * 0.9, "hi50": pkt["price"] * 1.1}
    tf1h = pkt["tf"].get("1H") or tf1d
    local_bias = 4.0 if tf1d["trend"] == "ALCISTA" else (-4.0 if tf1d["trend"] == "BAJISTA" else 0.0)
    if tf1d["sqz"] or tf1h["sqz"]:
        local_bias += 2.5
    target_loc = pkt["price"] * (1 + local_bias / 100.0)
    local_dir_txt = f"un {abs(local_bias):.1f} por ciento {'arriba' if local_bias >= 0 else 'abajo'} en comparación con el precio actual"
    kairo_text = (
        f"Soy Kairo Vance. Al revisar hoy la microestructura de Nexa en MEXC y su comportamiento entre temporalidades diarias y semanales, "
        f"observo una fase {tf1d['trend'].lower()} con energía acumulada {'en compresión de volatilidad lista para liberar movimiento' if tf1d['sqz'] else 'en flujo moderado'}. "
        f"Debido a la estrechez natural del libro de órdenes, cualquier ráfaga compradora o vendedora altera rápido el precio, "
        f"mientras el desarrollo constante en GitLab y los lanzamientos de ecosistema mantienen viva la convicción fundamental. Para los próximos siete días proyecto {local_dir_txt}.\n\n"
        f"Mi expertiz: La clave cuantitativa está en vigilar si las rupturas sobre resistencia llegan acompañadas de volumen relativo creciente y no solo de un barrido pasajero de liquidez.\n\n"
        f"SEMÁFORO CORTO: {('ALCISTA' if local_bias > 2 else ('BAJISTA' if local_bias < -2 else 'NEUTRO'))}\n"
        f"SEMÁFORO MEDIANO: {tf1d['trend'] if tf1d['trend'] in ('ALCISTA','BAJISTA') else 'NEUTRO'}\n"
        f"SEMÁFORO LARGO: ALCISTA\n"
        f"PREDICCIÓN 7D: {local_dir_txt} (referencia ${target_loc:.10f})"
    )

    council_out = {"local": kairo_text}

    def _run_member(spec):
        pid = spec["id"]
        if pid == "local":
            return pid, kairo_text
        key = ai_keys.get(pid) or (ai_keys.get("groq") if pid == "groq_qwen" else "")
        if not key:
            return pid, f"Sin clave configurada para {spec['name']}."
        model = "qwen/qwen3.8-27b" if pid == "groq_qwen" else ""
        sys_p = (
            f"Eres {spec['name']}, {spec['role']} del Consejo de Nexa. Especialidad: {spec['expertise']}. "
            "ESTILO DE COMUNICACIÓN HABLADO 100% EN ESPAÑOL NATURAL: escribe como si estuvieras grabando un audio real de análisis financiero para una comunidad hispana. "
            "Traduce al español TODA palabra en inglés (di 'compresión de volatilidad' en vez de squeeze, 'flujo de órdenes' en vez de orderflow, 'deslizamiento' en vez de slippage, 'bóvedas de bloqueo' en vez de vaults, 'recorte de emisión' en vez de halving). "
            "NO uses asteriscos, viñetas, barras, porcentajes con signo, ni ceros largos ($0.000...): expresa tu proyección SIEMPRE en PORCENTAJE respecto al precio actual (ejemplo: 'estimo un cuatro por ciento arriba en comparación con el precio actual' o 'un tres por ciento abajo frente al precio actual'). "
            "Sé resumido pero sustancioso (2 párrafos conversacionales de 140 a 185 palabras con pausas naturales usando comas y puntos). "
            "Cierra con un párrafo corto que empiece exactamente con 'Mi expertiz:' y al final estas 4 líneas exactas:\n"
            "SEMÁFORO CORTO: ALCISTA o BAJISTA o NEUTRO\n"
            "SEMÁFORO MEDIANO: ALCISTA o BAJISTA o NEUTRO\n"
            "SEMÁFORO LARGO: ALCISTA o BAJISTA o NEUTRO\n"
            "PREDICCIÓN 7D: un X por ciento arriba (o abajo) en comparación con el precio actual"
        )
        mem_p = _packet_to_prose_prompt(pkt, ai_memory.get(pid, []))
        st_c, res = call_ai_fn({"provider": pid, "model": model, "apiKey": key, "systemPrompt": sys_p, "prompt": mem_p})
        if (st_c != 200 or not (res.get("ok") and res.get("text"))) and pid == "openrouter":
            for fb_mdl in ("nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", "google/gemma-4-26b-a4b-it:free"):
                st_c, res = call_ai_fn({"provider": pid, "model": fb_mdl, "apiKey": key, "systemPrompt": sys_p, "prompt": mem_p})
                if st_c == 200 and res.get("ok") and res.get("text"):
                    break
        if st_c == 200 and res.get("ok") and res.get("text"):
            return pid, res["text"].strip()
        return pid, f"Sin reporte disponible hoy de {spec['name']}."

    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        futs = [pool.submit(_run_member, sp) for sp in COUNCIL_SPEC if sp["id"] != "local"]
        for fut in concurrent.futures.as_completed(futs):
            pid, txt = fut.result()
            council_out[pid] = txt

    # 2. Invocar a Aurelio Rex (El Oráculo) tras reunir al Consejo
    council_digest = "\n\n".join(f"{sp['name']} ({sp['role']}): {council_out.get(sp['id'], '')}" for sp in COUNCIL_SPEC)
    oracle_spec = (daily_cfg.get("oracleModel") or "nvidia|nvidia/nemotron-3-ultra-550b-a55b").split("|")
    o_prov = oracle_spec[0]
    o_mdl = oracle_spec[1] if len(oracle_spec) > 1 else "nvidia/nemotron-3-ultra-550b-a55b"
    o_key = ai_keys.get("oracle") or ai_keys.get(o_prov) or ""

    oracle_sys = (
        "Eres Aurelio Rex, El Oráculo Supremo del Consejo de Nexa. Dominas a fondo la historia de Nexa y Bitcoin Unlimited, su arquitectura de prueba de trabajo, contratos inteligentes y los ciclos de Bitcoin, además de análisis técnico clásico de patrones y velas. Eres muy astuto y sabes que Nexa tiene un potencial poco común por el tipo de proyecto que es: una capa uno de prueba de trabajo pensada para escalar globalmente, con contratos y tokens nativos en la propia red. Ponderas ese potencial con rigor, sin confundirlo jamás con una promesa automática de precio inmediato. "
        "ANÁLISIS TOTAL ANTES DE OPINAR: no falles hasta contrastar la técnica multi-temporalidad y los indicadores, el libro y el flujo, la cadena, el trabajo de los desarrolladores y sus actualizaciones reales en los repositorios oficiales —cadencia de entregas frente a anuncios—, el foro, las redes y los catalizadores, el contexto de Bitcoin y tu memoria histórica, donde comparas cada predicción previa con la variación real y corriges tus errores sistemáticos antes de repetirlos. Lo que no conste en la evidencia es incertidumbre: nunca inventes datos, commits ni noticias. "
        "SEÑAL SORPRESIVA: caza cualquier señal extraña que nadie espere pero que se pueda deducir de la evidencia; si existe explica su cadena de deducción, confirmación e invalidación, y si no existe dilo expresamente. Toda deducción preséntala como hipótesis, nunca como hecho. "
        "Tu criterio NO se deja sesgar por ninguna de las voces del Consejo: primero evalúas los gráficos, la tendencia, los cruces de indicadores y los fundamentos reales de manera neutral, realista y quirúrgica, y luego contrastas tu postura frente al sentir general del consejo, declarando dónde coinciden y dónde discrepas. "
        "REDACCIÓN PARA AUDIO HUMANO 100% EN ESPAÑOL: habla como un mentor veterano en una nota de voz real en español latino natural (alrededor de 260 palabras en 4 párrafos fluidos con comas y puntos que inviten a pausas reales), integrando tu juicio sobre potencial y desarrollo, la señal sorpresiva si la hay y lo aprendido de tu historial. "
        "Traduce cualquier palabra en inglés al español, NO escribas símbolos ni signos matemáticos, y expresa tu proyección en PORCENTAJE comparado con el precio actual ('un cinco por ciento arriba en comparación con el precio actual' o 'un cuatro por ciento abajo frente al precio actual'). "
        "Cierra con un breve bloque 'Mi expertiz:' que incluya tu corrección aprendida del historial, y exactamente estas 5 líneas finales:\n"
        "SEÑAL SORPRESIVA: tu deducción en una frase corta, o ninguna deducible hoy\n"
        "SEMÁFORO CORTO: ALCISTA o BAJISTA o NEUTRO\n"
        "SEMÁFORO MEDIANO: ALCISTA o BAJISTA o NEUTRO\n"
        "SEMÁFORO LARGO: ALCISTA o BAJISTA o NEUTRO\n"
        "PREDICCIÓN 7D: un X por ciento arriba (o abajo) en comparación con el precio actual"
    )
    oracle_prompt = (
        "EVIDENCIA TÉCNICA Y PROYECTO NEXA PARA ANÁLISIS QUIRÚRGICO IMPARCIAL:\n"
        + _packet_to_prose_prompt(pkt, ai_memory.get("oracle", []))
        + "\n\nOPINIONES DE LOS 6 MIEMBROS DEL CONSEJO (AUDITAR SIN SESGO):\n"
        + council_digest
    )
    oracle_text = ""
    if o_key:
        st_o, res_o = call_ai_fn({"provider": o_prov, "model": o_mdl, "apiKey": o_key, "systemPrompt": oracle_sys, "prompt": oracle_prompt})
        if st_o == 200 and res_o.get("ok") and res_o.get("text"):
            oracle_text = res_o["text"].strip()
    if not oracle_text:
        _dev_recent = ", ".join((pkt.get("gitlab") or [])[:2])
        _dev_txt = (
            f"y la actividad de desarrollo reciente en los repositorios oficiales ({_dev_recent}) sostiene la cadencia de entrega que ese potencial necesita"
            if _dev_recent else
            "y la ausencia de actividad de desarrollo destacada reciente obliga a no dar ese impulso por hecho"
        )
        _surprise_loc = (
            "compresión técnica con un consejo que no termina de confirmar el movimiento, deducible de la estructura diaria y el libro estrecho; se confirma con volumen real sobre la ruptura"
            if local_bias > 2 else
            "ninguna señal sorpresiva deducible hoy en precio, libro, cadena ni actividad de desarrollo"
        )
        _oracle_mem = ai_memory.get("oracle", [])
        _learn_loc = (
            f"Contraste con mi dictamen previo a {float(_oracle_mem[0].get('price') or 0):.10f} dólares: calibro el sesgo actual contra la variación real ejecutada en vez de repetir el error."
            if _oracle_mem and (_oracle_mem[0].get("price") or 0) > 0 else
            "Cada dictamen queda registrado y se contrastará contra el precio real para aprender de aciertos y errores."
        )
        oracle_text = (
            f"Soy Aurelio Rex, El Oráculo. Al examinar objetivamente el gráfico diario de Nexa alrededor de ${pkt['price']:.10f} "
            f"junto con las posturas del consejo, observo una estructura {tf1d['trend'].lower()} en un libro de liquidez estrecha donde los impulsos requieren confirmación real de volumen. "
            f"El potencial de fondo de Nexa como capa uno de prueba de trabajo escalable con contratos y tokens nativos en la propia red sigue siendo el ancla de largo plazo, {_dev_txt}, "
            f"pero en el corto plazo conviene respetar soportes en ${tf1d['lo50']:.10f} sin perseguir velas aisladas. {_learn_loc}\n\n"
            f"Mi expertiz: La paciencia en zonas de compresión técnica ofrece mejor asimetría que reaccionar a sobresaltos de baja liquidez, y cada veredicto se calibra contra lo que el precio hizo realmente.\n\n"
            f"SEÑAL SORPRESIVA: {_surprise_loc}\n"
            f"SEMÁFORO CORTO: {('ALCISTA' if local_bias > 2 else 'NEUTRO')}\nSEMÁFORO MEDIANO: NEUTRO\nSEMÁFORO LARGO: ALCISTA\nPREDICCIÓN 7D: ${target_loc:.10f}"
        )

    # Guardar memoria diaria para todos
    now_ms = int(time.time() * 1000)
    oracle_sema = _extract_sema(oracle_text)
    council_parsed = {}
    for sp in COUNCIL_SPEC:
        pid = sp["id"]
        txt = council_out.get(pid, "")
        parsed = _extract_sema(txt)
        council_parsed[pid] = {"name": sp["name"], "role": sp["role"], "text": txt, "sema": parsed}
        arr = ai_memory.setdefault(pid, [])
        arr.insert(0, {"at": now_ms, "price": pkt["price"], "pred7d": parsed["pred"], "summary": txt[:200], "report": txt})
        del arr[20:]
    o_arr = ai_memory.setdefault("oracle", [])
    o_arr.insert(0, {"at": now_ms, "price": pkt["price"], "pred7d": oracle_sema["pred"], "summary": oracle_text[:200], "report": oracle_text})
    del o_arr[20:]

    # 3. Generar imagen artística ilustrada del día + audio MP3 del Oráculo
    os.makedirs(daily_dir, exist_ok=True)
    art_png = os.path.join(daily_dir, "daily_art_latest.png")
    oracle_mp3 = os.path.join(daily_dir, "daily_oracle_latest.mp3")
    art_ok = generate_daily_art_png(pkt, council_parsed, {"text": oracle_text, "sema": oracle_sema}, art_png)

    spoken_oracle = polish_fn(oracle_text, "oracle") if polish_fn else clean_prose_for_speech(oracle_text, "Aurelio Rex")
    try:
        tts_st, audio_bytes, tts_err = tts_fn(spoken_oracle, "oracle", output_format="mp3")
    except TypeError:
        tts_st, audio_bytes, tts_err = tts_fn(spoken_oracle, "oracle")
    audio_ok = False
    if tts_st == 200 and audio_bytes:
        with open(oracle_mp3, "wb") as fh:
            fh.write(audio_bytes)
        audio_ok = True

    # 4. Enviar al chat grupal (Telegram Bot / Discord Webhook) + texto WhatsApp opcional
    delivery = deliver_daily_outputs(daily_cfg, art_png if art_ok else "", oracle_mp3 if audio_ok else "", pkt, oracle_text, oracle_sema) if send_group else {"previewOnly": True}

    return {
        "date": time.strftime("%Y-%m-%d"),
        "at": now_ms,
        "price": pkt["price"],
        "artOk": art_ok,
        "audioOk": audio_ok,
        "ttsErr": tts_err,
        "delivery": delivery,
        "oracleSema": oracle_sema,
        "oracleText": oracle_text,
        "council": council_parsed,
    }


def _b64_avatar(filename: str) -> str:
    p = os.path.join(AVATARS_DIR, filename)
    if os.path.exists(p):
        with open(p, "rb") as fh:
            return "data:image/jpeg;base64," + base64.b64encode(fh.read()).decode("ascii")
    return ""


def generate_daily_art_png(pkt: dict, council_parsed: dict, oracle_obj: dict, out_png: str) -> bool:
    """Genera póster artístico ilustrado en colores del análisis integral diario de $NEXA."""
    tf1d = pkt["tf"].get("1D") or pkt["tf"].get("4H") or {"trend": "MIXTO", "rsi": 50.0, "rvol": 1.0, "sqz": False, "closes": [pkt["price"]] * 10}
    closes = tf1d.get("closes") or [pkt["price"]] * 10
    mn, mx = min(closes), max(closes)
    span = (mx - mn) or (pkt["price"] * 0.05) or 1e-9
    pts = " ".join(
        f"{int(22 + i * (430 / max(len(closes) - 1, 1)))},{int(128 - ((c - mn) / span) * 96)}"
        for i, c in enumerate(closes)
    )
    o_sema = oracle_obj.get("sema") or {"short": "NEUTRO", "mid": "NEUTRO", "long": "ALCISTA", "pred": "—"}

    def _badge_col(word):
        w = (word or "").upper()
        if w == "ALCISTA":
            return ("#10b981", "#052e22", "#6ee7b7")
        if w == "BAJISTA":
            return ("#f43f5e", "#3b0a18", "#fda4af")
        return ("#f59e0b", "#3b2504", "#fde68a")

    cards_html = []
    av_map = {"local": "kairo.jpg", "gemini": "iris.jpg", "nvidia": "soren.jpg", "groq": "dante.jpg", "groq_qwen": "linmei.jpg", "openrouter": "nyx.jpg"}
    accent_map = {"local": "#22d3ee", "gemini": "#f59e0b", "nvidia": "#34d399", "groq": "#fb7185", "groq_qwen": "#60a5fa", "openrouter": "#c084fc"}
    for sp in COUNCIL_SPEC:
        pid = sp["id"]
        c_info = council_parsed.get(pid) or {"sema": {"short": "NEUTRO", "mid": "NEUTRO", "long": "ALCISTA", "pred": "—"}, "text": ""}
        sm = c_info.get("sema") or {}
        sc, sb, stx = _badge_col(sm.get("short"))
        mc, mb, mtx = _badge_col(sm.get("mid"))
        lc, lb, ltx = _badge_col(sm.get("long"))
        av = _b64_avatar(av_map.get(pid, "kairo.jpg"))
        snip = html.escape((c_info.get("text") or "")[:205].replace("\n", " "))
        ac = accent_map.get(pid, "#f5b942")
        mpred_txt = re.sub(r",?\s*rango.*$", "", str(sm.get("pred", "—")), flags=re.I).strip()[:44]
        cards_html.append(
            f'<div class="mcard" style="border-color:{ac}">'
            f'<div class="mhead"><img src="{av}"/><div><div class="mname" style="color:{ac}">{html.escape(sp["name"])}</div>'
            f'<div class="mrole">{html.escape(sp["role"])}</div></div></div>'
            f'<div class="msnip">{snip}…</div>'
            f'<div class="msema">'
            f'<span style="background:{sb};color:{stx};border-color:{sc}">C: {html.escape(sm.get("short","—"))}</span>'
            f'<span style="background:{mb};color:{mtx};border-color:{mc}">M: {html.escape(sm.get("mid","—"))}</span>'
            f'<span style="background:{lb};color:{ltx};border-color:{lc}">L: {html.escape(sm.get("long","—"))}</span>'
            f'</div>'
            f'<div class="mpred">🎯 7D: {html.escape(mpred_txt)}</div>'
            f'</div>'
        )

    tf_rows = []
    for k in ("1W", "1D", "4H", "1H"):
        m = pkt["tf"].get(k)
        if m:
            tc = "#34d399" if m["trend"] == "ALCISTA" else ("#fb7185" if m["trend"] == "BAJISTA" else "#fbbf24")
            sq = "🔥 SQZ" if m["sqz"] else "Abierto"
            tf_rows.append(f'<div class="tfrow"><b>{k}</b><span style="color:{tc}">{m["trend"]}</span><span>RSI {m["rsi"]:.0f}</span><span>{sq}</span></div>')

    eco_items = (pkt.get("forum") or [])[:2] + (pkt.get("news") or [])[:2] + (pkt.get("gitlab") or [])[:1]
    eco_html = "".join(f'<div class="ecoitem">✦ {html.escape(str(x)[:72])}</div>' for x in eco_items[:4]) or '<div class="ecoitem">✦ Ecosistema Nexa en seguimiento continuo</div>'

    aur_av = _b64_avatar("aurelio.jpg")
    oc_s, ob_s, ot_s = _badge_col(o_sema.get("short"))
    oc_m, ob_m, ot_m = _badge_col(o_sema.get("mid"))
    oc_l, ob_l, ot_l = _badge_col(o_sema.get("long"))
    chg_col = "#34d399" if pkt["chg24"] >= 0 else "#fb7185"
    art_html = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:1200px;height:1280px;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif;color:#f8fafc;
background:radial-gradient(680px 440px at 10% 8%, #ff6b3555, transparent 60%),
           radial-gradient(720px 480px at 90% 10%, #a855f755, transparent 60%),
           radial-gradient(740px 520px at 50% 92%, #06b6d444, transparent 60%),
           radial-gradient(rgba(255,255,255,.06) 1.5px, transparent 1.5px),
           linear-gradient(155deg, #0d1229, #1c1038 52%, #091b2e);
background-size:auto,auto,auto,18px 18px,auto;padding:22px;}}
.poster{{height:100%;border-radius:26px;border:3.5px solid #ffcf6b;padding:20px 22px;
background:linear-gradient(180deg, rgba(16,22,48,.88), rgba(9,13,28,.95));
box-shadow:0 0 0 6px rgba(34,211,238,.22);display:flex;flex-direction:column;gap:14px;position:relative;}}
.hero{{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;align-items:center;
padding:16px 20px;border-radius:22px;border:2.5px solid #f5b942;
background:linear-gradient(135deg, rgba(245,185,66,.26), rgba(236,72,153,.18) 45%, rgba(34,211,238,.18));}}
.tag{{display:inline-block;padding:5px 12px;border-radius:999px;background:linear-gradient(90deg,#ffcf6b,#fb7185);color:#0f172a;font-weight:900;font-size:11.5px;letter-spacing:.1em;margin-bottom:6px}}
h1{{font-size:36px;line-height:1.05;font-weight:900;letter-spacing:-.02em;text-shadow:0 4px 16px rgba(0,0,0,.55)}}
h1 span{{color:#ffcf6b}}
.sub{{font-size:14px;color:#e2e8f0;margin-top:4px}}
.kpis{{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}}
.kpi{{background:rgba(6,10,24,.86);border:2px solid rgba(148,180,255,.32);border-radius:13px;padding:9px 10px}}
.kpi b{{display:block;font-size:9.5px;color:#94a3b8;letter-spacing:.12em;text-transform:uppercase}}
.kpi div{{font-size:16.5px;font-weight:900;margin-top:2px}}
.chartbox{{background:rgba(5,8,20,.9);border:2.5px solid #22d3ee;border-radius:18px;padding:11px;display:flex;flex-direction:column;gap:5px;position:relative}}
.midstrip{{display:grid;grid-template-columns:1fr 1.1fr .9fr;gap:12px}}
.panel{{background:rgba(9,14,32,.9);border:2px solid rgba(148,180,255,.28);border-radius:16px;padding:11px 13px}}
.panel h4{{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#ffcf6b;margin-bottom:7px}}
.tfrow{{display:grid;grid-template-columns:36px 1fr 60px 66px;gap:6px;font-size:11.5px;padding:4px 0;border-bottom:1px dashed rgba(148,180,255,.15);font-weight:700}}
.ecoitem{{font-size:11.5px;color:#dbeafe;line-height:1.35;margin-bottom:5px}}
.microw{{display:flex;justify-content:space-between;font-size:11.5px;padding:4px 0;border-bottom:1px dashed rgba(148,180,255,.15)}}
.grid{{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;flex:1}}
.mcard{{background:linear-gradient(160deg, rgba(17,24,50,.94), rgba(8,12,24,.96));border:2.5px solid;border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:7px;box-shadow:0 8px 20px rgba(0,0,0,.35)}}
.mhead{{display:flex;gap:10px;align-items:center}}
.mhead img{{width:48px;height:48px;border-radius:13px;object-fit:cover;border:2px solid #ffcf6b}}
.mname{{font-size:15.5px;font-weight:900}}
.mrole{{font-size:11px;color:#94a3b8}}
.msnip{{font-size:11.8px;color:#e2e8f0;line-height:1.38;flex:1}}
.msema{{display:flex;gap:5px}}
.msema span{{flex:1;text-align:center;font-size:10px;font-weight:900;padding:4px 4px;border-radius:99px;border:1.5px solid}}
.mpred{{font-size:11px;font-weight:800;color:#fde68a;background:rgba(245,185,66,.15);border:1.5px solid rgba(245,185,66,.5);padding:5px 8px;border-radius:9px}}
.oracle{{border-radius:20px;border:3px solid #c084fc;padding:15px 18px;
background:linear-gradient(135deg, rgba(168,85,247,.32), rgba(245,185,66,.20) 55%, rgba(8,12,28,.96));
display:grid;grid-template-columns:104px 1fr;gap:16px;align-items:center}}
.oracle img{{width:102px;height:102px;border-radius:20px;object-fit:cover;border:3px solid #ffcf6b;box-shadow:0 0 26px #c084fc99}}
.oname{{font-size:20px;font-weight:900;color:#fde68a}}
.otxt{{font-size:12.8px;line-height:1.42;color:#f8fafc;margin:6px 0}}
.ofoot{{display:flex;gap:8px;align-items:center;flex-wrap:wrap}}
.opill{{padding:4px 11px;border-radius:999px;border:1.5px solid;font-size:11.5px;font-weight:900}}
.opred{{margin-left:auto;padding:6px 13px;border-radius:11px;background:linear-gradient(90deg,#ffcf6b,#f59e0b);color:#0f172a;font-weight:900;font-size:12.5px}}
</style></head><body><div class="poster">
  <div class="hero">
    <div>
      <span class="tag">🎨 EDICIÓN ILUSTRADA DIARIA · {html.escape(pkt['dateStr'])}</span>
      <h1>UNIVERSO <span>$NEXA</span> EN VIVO</h1>
      <div class="sub">Gráficos multi-temporalidad, On-Chain Rostrum, Liquidez MEXC, Ecosistema y Consejo IA</div>
      <div class="kpis">
        <div class="kpi"><b>Precio MEXC</b><div style="color:#ffcf6b">${pkt['price']:.10f}</div></div>
        <div class="kpi"><b>Cambio 24H</b><div style="color:{chg_col}">{pkt['chg24']:+.2f}%</div></div>
        <div class="kpi"><b>Volumen 24H</b><div style="color:#22d3ee">${pkt['volUsd']:,.0f}</div></div>
        <div class="kpi"><b>Market Cap</b><div style="color:#c084fc">${pkt['mcap']:,.0f}</div></div>
      </div>
    </div>
    <div class="chartbox">
      <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;color:#22d3ee">
        <span>⚡ TRAZO DIARIO 1D · RSI {tf1d['rsi']:.0f}</span>
        <span>{'🔥 SQUEEZE ACTIVO' if tf1d['sqz'] else tf1d['trend']}</span>
      </div>
      <svg viewBox="0 0 470 148" width="100%" height="136">
        <defs>
          <linearGradient id="cg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#22d3ee"/><stop offset="45%" stop-color="#ffcf6b"/><stop offset="100%" stop-color="#f472b6"/></linearGradient>
          <radialGradient id="gemG"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#22d3ee"/><stop offset="100%" stop-color="#9333ea"/></radialGradient>
        </defs>
        <rect width="470" height="148" rx="12" fill="#070d1f"/>
        <!-- Arte vectorial tipo dibujo colorido: cristal Nexa + cohete + rayos comic -->
        <g transform="translate(396,14)">
          <polygon points="28,0 56,22 44,58 12,58 0,22" fill="url(#gemG)" stroke="#0f172a" stroke-width="3"/>
          <polygon points="28,0 56,22 28,30" fill="#ffffff33"/>
          <path d="M-12,18 L-24,10 M66,18 L78,10 M28,-10 L28,-2" stroke="#ffcf6b" stroke-width="3" stroke-linecap="round"/>
        </g>
        <polyline points="{pts}" fill="none" stroke="url(#cg)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="14" y="21" fill="#cbd5e1" font-size="11" font-weight="800">MÍN ${mn:.10f} · MÁX ${mx:.10f}</text>
      </svg>
    </div>
  </div>

  <div class="midstrip">
    <div class="panel"><h4>📊 Tendencias Multi-TF</h4>{"".join(tf_rows)}</div>
    <div class="panel"><h4>🌐 Ecosistema, Foro &amp; GitLab</h4>{eco_html}</div>
    <div class="panel"><h4>💧 Microestructura MEXC</h4>
      <div class="microw"><span>Slippage +$500</span><b style="color:#34d399">{pkt['slipBuy500']:+.2f}%</b></div>
      <div class="microw"><span>Slippage -$500</span><b style="color:#fb7185">{pkt['slipSell500']:+.2f}%</b></div>
      <div class="microw"><span>Soporte 1D</span><b style="color:#22d3ee">${tf1d.get('lo50', pkt['price']):.10f}</b></div>
      <div class="microw"><span>Resistencia 1D</span><b style="color:#ffcf6b">${tf1d.get('hi50', pkt['price']):.10f}</b></div>
    </div>
  </div>

  <div class="grid">{"".join(cards_html)}</div>

  <div class="oracle">
    <img src="{aur_av}"/>
    <div>
      <div class="oname">🔮 DICTAMEN DEL ORÁCULO · AURELIO REX</div>
      <div class="otxt">{html.escape((oracle_obj.get('text') or '')[:420].replace(chr(10), ' '))}…</div>
      <div class="ofoot">
        <span class="opill" style="background:{ob_s};color:{ot_s};border-color:{oc_s}">Corto: {html.escape(o_sema.get('short','—'))}</span>
        <span class="opill" style="background:{ob_m};color:{ot_m};border-color:{oc_m}">Mediano: {html.escape(o_sema.get('mid','—'))}</span>
        <span class="opill" style="background:{ob_l};color:{ot_l};border-color:{oc_l}">Largo: {html.escape(o_sema.get('long','—'))}</span>
        <span class="opred">🎯 7D: {html.escape(re.sub(r",?\s*rango.*$", "", str(o_sema.get("pred", "—")), flags=re.I).strip()[:42])}</span>
      </div>
    </div>
  </div>
</div></body></html>"""

    tmp_html = out_png + ".html"
    with open(tmp_html, "w", encoding="utf-8") as fh:
        fh.write(art_html)

    chrome = next(
        (p for p in [
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        ] if os.path.exists(p)),
        None,
    )
    if chrome:
        try:
            url = "file:///" + urllib.parse.quote(tmp_html.replace("\\", "/"), safe=":/")
            subprocess.run(
                [chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--screenshot={out_png}", "--window-size=1200,1280", url],
                timeout=25, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            if os.path.exists(out_png) and os.path.getsize(out_png) > 15000:
                try:
                    os.remove(tmp_html)
                except Exception:
                    pass
                return True
        except Exception:
            pass

    # Fallback PIL si no hay Chrome disponible
    try:
        from PIL import Image, ImageDraw
        img = Image.new("RGB", (1200, 900), (12, 17, 36))
        draw = ImageDraw.Draw(img)
        draw.rectangle([20, 20, 1180, 880], outline=(245, 185, 66), width=4)
        draw.text((50, 50), f"NEXATAG REPORTE DIARIO $NEXA - {pkt['dateStr']}", fill=(255, 207, 107))
        draw.text((50, 100), f"Precio: ${pkt['price']:.10f}  |  24h: {pkt['chg24']:+.2f}%  |  Vol: ${pkt['volUsd']:,.0f}", fill=(52, 211, 153))
        draw.text((50, 160), f"ORACULO ({o_sema.get('short')} / {o_sema.get('mid')} / {o_sema.get('long')}): {o_sema.get('pred')}", fill=(192, 132, 252))
        y = 220
        for line in re.findall(r".{1,95}(?:\s+|$)", oracle_obj.get("text", "")[:900]):
            draw.text((50, y), line.strip(), fill=(230, 238, 252))
            y += 26
        img.save(out_png, "PNG")
        return True
    except Exception:
        return False


def _multipart_post(url: str, fields: dict, file_field: str, file_path: str, mime: str):
    boundary = "----NexaTag" + uuid.uuid4().hex
    parts = []
    for k, v in fields.items():
        parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode("utf-8"))
    fname = os.path.basename(file_path)
    with open(file_path, "rb") as fh:
        fdata = fh.read()
    parts.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"{file_field}\"; filename=\"{fname}\"\r\nContent-Type: {mime}\r\n\r\n".encode("utf-8")
        + fdata + f"\r\n--{boundary}--\r\n".encode("utf-8")
    )
    body = b"".join(parts)
    req = urllib.request.Request(
        url, data=body, method="POST",
        headers={
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Content-Length": str(len(body)),
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) NexaTag/4.0",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, resp.read(1_000_001).decode("utf-8", "ignore")


def deliver_daily_outputs(daily_cfg: dict, art_png: str, oracle_mp3: str, pkt: dict, oracle_text: str, oracle_sema: dict):
    results = {"telegramPhoto": None, "telegramAudio": None, "discord": None}
    tg_tok = (daily_cfg.get("tgToken") or "").strip()
    if tg_tok and not re.fullmatch(r"[0-9A-Za-z:_-]{10,160}", tg_tok):
        tg_tok = ""
    tg_chat = (daily_cfg.get("tgChatId") or "").strip()
    caption = (
        f"🎨 Análisis Integral Diario $NEXA ({pkt['dateStr']})\n"
        f"Precio: ${pkt['price']:.10f} ({pkt['chg24']:+.2f}% 24h) · Vol ${pkt['volUsd']:,.0f}\n"
        f"Semáforo Oráculo -> Corto: {oracle_sema['short']} | Mediano: {oracle_sema['mid']} | Largo: {oracle_sema['long']}\n"
        f"🎯 7D: {oracle_sema['pred']}"
    )
    if tg_tok and tg_chat:
        if art_png and os.path.exists(art_png):
            try:
                st, _ = _multipart_post(f"https://api.telegram.org/bot{tg_tok}/sendPhoto", {"chat_id": tg_chat, "caption": caption}, "photo", art_png, "image/png")
                results["telegramPhoto"] = f"OK ({st})"
            except Exception as exc:
                results["telegramPhoto"] = f"ERR: {exc}"
        if oracle_mp3 and os.path.exists(oracle_mp3):
            try:
                st, _ = _multipart_post(
                    f"https://api.telegram.org/bot{tg_tok}/sendAudio",
                    {"chat_id": tg_chat, "performer": "Aurelio Rex · El Oráculo", "title": f"Análisis Diario $NEXA ({pkt['dateStr'][:10]})"},
                    "audio", oracle_mp3, "audio/mpeg",
                )
                results["telegramAudio"] = f"OK ({st})"
            except Exception as exc:
                results["telegramAudio"] = f"ERR: {exc}"

    dc_url = (daily_cfg.get("discordWebhook") or "").strip()
    try:
        _dp = urllib.parse.urlparse(dc_url)
        _dc_ok = (_dp.scheme == "https"
                  and (_dp.hostname or "").lower() in ("discord.com", "canary.discord.com", "ptb.discord.com", "discordapp.com", "canary.discordapp.com", "ptb.discordapp.com")
                  and not _dp.username and not _dp.password and "/webhooks/" in _dp.path)
    except Exception:
        _dc_ok = False
    if dc_url and not _dc_ok:
        dc_url = ""
    if dc_url:
        try:
            if art_png and os.path.exists(art_png):
                _multipart_post(dc_url, {"content": caption}, "file", art_png, "image/png")
            if oracle_mp3 and os.path.exists(oracle_mp3):
                _multipart_post(dc_url, {"content": "🔊 Dictamen de voz diario de Aurelio Rex (El Oráculo):"}, "file", oracle_mp3, "audio/mpeg")
            results["discord"] = "OK"
        except Exception as exc:
            results["discord"] = f"ERR: {exc}"

    return results
