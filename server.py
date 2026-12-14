"""NexaTag Local Live Server, Anti-CORS Proxy, Social RSS Aggregator, AI Memory & Background WhatsApp Watcher."""
import asyncio
import base64
import concurrent.futures
import datetime
import hashlib
import html
import ipaddress
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

import daily_engine

try:
    import edge_tts
except Exception:
    edge_tts = None

try:
    import imageio_ffmpeg
except Exception:
    imageio_ffmpeg = None

PORT = int(os.environ.get("NEXATAG_PORT", "8765"))
BIND = os.environ.get("NEXATAG_BIND", "127.0.0.1")
ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data_nexatag")
TTS_DIR = os.path.join(DATA_DIR, "tts_cache")
DAILY_DIR = os.path.join(DATA_DIR, "daily")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(TTS_DIR, exist_ok=True)
os.makedirs(DAILY_DIR, exist_ok=True)
AI_MEMORY_FILE = os.path.join(DATA_DIR, "ai_memory.json")
AI_KEYS_FILE = os.path.join(DATA_DIR, "ai_keys.json")
WA_CONFIG_FILE = os.path.join(DATA_DIR, "wa_config.json")
DAILY_CONFIG_FILE = os.path.join(DATA_DIR, "daily_config.json")
DAILY_STATUS_FILE = os.path.join(DATA_DIR, "daily_status.json")
DEV_CACHE_FILE = os.path.join(DATA_DIR, "dev_cache.json")
DEV_STATE_FILE = os.path.join(DATA_DIR, "dev_state.json")
EVENTS_CACHE_FILE = os.path.join(DATA_DIR, "events_discovered.json")
_DEV_LOCK = threading.Lock()
_EVENTS_LOCK = threading.Lock()
_DAILY_RUN_LOCK = threading.Lock()

TTS_VOICES = {
    "local":      {"voice": "es-ES-AlvaroNeural",  "geminiVoice": "Fenrir", "rate": "-2%", "pitch": "-2Hz", "name": "Kairo Vance",  "persona": "estratega cuantitativo sereno, analítico, preciso y cercano"},
    "kairo":      {"voice": "es-ES-AlvaroNeural",  "geminiVoice": "Fenrir", "rate": "-2%", "pitch": "-2Hz", "name": "Kairo Vance",  "persona": "estratega cuantitativo sereno, analítico, preciso y cercano"},
    "gemini":     {"voice": "es-MX-DaliaNeural",   "geminiVoice": "Aoede",  "rate": "+2%", "pitch": "+1Hz", "name": "Iris Solís",   "persona": "cronista entusiasta, cálida, ágil y comunicativa"},
    "iris":       {"voice": "es-MX-DaliaNeural",   "geminiVoice": "Aoede",  "rate": "+2%", "pitch": "+1Hz", "name": "Iris Solís",   "persona": "cronista entusiasta, cálida, ágil y comunicativa"},
    "nvidia":     {"voice": "es-CO-GonzaloNeural", "geminiVoice": "Orus",   "rate": "+0%", "pitch": "-2Hz", "name": "Soren Kael",   "persona": "ingeniero técnico metódico, sobrio y seguro"},
    "soren":      {"voice": "es-CO-GonzaloNeural", "geminiVoice": "Orus",   "rate": "+0%", "pitch": "-2Hz", "name": "Soren Kael",   "persona": "ingeniero técnico metódico, sobrio y seguro"},
    "groq":       {"voice": "es-AR-TomasNeural",   "geminiVoice": "Puck",   "rate": "+3%", "pitch": "-2Hz", "name": "Dante Vex",    "persona": "operador intenso, vivaz, directo y callejero de mercado"},
    "dante":      {"voice": "es-AR-TomasNeural",   "geminiVoice": "Puck",   "rate": "+3%", "pitch": "-2Hz", "name": "Dante Vex",    "persona": "operador intenso, vivaz, directo y callejero de mercado"},
    "groq_qwen":  {"voice": "es-CO-SalomeNeural",  "geminiVoice": "Leda",   "rate": "-2%", "pitch": "+1Hz", "name": "Lin Mei",      "persona": "estratega macro sabia, tranquila, elegante y reflexiva"},
    "linmei":     {"voice": "es-CO-SalomeNeural",  "geminiVoice": "Leda",   "rate": "-2%", "pitch": "+1Hz", "name": "Lin Mei",      "persona": "estratega macro sabia, tranquila, elegante y reflexiva"},
    "openrouter": {"voice": "es-ES-ElviraNeural",  "geminiVoice": "Kore",   "rate": "+0%", "pitch": "-1Hz", "name": "Nyx Sterling", "persona": "auditora crítica, aguda, incisiva y objetiva"},
    "nyx":        {"voice": "es-ES-ElviraNeural",  "geminiVoice": "Kore",   "rate": "+0%", "pitch": "-1Hz", "name": "Nyx Sterling", "persona": "auditora crítica, aguda, incisiva y objetiva"},
    "oracle":     {"voice": "es-MX-JorgeNeural",   "geminiVoice": "Charon", "rate": "-5%", "pitch": "-6Hz", "name": "Aurelio Rex",  "persona": "mentor veterano profundo, magistral, sereno y con pausas naturales"},
    "aurelio":    {"voice": "es-MX-JorgeNeural",   "geminiVoice": "Charon", "rate": "-5%", "pitch": "-6Hz", "name": "Aurelio Rex",  "persona": "mentor veterano profundo, magistral, sereno y con pausas naturales"},
}

ALLOWED_HOSTS = {
    "api.mexc.com",
    "api.coingecko.com",
    "api.coinmarketcap.com",
    "forum.nexa.org",
    "gitlab.com",
    "www.youtube.com",
    "news.google.com",
    "www.reddit.com",
    "old.reddit.com",
    "t.me",
}

YT_NEXA_CHANNEL_ID = "UC_VnQHT-xIUEVlP0YaISPqg"

# ---- Seguridad (hardening): límites, máscaras de secretos y anti-SSRF ----
MAX_BODY_BYTES = 2_000_000        # POST entrantes
MAX_FETCH_BYTES = 2_000_000       # respuestas de fuentes públicas (proxy/social/gitlab)
MAX_AI_BYTES = 4_000_000          # respuestas de proveedores IA
MAX_TTS_BYTES = 16_000_000        # TTS Gemini (base64)
SECRET_MASK = "••••••••••"
SECRET_FIELDS = {
    "gemini", "nvidia", "groq", "groq_qwen", "openrouter", "sambanova",
    "cohere", "mistral", "oracle", "github", "openai", "tgToken",
    "discordWebhook", "key",
}
_DISCORD_HOSTS = {
    "discord.com", "canary.discord.com", "ptb.discord.com",
    "discordapp.com", "canary.discordapp.com", "ptb.discordapp.com",
}
_TG_TOKEN_RE = re.compile(r"^[0-9A-Za-z:_-]{10,160}$")
_RATE = {}
_RATE_LOCK = threading.Lock()


def _extra_hosts():
    """Hosts remotos permitidos SOLO si se configuran explícitamente.

    Sirve para compartir el dashboard con una persona de confianza vía túnel
    (Cloudflare/Tailscale): env NEXATAG_REMOTE_HOSTS o fichero local
    data_nexatag/remote_allowlist.txt (un host por línea/coma). Vacío = solo loopback.
    """
    raw = os.environ.get("NEXATAG_REMOTE_HOSTS", "")
    if not raw:
        try:
            with open(os.path.join(DATA_DIR, "remote_allowlist.txt"), encoding="utf-8-sig") as fh:
                raw = fh.read()
        except Exception:
            raw = ""
    out = set()
    for part in re.split(r"[\s,]+", raw or ""):
        p = part.strip().strip("﻿").lower().rstrip("/")
        if not p:
            continue
        try:
            parsed = urllib.parse.urlparse(p if "://" in p else "https://" + p)
            h = (parsed.hostname or "").lower()
            if h:
                out.add(h)
        except Exception:
            pass
    return out


def _rate_ok(bucket: str, limit: int, window: float = 60.0) -> bool:
    """Ventana deslizante simple por endpoint (memoria del proceso)."""
    now = time.time()
    with _RATE_LOCK:
        hits = [t for t in _RATE.get(bucket, []) if now - t < window]
        if len(hits) >= limit:
            _RATE[bucket] = hits
            return False
        hits.append(now)
        _RATE[bucket] = hits
        return True


def _read_limited(stream, limit: int) -> bytes:
    """Lee un cuerpo con tope: una fuente hostil/enorme no puede agotar la RAM."""
    chunks, total = [], 0
    while True:
        chunk = stream.read(65536)
        if not chunk:
            break
        total += len(chunk)
        if total > limit:
            raise ValueError("respuesta demasiado grande")
        chunks.append(chunk)
    return b"".join(chunks)


def _is_private_host(host: str) -> bool:
    h = (host or "").strip().lower().rstrip(".")
    if not h or h == "localhost" or h == "metadata.google.internal":
        return True
    if h.endswith((".local", ".lan", ".home", ".internal", ".intranet", ".corp")):
        return True
    try:
        ip = ipaddress.ip_address(h)
        return bool(ip.is_private or ip.is_loopback or ip.is_link_local
                    or ip.is_reserved or ip.is_multicast or ip.is_unspecified)
    except ValueError:
        return False


def _valid_discord_webhook(url: str) -> bool:
    try:
        p = urllib.parse.urlparse(str(url or "").strip())
    except Exception:
        return False
    return (
        p.scheme == "https"
        and (p.hostname or "").lower() in _DISCORD_HOSTS
        and not p.username and not p.password
        and "/webhooks/" in p.path
    )


def _custom_openai_base(base: str):
    """baseUrl personal SOLO https público (nunca loopback/red interna). None = bloqueado."""
    base = (base or "").strip().rstrip("/")
    if not base:
        return "https://api.openai.com/v1"
    try:
        p = urllib.parse.urlparse(base)
    except Exception:
        return None
    host = (p.hostname or "").lower()
    if p.scheme != "https" or not host or p.username or p.password or _is_private_host(host):
        return None
    return base


def _ollama_base(base: str):
    """Ollama local: SOLO loopback (127.0.0.1/localhost/::1). None = bloqueado."""
    base = (base or "").strip().rstrip("/")
    if not base:
        return "http://127.0.0.1:11434"
    try:
        p = urllib.parse.urlparse(base)
    except Exception:
        return None
    host = (p.hostname or "").lower()
    if p.scheme not in ("http", "https") or host not in ("127.0.0.1", "localhost", "::1") or p.username or p.password:
        return None
    return base


def _masked_view(cfg: dict, secret_fields) -> dict:
    """Copia para el navegador: los secretos salen como máscara + mapa _set (presencia)."""
    if not isinstance(cfg, dict):
        return {}
    out, present = {}, {}
    for k, v in cfg.items():
        if k in secret_fields:
            has = bool(str(v or "").strip())
            out[k] = SECRET_MASK if has else ""
            present[k] = has
        else:
            out[k] = v
    out["_set"] = present
    return out


def _merge_secret_cfg(cur: dict, payload: dict, secret_fields) -> dict:
    """Mezcla un POST de configuración: la máscara conserva el secreto guardado;
    una cadena vacía lo borra a propósito; el resto sobrescribe."""
    out = dict(cur if isinstance(cur, dict) else {})
    if not isinstance(payload, dict):
        return out
    for k, v in payload.items():
        if isinstance(k, str) and k.startswith("_"):
            continue
        if k in secret_fields and isinstance(v, str) and v.strip() == SECRET_MASK:
            continue
        out[k] = v
    return out


class _SafeRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Los redirects solo pueden ir a hosts HTTPS permitidos del proxy."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        try:
            p = urllib.parse.urlparse(newurl)
            host = (p.hostname or "").lower()
            if (p.scheme != "https" or host not in ALLOWED_HOSTS
                    or p.username or p.password or p.port not in (None, 443)):
                raise ValueError("redirect bloqueado")
        except ValueError:
            raise
        except Exception:
            raise ValueError("redirect inválido")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_OPENER = urllib.request.build_opener(_SafeRedirectHandler())

_CACHE = {}
_CACHE_LOCK = threading.Lock()
_FILE_LOCK = threading.Lock()


def _ttl_for(url: str) -> float:
    if "api.mexc.com/api/v3/ticker" in url or "api.mexc.com/api/v3/depth" in url or "api.mexc.com/api/v3/trades" in url:
        return 2.0
    if "api.mexc.com/api/v3/klines" in url:
        return 4.0
    if "api.coingecko.com" in url or "api.coinmarketcap.com" in url:
        return 35.0
    if "forum.nexa.org" in url or "gitlab.com" in url or "youtube.com" in url or "news.google.com" in url:
        return 45.0
    return 15.0


def fetch_cached(url: str, timeout: int = 10):
    now = time.time()
    ttl = _ttl_for(url)
    with _CACHE_LOCK:
        entry = _CACHE.get(url)
        if entry and (now - entry["ts"]) < ttl:
            return entry["status"], entry["ctype"], entry["body"]

    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) NexaTag/4.0",
            "Accept": "application/json, application/xml, text/xml, text/plain, */*",
        },
    )
    try:
        with _OPENER.open(req, timeout=timeout) as resp:
            status = resp.status
            ctype = resp.headers.get("Content-Type", "application/json; charset=utf-8")
            body = _read_limited(resp, MAX_FETCH_BYTES)
    except urllib.error.HTTPError as err:
        status = err.code
        ctype = err.headers.get("Content-Type", "application/json; charset=utf-8")
        try:
            body = _read_limited(err, MAX_FETCH_BYTES)
        except Exception:
            body = b""
        if status in (429, 500, 502, 503, 504):
            with _CACHE_LOCK:
                entry = _CACHE.get(url)
                if entry and (now - entry["ts"]) < 300:
                    return entry["status"], entry["ctype"], entry["body"]
        return status, ctype, body
    except Exception as exc:
        with _CACHE_LOCK:
            entry = _CACHE.get(url)
            if entry and (now - entry["ts"]) < 300:
                return entry["status"], entry["ctype"], entry["body"]
        return 502, "application/json; charset=utf-8", json.dumps({"error": "Error de red al contactar la fuente (" + type(exc).__name__ + ")"}).encode("utf-8")

    with _CACHE_LOCK:
        if len(_CACHE) > 300:
            oldest = sorted(_CACHE.items(), key=lambda kv: kv[1]["ts"])[:80]
            for k, _ in oldest:
                _CACHE.pop(k, None)
        _CACHE[url] = {"ts": now, "status": status, "ctype": ctype, "body": body}
    return status, ctype, body


def _read_json(path, default):
    with _FILE_LOCK:
        try:
            if os.path.exists(path):
                with open(path, "r", encoding="utf-8") as fh:
                    return json.load(fh)
        except Exception:
            pass
    return default


def _write_json(path, data):
    # Escritura atómica (tmp + replace): un crash a mitad no corrompe el fichero previo.
    with _FILE_LOCK:
        tmp = path + ".tmp"
        try:
            with open(tmp, "w", encoding="utf-8") as fh:
                json.dump(data, fh, ensure_ascii=False, indent=2)
            os.replace(tmp, path)
            return True
        except Exception:
            try:
                if os.path.exists(tmp):
                    os.remove(tmp)
            except Exception:
                pass
            return False


def parse_youtube_atom(xml_bytes):
    out = []
    try:
        root = ET.fromstring(xml_bytes)
        ns = {
            "a": "http://www.w3.org/2005/Atom",
            "yt": "http://www.youtube.com/xml/schemas/2015",
            "media": "http://search.yahoo.com/mrss/",
        }
        for entry in root.findall("a:entry", ns)[:8]:
            title = (entry.findtext("a:title", "", ns) or "").strip()
            vid = (entry.findtext("yt:videoId", "", ns) or "").strip()
            pub = (entry.findtext("a:published", "", ns) or "").strip()
            link_el = entry.find("a:link", ns)
            url = link_el.attrib.get("href", "") if link_el is not None else (f"https://www.youtube.com/watch?v={vid}" if vid else "")
            thumb = f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg" if vid else ""
            if title:
                out.append({"title": title, "videoId": vid, "published": pub, "url": url, "thumb": thumb})
    except Exception:
        pass
    return out


def parse_google_news_rss(xml_bytes):
    out = []
    try:
        root = ET.fromstring(xml_bytes)
        for item in root.findall("./channel/item")[:10]:
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            pub = (item.findtext("pubDate") or "").strip()
            src_el = item.find("source")
            src = (src_el.text or "").strip() if src_el is not None else "Noticias"
            if title and link:
                out.append({"title": title, "url": link, "published": pub, "source": src})
    except Exception:
        pass
    return out


def parse_telegram_public(html_bytes):
    out = []
    try:
        raw = html_bytes.decode("utf-8", "ignore")
        blocks = re.findall(
            r'<div class="tgme_widget_message_text[^"]*"[^>]*>(.*?)</div>',
            raw,
            flags=re.S | re.I,
        )
        dates = re.findall(r'<time[^>]+datetime="([^"]+)"', raw, flags=re.I)
        for i, b in enumerate(blocks[-8:][::-1]):
            clean = re.sub(r"<br\s*/?>", " ", b, flags=re.I)
            clean = html.unescape(re.sub(r"<[^>]+>", " ", clean))
            clean = re.sub(r"\s+", " ", clean).strip()
            if len(clean) >= 12:
                dt = dates[-(i + 1)] if i < len(dates) else ""
                out.append({"text": clean[:240], "date": dt, "url": "https://t.me/s/nexacoin"})
    except Exception:
        pass
    return out


def parse_reddit_rss(xml_bytes):
    out = []
    try:
        root = ET.fromstring(xml_bytes)
        ns = {"a": "http://www.w3.org/2005/Atom"}
        for entry in root.findall("a:entry", ns)[:8]:
            title = (entry.findtext("a:title", "", ns) or "").strip()
            pub = (entry.findtext("a:updated", "", ns) or "").strip()
            link_el = entry.find("a:link", ns)
            url = link_el.attrib.get("href", "") if link_el is not None else "https://www.reddit.com/r/Nexa/"
            if title:
                out.append({"title": title, "published": pub, "url": url})
    except Exception:
        pass
    return out


def get_social_bundle():
    yt_url = f"https://www.youtube.com/feeds/videos.xml?channel_id={YT_NEXA_CHANNEL_ID}"
    gn_url = "https://news.google.com/rss/search?q=" + urllib.parse.quote('("Nexa" AND (nexacoin OR nexamoney OR "Bitcoin Unlimited" OR "Nexa blockchain" OR "NEXA/USDT"))') + "&hl=en-US&gl=US&ceid=US:en"
    cmc_url = "https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail?slug=nexa"
    cg_url = "https://api.coingecko.com/api/v3/coins/nexacoin?localization=false&tickers=false&market_data=false"
    tg_url = "https://t.me/s/nexacoin"
    rd_url = "https://www.reddit.com/r/Nexa/new.rss"

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        f1 = pool.submit(fetch_cached, yt_url, 5)
        f2 = pool.submit(fetch_cached, gn_url, 5)
        f3 = pool.submit(fetch_cached, cmc_url, 5)
        f4 = pool.submit(fetch_cached, cg_url, 5)
        f5 = pool.submit(fetch_cached, tg_url, 3)
        f6 = pool.submit(fetch_cached, rd_url, 3)

        s1, _, b1 = f1.result()
        youtube = parse_youtube_atom(b1) if s1 == 200 else []
        s2, _, b2 = f2.result()
        news = parse_google_news_rss(b2) if s2 == 200 else []

        cmc_stats = {}
        s3, _, b3 = f3.result()
        if s3 == 200:
            try:
                cmc_stats = json.loads(b3.decode("utf-8", "ignore")).get("data", {}).get("statistics", {})
            except Exception:
                pass

        cg_social = {}
        s4, _, b4 = f4.result()
        if s4 == 200:
            try:
                d4 = json.loads(b4.decode("utf-8", "ignore"))
                cg_social = {
                    "watchlistUsers": d4.get("watchlist_portfolio_users"),
                    "sentimentUp": d4.get("sentiment_votes_up_percentage"),
                    "sentimentDown": d4.get("sentiment_votes_down_percentage"),
                }
            except Exception:
                pass

        s5, _, b5 = f5.result()
        telegram = parse_telegram_public(b5) if s5 == 200 else []
        s6, _, b6 = f6.result()
        reddit = parse_reddit_rss(b6) if s6 == 200 else []

    return {
        "youtube": youtube,
        "googleNews": news,
        "telegram": telegram,
        "reddit": reddit,
        "cmc": cmc_stats,
        "coingeckoSocial": cg_social,
        "ts": int(time.time() * 1000),
    }


def _synthesize_tts_sync(text: str, voice_cfg: dict) -> bytes:
    if edge_tts is None:
        raise RuntimeError("edge-tts no instalado")

    async def _run():
        comm = edge_tts.Communicate(
            text=text,
            voice=voice_cfg["voice"],
            rate=voice_cfg.get("rate", "+0%"),
            pitch=voice_cfg.get("pitch", "+0Hz"),
        )
        chunks = []
        async for ev in comm.stream():
            if ev.get("type") == "audio" and ev.get("data"):
                chunks.append(ev["data"])
        return b"".join(chunks)

    return asyncio.run(_run())


def _gemini_tts_key() -> str:
    keys = _read_json(AI_KEYS_FILE, {})
    return str(keys.get("gemini") or "").strip()


def _synthesize_gemini_tts(text: str, voice_name: str, api_key: str) -> bytes:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent?key={urllib.parse.quote(api_key)}"
    body = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice_name}}},
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": "NexaTag/4.0"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=28) as resp:
        data = json.loads(_read_limited(resp, MAX_TTS_BYTES).decode("utf-8", "ignore"))
    part = data["candidates"][0]["content"]["parts"][0]["inlineData"]
    return base64.b64decode(part["data"])


def _wav_to_mp3(wav_bytes: bytes) -> bytes:
    if not imageio_ffmpeg or not wav_bytes.startswith(b"RIFF"):
        return b""
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    fd_in, p_in = tempfile.mkstemp(suffix=".wav")
    fd_out, p_out = tempfile.mkstemp(suffix=".mp3")
    try:
        os.write(fd_in, wav_bytes)
        os.close(fd_in)
        os.close(fd_out)
        subprocess.run(
            [exe, "-y", "-i", p_in, "-acodec", "libmp3lame", "-b:a", "128k", p_out],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=20,
            check=True,
        )
        with open(p_out, "rb") as fh:
            return fh.read()
    except Exception:
        return b""
    finally:
        for p in (p_in, p_out):
            try:
                os.remove(p)
            except Exception:
                pass


def polish_speech_script(raw_text: str, voice_key: str) -> str:
    """Usa Gemini Lite (y reglas locales) para convertir el reporte en guion hablado 100% español natural sin signos ni inglés."""
    vcfg = TTS_VOICES.get((voice_key or "oracle").lower(), TTS_VOICES["oracle"])
    clean_base = daily_engine.clean_prose_for_speech(raw_text, vcfg["name"])
    if not clean_base or len(clean_base) < 25:
        return clean_base

    cache_h = hashlib.sha256(f"polish_v1|{voice_key}|{clean_base}".encode("utf-8")).hexdigest()[:24]
    cache_p = os.path.join(TTS_DIR, f"{cache_h}.txt")
    if os.path.exists(cache_p):
        try:
            with open(cache_p, "r", encoding="utf-8") as fh:
                cached = fh.read().strip()
                if cached:
                    return cached
        except Exception:
            pass

    gkey = _gemini_tts_key()
    if gkey:
        sys_p = (
            f"Eres guionista experto en locución humana en español latino para {vcfg['name']} ({vcfg['persona']}).\n"
            "TAREA: Reescribe exactamente el contenido del análisis recibido como un guion hablado ultra natural para ser leído en voz alta.\n"
            "REGLAS ESTRICTAS:\n"
            "1) DEVUELVE ÚNICAMENTE el guion final listo para leer (cero títulos, cero introducciones tipo 'Aquí tienes el texto').\n"
            "2) PROHIBIDO cualquier símbolo o signo raro ($, %, +, -, /, #, *, |, :, =, ~, paréntesis). Todo en palabras claras.\n"
            "3) Convierte TODO número, decimal o monto al habla natural (ej: '0.0000003747' -> 'cero punto seis ceros treinta y siete cuarenta y siete dólares', '12/100' -> 'doce sobre cien', '+5.4%' -> 'más cinco punto cuatro por ciento').\n"
            "4) Traduce al español o escribe fonéticamente TODA palabra en inglés para que nunca suene robótica ni mal pronunciada (Bitcoin Unlimited -> Bitcóin Anlímited, SuperTrend -> Súper Trend, Squeeze -> compresión de volatilidad, Slippage -> deslizamiento de liquidez, Orderflow -> flujo de órdenes, Tailstorm -> Téilstorm, GitLab -> Git Lab, MEXC -> Mexc).\n"
            "5) Usa comas, puntos y breves pausas con puntos suspensivos donde un locutor humano tomaría aire, respetando la personalidad indicada."
        )
        try:
            st, res = call_ai_provider({
                "provider": "gemini",
                "model": "gemini-3.5-flash-lite",
                "apiKey": gkey,
                "systemPrompt": sys_p,
                "prompt": clean_base,
            })
            polished = (res.get("text") or "").strip() if st == 200 and res.get("ok") else ""
            if polished and len(polished) > 40:
                final_sp = daily_engine.clean_prose_for_speech(polished, "")
                try:
                    with open(cache_p, "w", encoding="utf-8") as fh:
                        fh.write(final_sp)
                except Exception:
                    pass
                return final_sp
        except Exception:
            pass
    return clean_base


def get_tts_audio(text: str, voice_key: str, output_format: str = "auto", engine_lock: str = ""):
    vcfg = TTS_VOICES.get((voice_key or "oracle").lower(), TTS_VOICES["oracle"])
    clean = daily_engine.clean_prose_for_speech(text, "")
    clean = re.sub(r"\s+", " ", clean).strip()[:4800]
    if not clean:
        return 400, b"", "Texto vacío"

    gkey = _gemini_tts_key()
    use_gemini = bool(gkey) and (engine_lock != "edge")
    ext = "mp3" if output_format == "mp3" else ("wav" if use_gemini else "mp3")
    engine_tag = f"gem38|{vcfg['geminiVoice']}" if use_gemini else f"edge|{vcfg['voice']}|{vcfg['rate']}|{vcfg['pitch']}"
    h = hashlib.sha256(f"{engine_tag}|{ext}|{clean}".encode("utf-8")).hexdigest()[:24]
    cache_path = os.path.join(TTS_DIR, f"{h}.{ext}")
    if os.path.exists(cache_path):
        try:
            with open(cache_path, "rb") as fh:
                return 200, fh.read(), ""
        except Exception:
            pass

    audio = b""
    last_err = ""
    if use_gemini:
        for attempt in range(2):
            try:
                audio = _synthesize_gemini_tts(clean, vcfg["geminiVoice"], gkey)
                if audio and output_format == "mp3":
                    conv = _wav_to_mp3(audio)
                    audio = conv if conv else b""
                if audio:
                    break
            except urllib.error.HTTPError as he:
                last_err = f"HTTP {he.code}"
                if he.code == 429 and attempt == 0:
                    time.sleep(1.5)
                    continue
                audio = b""
                break
            except Exception as exc:
                last_err = str(exc)
                audio = b""
                break

    if not audio and engine_lock != "gemini" and edge_tts is not None:
        try:
            audio = _synthesize_tts_sync(clean, vcfg)
        except Exception as exc:
            last_err = str(exc)

    if not audio:
        return 502, b"", last_err or "Error generando audio"

    try:
        files = [os.path.join(TTS_DIR, f) for f in os.listdir(TTS_DIR) if f.endswith((".mp3", ".wav"))]
        if len(files) > 80:
            files.sort(key=os.path.getmtime)
            for old in files[:25]:
                try:
                    os.remove(old)
                except Exception:
                    pass
        with open(cache_path, "wb") as fh:
            fh.write(audio)
    except Exception:
        pass
    return 200, audio, ""


def _extract_gemini_text(d: dict) -> str:
    parts = d.get("candidates", [{}])[0].get("content", {}).get("parts", [])
    visible = [p.get("text", "") for p in parts if isinstance(p, dict) and not p.get("thought") and p.get("text")]
    if visible:
        return "\n".join(visible).strip()
    all_txt = [p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text")]
    return "\n".join(all_txt).strip()


def _extract_openai_text(d: dict) -> str:
    msg = d.get("choices", [{}])[0].get("message", {})
    txt = str(msg.get("content") or "").strip()
    if txt:
        txt = re.sub(r"<think>[\s\S]*?</think>", "", txt, flags=re.I).strip()
    if txt and not re.match(r"^(?:Here'?s a thinking process|Thinking Process)\b", txt, re.I):
        return txt
    return ""


def _read_sse_openai(resp) -> str:
    content_parts = []
    _sse_total = [0]
    for raw_line in resp:
        _sse_total[0] += len(raw_line)
        if _sse_total[0] > 1_000_000:
            break
        line = raw_line.decode("utf-8", "ignore").strip()
        if not line.startswith("data:"):
            continue
        payload_str = line[5:].strip()
        if not payload_str or payload_str == "[DONE]":
            continue
        try:
            chunk = json.loads(payload_str)
            delta = (chunk.get("choices") or [{}])[0].get("delta") or {}
            if delta.get("content"):
                content_parts.append(str(delta["content"]))
        except Exception:
            continue
    final_txt = re.sub(r"<think>[\s\S]*?</think>", "", "".join(content_parts), flags=re.I).strip()
    return final_txt


def call_ai_provider(payload: dict):
    provider = (payload.get("provider") or "").lower()
    api_key = (payload.get("apiKey") or "").strip()
    if not api_key and provider != "ollama":
        saved_keys = _read_json(AI_KEYS_FILE, {})
        api_key = (saved_keys.get(provider) or "").strip()
        if not api_key and provider == "groq_qwen":
            api_key = (saved_keys.get("groq") or "").strip()
    model = (payload.get("model") or "").strip()
    prompt = payload.get("prompt") or ""
    system_prompt = payload.get("systemPrompt") or ""
    base_url = (payload.get("baseUrl") or "").strip()

    if not prompt:
        return 400, {"error": "Prompt vacío"}
    if provider != "ollama" and not api_key:
        return 400, {"error": "Falta API key para " + provider}

    if provider in ("gemini", "gemini-pro"):
        mdl = model or "gemini-3.5-flash"
        if mdl in ("gemini-2.5-flash", "gemini-2.5-pro", "gemini-3.8-flash"):
            mdl = "gemini-3.5-flash" if not model or model != "gemini-3.8-flash" else model
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(mdl)}:generateContent?key={urllib.parse.quote(api_key)}"
        body = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.35, "maxOutputTokens": 3200},
        }
        headers = {"Content-Type": "application/json"}
        extractor = _extract_gemini_text
    elif provider == "nvidia":
        url = "https://integrate.api.nvidia.com/v1/chat/completions"
        mdl = model or "nvidia/nemotron-3.5-super-vl-120b-a12b"
        is_oracle_ultra = "ultra" in mdl
        body = {
            "model": mdl,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
            "temperature": 0.4 if is_oracle_ultra else 0.35,
            "top_p": 0.95,
            "max_tokens": 8192 if is_oracle_ultra else 2400,
            "stream": True,
        }
        if "nemotron" in mdl:
            body["chat_template_kwargs"] = {"enable_thinking": is_oracle_ultra}
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"}
        extractor = _extract_openai_text
    elif provider == "sambanova":
        url = "https://api.sambanova.ai/v1/chat/completions"
        mdl = model or "gpt-oss-120b"
        body = {
            "model": mdl,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
            "temperature": 0.35,
            "max_tokens": 2400,
        }
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"}
        extractor = _extract_openai_text
    elif provider == "cohere":
        url = "https://api.cohere.ai/compatibility/v1/chat/completions"
        mdl = model or "command-a-03-2025"
        body = {
            "model": mdl,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
            "temperature": 0.35,
            "max_tokens": 2200,
        }
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"}
        extractor = _extract_openai_text
    elif provider == "mistral":
        url = "https://api.mistral.ai/v1/chat/completions"
        mdl = model or "mistral-medium-2604"
        body = {
            "model": mdl,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
            "temperature": 0.35,
            "max_tokens": 2400,
        }
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"}
        extractor = _extract_openai_text
    elif provider in ("groq", "groq_qwen"):
        url = "https://api.groq.com/openai/v1/chat/completions"
        mdl = model or ("qwen/qwen3.8-27b" if provider == "groq_qwen" else "openai/gpt-oss-120b")
        body = {
            "model": mdl,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
            "temperature": 0.35,
            "max_tokens": 3400,
        }
        if "gpt-oss" in mdl:
            body["reasoning_effort"] = "low"
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"}
        extractor = _extract_openai_text
    elif provider == "openrouter":
        url = "https://openrouter.ai/api/v1/chat/completions"
        mdl = model or "nvidia/nemotron-3.5-lightning:free"
        if mdl == "openrouter/free" or "30b-a3b-reasoning" in mdl:
            mdl = "nvidia/nemotron-3.5-lightning:free"
        body = {
            "model": mdl,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
            "temperature": 0.35,
            "max_tokens": 2600,
        }
        if "ultra" not in mdl:
            body["reasoning"] = {"enabled": False, "exclude": True}
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "HTTP-Referer": "http://127.0.0.1:8765",
            "X-Title": "NexaTag Dashboard",
        }
        extractor = _extract_openai_text
    elif provider == "github":
        url = "https://models.inference.ai.azure.com/chat/completions"
        mdl = model or "DeepSeek-R1"
        body = {
            "model": mdl,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
        }
        if mdl.startswith(("o1", "o3", "o4")):
            body["max_completion_tokens"] = 2400
        else:
            body["temperature"] = 0.35
            body["max_tokens"] = 2400
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"}
        extractor = _extract_openai_text
    elif provider == "openai":
        _ob = _custom_openai_base(base_url)
        if _ob is None:
            return 400, {"error": "baseUrl personal no permitido: debe ser HTTPS público (sin red local ni loopback)."}
        url = _ob + "/chat/completions"
        mdl = model or "gpt-4o-mini"
        body = {
            "model": mdl,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
            "temperature": 0.35,
            "max_tokens": 2000,
        }
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"}
        extractor = _extract_openai_text
    elif provider == "ollama":
        _lb = _ollama_base(base_url)
        if _lb is None:
            return 400, {"error": "Ollama solo se permite en loopback local (127.0.0.1/localhost)."}
        url = _lb + "/api/chat"
        mdl = model or "llama3.1"
        body = {
            "model": mdl,
            "stream": False,
            "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}],
        }
        headers = {"Content-Type": "application/json"}
        extractor = lambda d: d["message"]["content"]
    else:
        return 400, {"error": "Proveedor IA no soportado: " + provider}

    headers.setdefault("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
    fallback_models = []
    if not payload.get("_noFallback"):
        if provider == "gemini" and mdl != "gemini-3.5-flash-lite":
            fallback_models = ["gemini-3.5-flash-lite"]
        elif provider == "groq" and mdl != "qwen/qwen3.8-27b":
            fallback_models = ["qwen/qwen3.8-27b"]
        elif provider == "openrouter":
            fallback_models = [m for m in ("nvidia/nemotron-3.5-super-vl:free", "google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free") if m != mdl]

    req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=55) as resp:
            if body.get("stream"):
                text = _read_sse_openai(resp)
            else:
                raw = json.loads(_read_limited(resp, MAX_AI_BYTES).decode("utf-8", "ignore"))
                text = extractor(raw)
            if text and len(text.strip()) >= 15:
                return 200, {"ok": True, "text": text, "model": mdl, "provider": provider}
            err_res = (502, {"error": f"{provider} ({mdl}) devolvió respuesta vacía."})
    except urllib.error.HTTPError as err:
        try:
            err_txt = _read_limited(err, 1_000_000).decode("utf-8", "ignore")
        except Exception:
            err_txt = ""
        if api_key:
            err_txt = err_txt.replace(api_key, "***")
        err_res = (err.code, {"error": f"HTTP {err.code}: {err_txt[:320]}"})
    except Exception as exc:
        err_res = (502, {"error": str(exc)})

    for fb_m in fallback_models:
        p2 = dict(payload)
        p2["model"] = fb_m
        p2["_noFallback"] = True
        st2, r2 = call_ai_provider(p2)
        if st2 == 200 and r2.get("ok") and r2.get("text"):
            return st2, r2
    return err_res


def send_callmebot(phone: str, key: str, text: str):
    clean_phone = re.sub(r"[^\d]", "", str(phone or ""))
    if not clean_phone or not key:
        return False
    u = (
        "https://api.callmebot.com/whatsapp.php?phone="
        + urllib.parse.quote(clean_phone)
        + "&text="
        + urllib.parse.quote(text)
        + "&apikey="
        + urllib.parse.quote(str(key).strip())
    )
    try:
        req = urllib.request.Request(u, headers={"User-Agent": "NexaTag/4.0"})
        with urllib.request.urlopen(req, timeout=12) as resp:
            return 200 <= resp.status < 400
    except Exception:
        return False


def send_group_text(text: str, force_wa: bool = False):
    """Envía alertas/resúmenes al chat grupal único configurado (Telegram, Discord y opcional CallMeBot)."""
    d_cfg = _read_json(DAILY_CONFIG_FILE, {})
    wa_cfg = _read_json(WA_CONFIG_FILE, {})
    results = {}

    tg_token = str(d_cfg.get("tgToken") or "").strip()
    tg_chat = str(d_cfg.get("tgChatId") or "").strip()
    if tg_token and not _TG_TOKEN_RE.match(tg_token):
        tg_token = ""
    if tg_token and tg_chat:
        try:
            body = json.dumps({"chat_id": tg_chat, "text": text, "disable_web_page_preview": True}).encode("utf-8")
            req = urllib.request.Request(
                f"https://api.telegram.org/bot{tg_token}/sendMessage",
                data=body,
                headers={"Content-Type": "application/json", "User-Agent": "NexaTag/4.0"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                results["telegram"] = 200 <= resp.status < 300
        except Exception as exc:
            results["telegram"] = f"err:{exc}"

    dc_hook = str(d_cfg.get("discordWebhook") or "").strip()
    if dc_hook and not _valid_discord_webhook(dc_hook):
        dc_hook = ""
    if dc_hook:
        try:
            body = json.dumps({"content": text[:1950]}).encode("utf-8")
            req = urllib.request.Request(
                dc_hook,
                data=body,
                headers={"Content-Type": "application/json", "User-Agent": "NexaTag/4.0"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                results["discord"] = 200 <= resp.status < 300
        except Exception as exc:
            results["discord"] = f"err:{exc}"

    phone = str(wa_cfg.get("phone") or "").strip()
    key = str(wa_cfg.get("key") or "").strip()
    if phone and key and (force_wa or wa_cfg.get("auto", True)):
        results["whatsapp"] = send_callmebot(phone, key, text)

    return results


def detect_telegram_group_chats(token: str):
    token = str(token or "").strip()
    if not token:
        return False, {"error": "Primero escribe el Token del bot de Telegram."}
    if not _TG_TOKEN_RE.match(token):
        return False, {"error": "Formato de token de Telegram inválido."}
    try:
        req = urllib.request.Request(
            f"https://api.telegram.org/bot{token}/getUpdates?limit=50",
            headers={"User-Agent": "NexaTag/4.0"},
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(_read_limited(resp, MAX_FETCH_BYTES).decode("utf-8", "ignore"))
        if not data.get("ok"):
            return False, {"error": data.get("description") or "Error consultando getUpdates."}
        seen = {}
        for upd in reversed(data.get("result") or []):
            msg = upd.get("message") or upd.get("channel_post") or upd.get("my_chat_member") or {}
            chat = msg.get("chat") or {}
            cid = chat.get("id")
            if cid is None or cid in seen:
                continue
            ctype = chat.get("type", "")
            seen[cid] = {
                "id": str(cid),
                "type": ctype,
                "title": chat.get("title") or chat.get("username") or chat.get("first_name") or str(cid),
            }
        chats = list(seen.values())
        groups = [c for c in chats if c["type"] in ("group", "supergroup", "channel")]
        return True, {"ok": True, "chats": chats, "recommended": (groups[0] if groups else (chats[0] if chats else None))}
    except Exception as exc:
        return False, {"error": str(exc)}


def background_wa_watcher():
    """Vigila MEXC cada 60s y envía alertas automáticas al grupo configurado aunque cierres la pestaña."""
    last_alert_ts = 0.0
    last_digest_hour = -1
    last_price = None
    while True:
        time.sleep(60)
        cfg = _read_json(WA_CONFIG_FILE, {})
        if not isinstance(cfg, dict):
            cfg = {}
        d_cfg = _read_json(DAILY_CONFIG_FILE, {})
        if not isinstance(d_cfg, dict):
            d_cfg = {}
        has_group = bool((d_cfg.get("tgToken") and d_cfg.get("tgChatId")) or d_cfg.get("discordWebhook"))
        phone = cfg.get("phone", "")
        key = cfg.get("key", "")
        if not has_group and (not phone or not key):
            continue

        now = time.time()
        lt = time.localtime(now)
        auto_on = cfg.get("auto", True)
        digest_on = cfg.get("digestAuto", True)

        st, _, body = fetch_cached("https://api.mexc.com/api/v3/ticker/24hr?symbol=NEXAUSDT")
        if st != 200:
            continue
        try:
            tk = json.loads(body.decode("utf-8", "ignore"))
            price = float(tk.get("lastPrice") or 0)
            open_p = float(tk.get("openPrice") or 0)
            vol_usd = float(tk.get("quoteVolume") or 0)
            chg24 = ((price / open_p - 1) * 100) if open_p > 0 else 0.0
        except Exception:
            continue

        if price <= 0:
            continue

        # Resumen horario automático
        if digest_on and lt.tm_min == 0 and lt.tm_hour != last_digest_hour:
            last_digest_hour = lt.tm_hour
            msg = (
                f"⏰ NEXATAG AUTO-RESUMEN ({time.strftime('%d/%m %H:%M', lt)})\n"
                f"💲 Precio $NEXA: ${price:.10f}\n"
                f"📈 Cambio 24h: {chg24:+.2f}%\n"
                f"💧 Volumen 24h MEXC: ${vol_usd:,.0f}"
            )
            send_group_text(msg, force_wa=True)

        # Alertas automáticas por reglas de usuario o variación brusca >= 4% en minutos
        if auto_on and (now - last_alert_ts) > 300:
            triggered = None
            for al in cfg.get("alerts") or []:
                if not isinstance(al, dict):
                    continue
                t = al.get("type")
                try:
                    v = float(al.get("value") or 0)
                except Exception:
                    continue
                if t == "price_gte" and price >= v:
                    triggered = f"🔔 Alerta precio ≥ ${v:.10f} (actual ${price:.10f})"
                elif t == "price_lte" and price <= v:
                    triggered = f"🔔 Alerta precio ≤ ${v:.10f} (actual ${price:.10f})"
                elif t == "chg_gte" and chg24 >= v:
                    triggered = f"🔔 Alerta 24h ≥ {v}% (actual {chg24:+.2f}%)"
                elif t == "chg_lte" and chg24 <= v:
                    triggered = f"🔔 Alerta 24h ≤ {v}% (actual {chg24:+.2f}%)"
                if triggered:
                    break

            if not triggered and last_price and last_price > 0:
                jump = (price / last_price - 1) * 100
                if abs(jump) >= 4.0:
                    triggered = f"🚨 Movimiento brusco en $NEXA: {jump:+.2f}% en 1 min -> ${price:.10f}"

            if triggered:
                last_alert_ts = now
                send_group_text(f"{triggered}\nVol 24h: ${vol_usd:,.0f}\nFecha: {time.strftime('%d/%m %H:%M:%S', lt)}")

        last_price = price


def _gitlab_get_json(url: str, timeout: int = 12):
    req = urllib.request.Request(url, headers={"User-Agent": "NexaTag/4.0", "Accept": "application/json"})
    with _OPENER.open(req, timeout=timeout) as resp:
        return json.loads(_read_limited(resp, MAX_FETCH_BYTES).decode("utf-8", "ignore"))


def collect_all_nexa_dev(force: bool = False):
    """Consulta todos los repositorios oficiales de Nexa (nexa/*, wallywallet/*, VotePeer) y sus commits con fecha/hora/autor."""
    cached = _read_json(DEV_CACHE_FILE, {})
    now = time.time()
    if not force and cached.get("checkedAt") and (now - (cached["checkedAt"] / 1000.0)) < 3500 and cached.get("commits"):
        return cached

    if not _DEV_LOCK.acquire(blocking=False):
        return cached or {"ok": True, "repos": [], "commits": [], "newAlerts": [], "reposCount": 0}
    try:
        repos_map = {}
        sources = [
            "https://gitlab.com/api/v4/groups/nexa/projects?include_subgroups=true&per_page=100&order_by=last_activity_at",
            "https://gitlab.com/api/v4/groups/wallywallet/projects?per_page=25&order_by=last_activity_at",
            "https://gitlab.com/api/v4/groups/BitcoinUnlimited/projects?search=votepeer&per_page=20&order_by=last_activity_at",
        ]
        for s_url in sources:
            try:
                rows = _gitlab_get_json(s_url, timeout=12)
                for p in (rows or []):
                    pid = p.get("id")
                    if not pid or p.get("archived"):
                        continue
                    repos_map[pid] = {
                        "id": pid,
                        "name": p.get("path_with_namespace") or p.get("name"),
                        "desc": (p.get("description") or "")[:160],
                        "branch": p.get("default_branch") or "main",
                        "stars": p.get("star_count") or 0,
                        "forks": p.get("forks_count") or 0,
                        "updated": p.get("last_activity_at") or "",
                        "url": p.get("web_url") or "",
                    }
            except Exception:
                continue

        repos = sorted(repos_map.values(), key=lambda x: str(x.get("updated") or ""), reverse=True)
        commits = []

        def _fetch_repo_commits(repo_obj):
            pid = repo_obj["id"]
            out = []
            try:
                rows = _gitlab_get_json(f"https://gitlab.com/api/v4/projects/{pid}/repository/commits?per_page=4", timeout=10)
                for cm in (rows or []):
                    title = (cm.get("title") or "").strip()
                    msg = (cm.get("message") or title).strip()
                    out.append({
                        "id": f"{pid}:{cm.get('id') or cm.get('short_id')}",
                        "shortId": cm.get("short_id") or str(cm.get("id") or "")[:8],
                        "repo": repo_obj["name"],
                        "repoUrl": repo_obj["url"],
                        "branch": repo_obj["branch"],
                        "at": cm.get("committed_date") or cm.get("created_at") or repo_obj["updated"],
                        "author": cm.get("author_name") or cm.get("committer_name") or "dev",
                        "title": title or "Actualización de código",
                        "detail": re.sub(r"\s+", " ", msg)[:240],
                        "url": cm.get("web_url") or repo_obj["url"],
                    })
            except Exception:
                pass
            return out

        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            for chunk in pool.map(_fetch_repo_commits, repos[:20]):
                commits.extend(chunk)

        commits.sort(key=lambda c: str(c.get("at") or ""), reverse=True)
        commits = commits[:90]

        # Si GitLab falló en todas las fuentes, no pisar una caché buena con vacío.
        if not repos_map and not commits and cached.get("commits"):
            return cached

        st_dev = _read_json(DEV_STATE_FILE, {"seen": []})
        seen_set = set(st_dev.get("seen") or [])
        new_alerts = []
        if seen_set:
            for cm in commits:
                if cm["id"] not in seen_set:
                    new_alerts.append(cm)
        updated_seen = list(dict.fromkeys([c["id"] for c in commits] + list(seen_set)))[:240]
        _write_json(DEV_STATE_FILE, {"seen": updated_seen, "lastAt": int(now * 1000)})

        bundle = {
            "ok": True,
            "reposCount": len(repos),
            "repos": repos[:75],
            "commits": commits,
            "newAlerts": new_alerts[:15],
            "checkedAt": int(now * 1000),
            "nextCheckAt": int((now + 3600) * 1000),
        }
        _write_json(DEV_CACHE_FILE, bundle)

        if new_alerts:
            cfg = _read_json(WA_CONFIG_FILE, {})
            if cfg.get("auto", True):
                top = new_alerts[0]
                send_group_text(
                    f"🛠️ DESARROLLO NEXA EN VIVO\n"
                    f"Repo: {top['repo']} ({top['branch']})\n"
                    f"Quién: {top['author']}\n"
                    f"Qué modificó: {top['title']}\n"
                    f"Fecha/Hora: {top['at'][:19].replace('T',' ')} UTC\n{top['url']}"
                )
        return bundle
    finally:
        _DEV_LOCK.release()


_MONTHS_ES_EN = {
    "enero": 1, "january": 1, "jan": 1,
    "febrero": 2, "february": 2, "feb": 2,
    "marzo": 3, "march": 3, "mar": 3,
    "abril": 4, "april": 4, "apr": 4,
    "mayo": 5, "may": 5,
    "junio": 6, "june": 6, "jun": 6,
    "julio": 7, "july": 7, "jul": 7,
    "agosto": 8, "august": 8, "aug": 8,
    "septiembre": 9, "setiembre": 9, "september": 9, "sep": 9, "sept": 9,
    "octubre": 10, "october": 10, "oct": 10,
    "noviembre": 11, "november": 11, "nov": 11,
    "diciembre": 12, "december": 12, "dec": 12,
}


def _dates_from_text(text: str):
    """Extrae fechas (ISO) mencionadas en un título/texto: 2027-01-20, '28 de diciembre de 2026', 'December 28, 2026', 'enero de 2027'."""
    out = {}
    today = datetime.date.today()
    s = " " + re.sub(r"\s+", " ", str(text or "")).strip().lower() + " "
    months_alt = "|".join(sorted(_MONTHS_ES_EN.keys(), key=len, reverse=True))

    def _add(y, m, d, precision):
        try:
            dt = datetime.date(int(y), int(m), int(d))
        except Exception:
            return
        out[dt.isoformat()] = precision

    for mm in re.finditer(r"\b(20\d{2})-(\d{1,2})-(\d{1,2})\b", s):
        _add(mm.group(1), mm.group(2), mm.group(3), "dia")
    for mm in re.finditer(r"\b(\d{1,2})\s+de\s+(" + months_alt + r")\b(?:\s+(?:de\s+)?(20\d{2}))?", s):
        y = mm.group(3) or str(today.year)
        dt_try = None
        try:
            dt_try = datetime.date(int(y), _MONTHS_ES_EN[mm.group(2)], int(mm.group(1)))
        except Exception:
            continue
        if not mm.group(3) and dt_try < today:
            dt_try = datetime.date(today.year + 1, dt_try.month, dt_try.day)
        out[dt_try.isoformat()] = "dia"
    for mm in re.finditer(r"\b(" + months_alt + r")\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:\s*,?\s*(20\d{2}))?", s):
        y = mm.group(3) or str(today.year)
        try:
            dt_try = datetime.date(int(y), _MONTHS_ES_EN[mm.group(1)], int(mm.group(2)))
        except Exception:
            continue
        if not mm.group(3) and dt_try < today:
            dt_try = datetime.date(today.year + 1, dt_try.month, dt_try.day)
        out[dt_try.isoformat()] = "dia"
    for mm in re.finditer(r"\b(" + months_alt + r")\s+(?:de\s+)?(20\d{2})\b", s):
        _add(mm.group(2), _MONTHS_ES_EN[mm.group(1)], 1, "mes")
    return [{"date": d, "precision": p} for d, p in sorted(out.items())]


def collect_discovered_events(force: bool = False):
    """Investigación diaria de eventos futuros REALES en todas las fuentes ya usadas.

    Escanea Foro (Discourse latest), GitLab (milestones activos con due_date),
    Google News y YouTube (vía bundle social). Solo acepta fechas futuras
    explícitas (<= 2 años) extraídas del título o del due_date, siempre con
    fuente/enlace. Los descubrimientos se conservan entre escaneos.
    """
    cached = _read_json(EVENTS_CACHE_FILE, {})
    if not isinstance(cached, dict):
        cached = {}
    now = time.time()
    if not force and cached.get("checkedAt") and (now - (cached["checkedAt"] / 1000.0)) < 72000 and isinstance(cached.get("events"), list):
        return cached
    if not _EVENTS_LOCK.acquire(blocking=False):
        return cached or {"ok": True, "events": [], "checkedAt": int(now * 1000)}
    try:
        today = datetime.date.today()
        horizon = today + datetime.timedelta(days=730)
        found = {}

        def _add_item(title, url, source, explicit_date=None, precision="dia"):
            title = re.sub(r"\s+", " ", str(title or "")).strip()
            if not title:
                return
            cands = [{"date": explicit_date, "precision": precision}] if explicit_date else _dates_from_text(title)
            for c in cands:
                try:
                    dt = datetime.date.fromisoformat(str(c["date"])[:10])
                except Exception:
                    continue
                if dt <= today or dt > horizon:
                    continue
                key = (dt.isoformat(), title.lower()[:60])
                if key not in found:
                    found[key] = {
                        "date": dt.isoformat(),
                        "precision": c.get("precision") or "dia",
                        "label": title[:110],
                        "url": url or "",
                        "source": source,
                        "foundAt": int(now * 1000),
                        "kind": "descubierto",
                    }

        # 1) Foro oficial (Discourse): temas recientes
        try:
            st, _, body = fetch_cached("https://forum.nexa.org/latest.json", 8)
            if st == 200:
                topics = (json.loads(body.decode("utf-8", "ignore")).get("topic_list") or {}).get("topics") or []
                for t in topics[:30]:
                    slug = t.get("slug") or ""
                    tid = t.get("id")
                    _add_item(t.get("title"), (f"https://forum.nexa.org/t/{slug}/{tid}" if slug and tid else "https://forum.nexa.org/latest"), "Foro Discourse")
        except Exception:
            pass

        # 2) GitLab: milestones activos del grupo con fecha límite explícita
        try:
            rows = _gitlab_get_json("https://gitlab.com/api/v4/groups/nexa/milestones?state=active&per_page=25", timeout=10)
            for ms in (rows or []):
                due = ms.get("due_date")
                ttl = ms.get("title") or ""
                url = (ms.get("web_url") or "https://gitlab.com/groups/nexa/-/milestones")
                if due:
                    _add_item(ttl, url, "GitLab · Milestone", explicit_date=str(due)[:10])
                else:
                    _add_item(ttl, url, "GitLab · Milestone")
        except Exception:
            pass

        # 3) Google News + YouTube (bundle social ya cacheado)
        try:
            bundle = get_social_bundle()
            for n in (bundle.get("googleNews") or [])[:10]:
                _add_item(n.get("title"), n.get("url"), "Google News")
            for v in (bundle.get("youtube") or [])[:8]:
                _add_item(v.get("title"), v.get("url"), "YouTube @nexacoin")
        except Exception:
            pass

        # Conservar descubrimientos previos (no perderlos si hoy una fuente falla)
        merged = {}
        for ev in (cached.get("events") or []):
            if isinstance(ev, dict) and ev.get("date") and ev.get("label"):
                merged[(ev["date"], str(ev["label"]).lower()[:60])] = ev
        merged.update(found)
        events = sorted(merged.values(), key=lambda e: str(e.get("date") or ""))
        bundle_out = {
            "ok": True,
            "events": events[:60],
            "checkedAt": int(now * 1000),
            "nextCheckAt": int((now + 86400) * 1000),
            "sources": ["Foro Discourse (latest)", "GitLab milestones", "Google News $NEXA", "YouTube @nexacoin"],
        }
        _write_json(EVENTS_CACHE_FILE, bundle_out)
        return bundle_out
    finally:
        _EVENTS_LOCK.release()


def background_events_watcher():
    """Investigación diaria de eventos futuros en segundo plano (24h)."""
    try:
        collect_discovered_events(force=False)
    except Exception:
        pass
    while True:
        time.sleep(86400)
        try:
            collect_discovered_events(force=True)
        except Exception:
            pass


def background_dev_watcher():
    """Verifica cada 1 hora todos los repositorios de Nexa en segundo plano."""
    try:
        collect_all_nexa_dev(force=False)
    except Exception:
        pass
    while True:
        time.sleep(3600)
        try:
            collect_all_nexa_dev(force=True)
        except Exception:
            pass


def execute_daily_routine(send_group: bool = True, fast_preview: bool = False):
    """Ejecuta Consejo -> Oráculo -> Imagen Artística -> Audio MP3 -> Envío a Chat Grupal."""
    if not _DAILY_RUN_LOCK.acquire(blocking=False):
        return False, {"error": "Ya hay una rutina diaria en ejecución."}
    try:
        pkt = daily_engine.collect_live_nexa_packet(fetch_cached, get_social_bundle)
        try:
            _pkt_price = float(pkt.get("price") or 0)
        except Exception:
            _pkt_price = 0.0
        if _pkt_price <= 0:
            return False, {"error": "Sin precio en vivo de MEXC: rutina abortada (no se genera consejo/arte/audio sobre $0)."}
        ai_mem = _read_json(AI_MEMORY_FILE, {})
        ai_keys = _read_json(AI_KEYS_FILE, {})
        d_cfg = _read_json(DAILY_CONFIG_FILE, {"enabled": True, "dailyTime": "20:00", "oracleModel": "nvidia|nvidia/nemotron-3-ultra-550b-a55b"})

        if fast_preview:
            art_png = os.path.join(DAILY_DIR, "daily_art_latest.png")
            oracle_mp3 = os.path.join(DAILY_DIR, "daily_oracle_latest.mp3")
            c_parsed = {}
            for sp in daily_engine.COUNCIL_SPEC:
                pid = sp["id"]
                arr = ai_mem.get(pid) or []
                txt = (arr[0].get("report") if arr else "") or f"En espera de análisis de {sp['name']}."
                c_parsed[pid] = {"name": sp["name"], "role": sp["role"], "text": txt, "sema": daily_engine._extract_sema(txt)}
            o_arr = ai_mem.get("oracle") or []
            o_txt = (o_arr[0].get("report") if o_arr else "") or "Aurelio Rex listo para dictamen diario."
            o_sema = daily_engine._extract_sema(o_txt)
            art_ok = daily_engine.generate_daily_art_png(pkt, c_parsed, {"text": o_txt, "sema": o_sema}, art_png)
            spoken = polish_speech_script(o_txt, "oracle")
            tst, audio_bytes, _ = get_tts_audio(spoken, "oracle", output_format="mp3")
            audio_ok = False
            if tst == 200 and audio_bytes:
                with open(oracle_mp3, "wb") as fh:
                    fh.write(audio_bytes)
                audio_ok = True
            return True, {"ok": True, "artOk": art_ok, "audioOk": audio_ok, "ts": int(time.time() * 1000)}

        res = daily_engine.run_daily_council_and_oracle(pkt, ai_mem, ai_keys, call_ai_provider, get_tts_audio, d_cfg, DAILY_DIR, send_group=send_group, polish_fn=polish_speech_script)
        _write_json(AI_MEMORY_FILE, ai_mem)

        # Enviar resumen texto por WhatsApp si está configurado
        if send_group:
            wa_cfg = _read_json(WA_CONFIG_FILE, {})
            if wa_cfg.get("phone") and wa_cfg.get("key"):
                sm = res["oracleSema"]
                wa_msg = (
                    f"🔮 *ORÁCULO DIARIO $NEXA ({res['date']})*\n"
                    f"Precio: ${res['price']:.10f}\n"
                    f"Semáforo: C {sm['short']} | M {sm['mid']} | L {sm['long']}\n"
                    f"Predicción 7D: {sm['pred']}\n\n"
                    f"{res['oracleText'][:900]}"
                )
                res["delivery"]["whatsappText"] = send_callmebot(wa_cfg["phone"], wa_cfg["key"], wa_msg)

        status_obj = {
            "lastDate": res["date"],
            "lastRunAt": res["at"],
            "price": res["price"],
            "artOk": res["artOk"],
            "audioOk": res["audioOk"],
            "delivery": res["delivery"],
            "oracleSema": res["oracleSema"],
        }
        _write_json(DAILY_STATUS_FILE, status_obj)
        return True, {"ok": True, **status_obj}
    except Exception as exc:
        return False, {"error": str(exc)}
    finally:
        _DAILY_RUN_LOCK.release()


def background_daily_scheduler():
    """Ejecuta todos los días a la misma hora: Consejo -> Oráculo -> Arte PNG -> Audio MP3 -> Chat Grupal."""
    while True:
        time.sleep(20)
        cfg = _read_json(DAILY_CONFIG_FILE, {})
        if not isinstance(cfg, dict):
            cfg = {}
        if not cfg.get("enabled"):
            continue
        target_hhmm = str(cfg.get("dailyTime") or "20:00").strip()
        lt = time.localtime()
        now_hhmm = f"{lt.tm_hour:02d}:{lt.tm_min:02d}"
        today = time.strftime("%Y-%m-%d", lt)
        st = _read_json(DAILY_STATUS_FILE, {})
        if now_hhmm == target_hhmm and st.get("lastDate") != today:
            execute_daily_routine(send_group=True, fast_preview=False)


class NexaHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    _CSP = (
        "default-src 'self'; "
        "script-src 'self' https://s3.tradingview.com https://cdn.jsdelivr.net; "
        "style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; "
        "font-src 'self' https://fonts.gstatic.com data:; "
        "img-src 'self' data: blob: https://i.ytimg.com https://coin-images.coingecko.com https://forum.nexa.org; "
        "media-src 'self' blob:; "
        "connect-src 'self' https://api.mexc.com https://api.coingecko.com https://api.coinmarketcap.com "
        "https://forum.nexa.org https://gitlab.com https://www.youtube.com https://news.google.com "
        "https://www.reddit.com https://old.reddit.com https://t.me https://api.callmebot.com "
        "https://electrum.nexa.org:* wss://wbs-api.mexc.com wss://electrum.nexa.org:* wss://rostrum.nexa.org:*; "
        "worker-src 'self'; "
        "frame-src https://www.tradingview.com https://s3.tradingview.com https://s.tradingview.com; "
        "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    )

    def _allowed_origin(self):
        origin = (self.headers.get("Origin") or "").strip().rstrip("/")
        if origin in (f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}"):
            return origin
        try:
            op = urllib.parse.urlparse(origin)
            if op.scheme in ("http", "https") and (op.hostname or "").lower() in _extra_hosts():
                return origin
        except Exception:
            pass
        return ""

    def end_headers(self):
        # CORS SOLO para el propio dashboard (mismo origen exacto). Sin "*", ninguna
        # web pública puede LEER respuestas de este servidor local.
        _ao = self._allowed_origin()
        if _ao:
            self.send_header("Access-Control-Allow-Origin", _ao)
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Vary", "Origin")
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Content-Security-Policy", self._CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()")
        super().end_headers()

    def log_message(self, format, *args):
        return

    def _send_json(self, status: int, data):
        payload = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def _read_body_json(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 0 or length > MAX_BODY_BYTES:
                return None
            raw = self.rfile.read(length) if length > 0 else b"{}"
            return json.loads(raw.decode("utf-8", "ignore"))
        except Exception:
            return {}

    def _host_ok(self):
        """Anti DNS-rebinding: el Host debe ser este servidor loopback exacto."""
        host = (self.headers.get("Host") or "").strip()
        if not host:
            return False
        try:
            p = urllib.parse.urlparse("http://" + host)
            name = (p.hostname or "").lower()
            if name in ("127.0.0.1", "localhost"):
                return p.port in (None, PORT)
            if name in _extra_hosts():
                return p.port in (None, PORT, 443)
            return False
        except Exception:
            return False

    def _local_origin_ok(self):
        """Solo el PROPIO dashboard (origen exacto 127.0.0.1:PUERTO / localhost:PUERTO).

        - Origin presente: debe coincidir EXACTAMENTE (otro puerto local = otra app = 403).
        - Sin Origin pero con Referer: el origen del Referer debe ser el dashboard
          (así funcionan <img>/<audio> de /api/daily/* dentro de la página).
        - Sin Origin ni Referer (curl/herramientas locales): se permite; el Host
          ya fue validado y ese tráfico no puede originarse desde un navegador web.
        """
        allowed = {f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}"}
        origin = (self.headers.get("Origin") or "").strip().rstrip("/")
        if origin:
            if origin in allowed:
                return True
            try:
                op = urllib.parse.urlparse(origin)
                return op.scheme in ("http", "https") and (op.hostname or "").lower() in _extra_hosts()
            except Exception:
                return False
        referer = (self.headers.get("Referer") or "").strip()
        if referer:
            try:
                rp = urllib.parse.urlparse(referer)
                if f"{rp.scheme}://{rp.netloc}".lower() in allowed:
                    return True
                return rp.scheme in ("http", "https") and (rp.hostname or "").lower() in _extra_hosts()
            except Exception:
                return False
        return True

    _STATIC_EXTS = {".html", ".htm", ".css", ".js", ".jpg", ".jpeg", ".png", ".gif",
                    ".svg", ".webp", ".ico", ".woff", ".woff2", ".ttf", ".md", ".txt"}

    def _static_rel(self, raw_path):
        """Ruta estática segura: normaliza (\\ y .. incluidos), veta carpetas
        sensibles/dotfiles y SOLO sirve extensiones de presentación conocidas."""
        p = urllib.parse.unquote(raw_path or "/").replace("\\", "/")
        parts = []
        for seg in p.split("/"):
            if seg in ("", "."):
                continue
            if seg == "..":
                return None
            parts.append(seg)
        if not parts:
            return ""
        lowered = [s.lower() for s in parts]
        if any(s in ("data_nexatag", "__pycache__", ".git") for s in lowered):
            return None
        if any(s.startswith(".") for s in parts):
            return None
        name = parts[-1]
        if name.lower() == "license":
            return "/".join(parts)
        if os.path.splitext(name)[1].lower() not in self._STATIC_EXTS:
            return None
        return "/".join(parts)

    def do_OPTIONS(self):
        if not self._host_ok() or not self._allowed_origin():
            return self._send_json(403, {"error": "Origen no permitido"})
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if not self._host_ok():
            return self._send_json(403, {"error": "Host no permitido"})
        if parsed.path.startswith("/api/") and not self._local_origin_ok():
            return self._send_json(403, {"error": "Origen no permitido"})
        if parsed.path == "/api/health":
            gem_on = bool(_gemini_tts_key())
            return self._send_json(200, {"ok": True, "proxy": True, "tts": (gem_on or edge_tts is not None), "ttsEngine": ("gemini-3.8-flash-tts" if gem_on else "edge-tts"), "version": "4.0", "ts": int(time.time() * 1000)})

        if parsed.path == "/api/social":
            return self._send_json(200, get_social_bundle())

        if parsed.path == "/api/dev-activity":
            qs = urllib.parse.parse_qs(parsed.query)
            force_dev = (qs.get("force") or ["0"])[0] in ("1", "true")
            return self._send_json(200, collect_all_nexa_dev(force=force_dev))

        if parsed.path == "/api/events":
            qs = urllib.parse.parse_qs(parsed.query)
            force_ev = (qs.get("force") or ["0"])[0] in ("1", "true")
            return self._send_json(200, collect_discovered_events(force=force_ev))

        if parsed.path == "/api/ai/memory":
            return self._send_json(200, _read_json(AI_MEMORY_FILE, {}))

        # Los secretos NUNCA salen en claro hacia el navegador: van enmascarados
        # (con _set de presencia). El servidor usa los reales al actuar.
        if parsed.path == "/api/ai/keys":
            return self._send_json(200, _masked_view(_read_json(AI_KEYS_FILE, {}), SECRET_FIELDS))

        if parsed.path == "/api/wa-config":
            return self._send_json(200, _masked_view(_read_json(WA_CONFIG_FILE, {}), {"key"}))

        if parsed.path == "/api/daily-config":
            return self._send_json(200, _masked_view(_read_json(DAILY_CONFIG_FILE, {"enabled": False, "dailyTime": "20:00", "tgToken": "", "tgChatId": "", "discordWebhook": "", "oracleModel": "nvidia|nvidia/nemotron-3-ultra-550b-a55b"}), {"tgToken", "discordWebhook"}))

        if parsed.path == "/api/daily/status":
            st = _read_json(DAILY_STATUS_FILE, {})
            st["running"] = _DAILY_RUN_LOCK.locked()
            st["hasArt"] = os.path.exists(os.path.join(DAILY_DIR, "daily_art_latest.png"))
            st["hasAudio"] = os.path.exists(os.path.join(DAILY_DIR, "daily_oracle_latest.mp3"))
            return self._send_json(200, st)

        if parsed.path == "/api/daily/latest-art":
            p = os.path.join(DAILY_DIR, "daily_art_latest.png")
            if not os.path.exists(p):
                return self._send_json(404, {"error": "Sin imagen diaria aún"})
            with open(p, "rb") as fh:
                data = fh.read()
            self.send_response(200)
            self.send_header("Content-Type", "image/png")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if parsed.path == "/api/daily/latest-audio":
            p = os.path.join(DAILY_DIR, "daily_oracle_latest.mp3")
            if not os.path.exists(p):
                return self._send_json(404, {"error": "Sin audio diario aún"})
            with open(p, "rb") as fh:
                data = fh.read()
            self.send_response(200)
            self.send_header("Content-Type", "audio/mpeg")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if parsed.path == "/api/proxy":
            if not _rate_ok("proxy", 600):
                return self._send_json(429, {"error": "Demasiadas peticiones al proxy"})
            qs = urllib.parse.parse_qs(parsed.query)
            target = (qs.get("url") or [""])[0]
            tparsed = urllib.parse.urlparse(target)
            if (tparsed.scheme != "https" or tparsed.hostname not in ALLOWED_HOSTS
                    or tparsed.username or tparsed.password or tparsed.port not in (None, 443)):
                return self._send_json(403, {"error": "Host not allowed", "host": tparsed.hostname})

            status, ctype, body = fetch_cached(target)
            self.send_response(status)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        # Estáticos: whitelist de extensiones + veto de carpetas sensibles,
        # dotfiles, traversal (../ o \..\ ) y listados de directorio.
        _rel = self._static_rel(parsed.path)
        if _rel is None:
            return self._send_json(403, {"error": "Ruta protegida"})
        if _rel and os.path.isdir(os.path.join(ROOT, *_rel.split("/"))):
            return self._send_json(403, {"error": "Ruta protegida"})

        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if not self._host_ok() or not self._local_origin_ok():
            return self._send_json(403, {"error": "Origen no permitido"})
        _limits = {
            "/api/ai/analyze": 30, "/api/tts": 30, "/api/tts/polish": 30,
            "/api/daily/preview": 20, "/api/daily/run-now": 20,
            "/api/daily/detect-tg-chat": 20, "/api/alerts/test-group": 20,
            "/api/ai/keys": 120, "/api/ai/memory": 120,
            "/api/wa-config": 120, "/api/daily-config": 120,
        }
        if not _rate_ok("POST:" + parsed.path, _limits.get(parsed.path, 300)):
            return self._send_json(429, {"error": "Demasiadas peticiones"})
        try:
            _clen = int(self.headers.get("Content-Length", "0"))
        except Exception:
            _clen = 0
        if _clen < 0 or _clen > MAX_BODY_BYTES:
            # Drenar (acotado) para entregar el 413 sin RST que aborte la respuesta.
            _remain = min(max(_clen, 0), 16_000_000)
            while _remain > 0:
                _chunk = self.rfile.read(min(65536, _remain))
                if not _chunk:
                    break
                _remain -= len(_chunk)
            return self._send_json(413, {"error": "Cuerpo demasiado grande"})
        payload = self._read_body_json()
        if payload is None:
            return self._send_json(413, {"error": "Cuerpo demasiado grande"})
        if not isinstance(payload, dict):
            payload = {}

        if parsed.path == "/api/ai/memory":
            _write_json(AI_MEMORY_FILE, payload)
            return self._send_json(200, {"ok": True})

        if parsed.path == "/api/ai/keys":
            cur = _read_json(AI_KEYS_FILE, {})
            if isinstance(payload, dict):
                for k, v in payload.items():
                    if not isinstance(v, str) or not re.fullmatch(r"[a-z0-9_]{1,32}", k or ""):
                        continue
                    if k in SECRET_FIELDS and v.strip() == SECRET_MASK:
                        continue  # máscara del navegador = conservar la clave guardada
                    cur[k] = v.strip()[:1024]
            _write_json(AI_KEYS_FILE, cur)
            return self._send_json(200, {"ok": True})

        if parsed.path == "/api/ai/analyze":
            status, res = call_ai_provider(payload)
            return self._send_json(status, res)

        if parsed.path == "/api/tts/polish":
            spoken = polish_speech_script(payload.get("text", ""), payload.get("voiceKey", "oracle"))
            return self._send_json(200, {"ok": True, "text": spoken, "engine": ("gemini-3.8-flash-tts" if _gemini_tts_key() else "edge-tts")})

        if parsed.path == "/api/tts":
            eng_lock = str(payload.get("engineLock") or "").strip().lower()
            status, audio, err = get_tts_audio(payload.get("text", ""), payload.get("voiceKey", "oracle"), engine_lock=eng_lock)
            if status != 200:
                return self._send_json(status, {"error": err or "Error TTS"})
            ctype = "audio/wav" if audio.startswith(b"RIFF") else "audio/mpeg"
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("X-TTS-Engine", "gemini" if audio.startswith(b"RIFF") else "edge")
            self.send_header("Content-Length", str(len(audio)))
            self.end_headers()
            self.wfile.write(audio)
            return

        if parsed.path == "/api/wa-config":
            _write_json(WA_CONFIG_FILE, _merge_secret_cfg(_read_json(WA_CONFIG_FILE, {}), payload, {"key"}))
            return self._send_json(200, {"ok": True})

        if parsed.path == "/api/daily-config":
            _write_json(DAILY_CONFIG_FILE, _merge_secret_cfg(_read_json(DAILY_CONFIG_FILE, {}), payload, {"tgToken", "discordWebhook"}))
            return self._send_json(200, {"ok": True})

        if parsed.path == "/api/daily/preview":
            ok, res = execute_daily_routine(send_group=False, fast_preview=True)
            return self._send_json(200 if ok else 500, res)

        if parsed.path == "/api/daily/run-now":
            send_grp = bool(payload.get("sendGroup", True))
            ok, res = execute_daily_routine(send_group=send_grp, fast_preview=False)
            return self._send_json(200 if ok else 500, res)

        if parsed.path == "/api/daily/detect-tg-chat":
            ok, res = detect_telegram_group_chats(payload.get("tgToken", ""))
            return self._send_json(200 if ok else 400, res)

        if parsed.path == "/api/alerts/test-group":
            msg = str(payload.get("text") or f"✅ NexaTag conectado al chat grupal ({time.strftime('%d/%m %H:%M:%S')})")
            delivery = send_group_text(msg, force_wa=True)
            if not delivery:
                return self._send_json(400, {"error": "No hay ningún canal configurado aún (Telegram Bot, Discord o WhatsApp)."})
            return self._send_json(200, {"ok": True, "delivery": delivery})

        return self._send_json(404, {"error": "Not found"})


def main():
    t = threading.Thread(target=background_wa_watcher, daemon=True)
    t.start()
    t2 = threading.Thread(target=background_daily_scheduler, daemon=True)
    t2.start()
    t3 = threading.Thread(target=background_dev_watcher, daemon=True)
    t3.start()
    t4 = threading.Thread(target=background_events_watcher, daemon=True)
    t4.start()
    try:
        srv = ThreadingHTTPServer((BIND, PORT), NexaHandler)
    except OSError:
        sys.exit(0)
    print(f"NexaTag v4 Live Server running on http://127.0.0.1:{PORT}/index.html")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()


if __name__ == "__main__":
    main()
