# $NEXA Mega Dashboard

**NexaTag · Master Dashboard (v4)** para **$NEXA** (@NexaMoney, CoinGecko `nexacoin`), 100% gratis, sin tarjeta ni API keys para datos de mercado/cadena. Las claves IA son opcionales y solo se usan en tu máquina.

## Cómo abrirlo

- **Doble clic en `ABRIR-DASHBOARD.bat`** (recomendado): inicia `server.py` en `http://127.0.0.1:8765` (solo escucha en `127.0.0.1`), que sirve el dashboard y actúa como **proxy local anti-CORS** (MEXC, CoinGecko/CMC, Foro, GitLab, RSS sociales), memoria IA, TTS y vigilantes en segundo plano.
- O abre `index.html` directamente: funciona con TradingView, WebSockets de MEXC 100ms, Rostrum WSS y CoinGecko/GitLab, pero **sin** proxy, Consejo IA vía servidor, resumen horario ni voz neural.
- **En el teléfono se adapta solo** (móvil/tablet, vertical y horizontal): menú de pestañas deslizable en una fila, barra de estados compacta, tablas con scroll propio, formularios a una columna y botones táctiles grandes. Verificado en un Pixel 9 Pro XL (ADB). En escritorio no cambia nada.

## Acceso gratis para ti y otra persona (sin tarjeta)

Dos enlaces, ambos gratuitos y sin registrar tarjeta:

1. **Enlace fijo público (GitHub Pages):** https://goanarchy.github.io/NEXA-Mega-Dashboard/
   - Siempre el mismo enlace; tu primo entra desde el móvil/PC sin instalar nada.
   - Es la versión pública (modo directo): mercado, cadena, indicadores y redes en vivo. Sin servidor = sin Consejo IA con tus claves, sin rutina diaria y sin memoria compartida.
2. **Enlace completo con tu servidor (Cloudflare Tunnel, gratis):** doble clic en **`COMPARTIR-DASHBOARD.bat`**.
   - Reinicia tu servidor local, levanta un túnel seguro (HTTPS) hacia tu PC y te enseña el enlace (`https://….trycloudflare.com`) listo para copiar y enviar a tu primo.
   - Con este enlace sí funcionan proxy, Consejo IA, voz, memoria y rutina diaria (todo corre en **tu** PC, que debe estar encendido).
   - El host del túnel queda automáticamente en `data_nexatag/remote_allowlist.txt`; el servidor solo acepta ese origen exacto (los secretos siguen enmascarados).
   - ⚠️ El enlace del túnel **cambia cada vez** que ejecutas el lanzador y cualquiera con el enlace puede entrar: compártelo **solo con personas de confianza** y no lo publiques. Para cortar el acceso, cierra `cloudflared` o vuelve a abrir con `ABRIR-DASHBOARD.bat`.
   - Requisito: `cloudflared` instalado (gratis, sin tarjeta): https://developers.cloudflare.com/cloudflared/get-started/ — sin él, usa siempre el enlace fijo de GitHub Pages.

> ⚠️ **Seguridad:** `data_nexatag/` guarda tus claves IA (`ai_keys.json`), tokens de Telegram/Discord/WhatsApp y memoria. Está en `.gitignore`: **nunca compartas esa carpeta ni subas capturas con esos valores**. El servidor solo acepta endpoints con secretos/POST desde el propio dashboard local (o desde el host exacto del túnel cuando lo activas con `COMPARTIR-DASHBOARD.bat`).

## Pestañas (en orden de uso)

1. **📊 Mercado & Gráfico:** precio tick-by-tick MEXC WS 100ms, cambios 1h–1Y, Market Cap/FDV/Supply/ATH-ATL, convertidor NEXA ⇄ USD con slippage sobre el libro, gráfico TradingView `MEXC:NEXAUSDT` o modo NexaTag Hitos & Velas (Lightweight Charts, 10 decimales, marcadores de hitos), señal compuesta 0–100.
2. **🔥 INDICADORES EXPLOSIVOS:** termómetro de explosión temprana 0–100, track de contratos P2ST/HODL Vaults en vivo (semáforo 🚦 vía Rostrum WSS) y radar segundo a segundo unificado (transferencias, contratos, swaps OTC/tokens, anomalías de mercado, ballenas/vaults, GitLab/Foro) con filtros.
3. **📈 Indicadores & Voces IA:** matriz MTF 5m–1W, 12 indicadores locales (TTM Squeeze, CVD, SuperTrend, ADX, StochRSI, RSI + divergencias, Z-Score/RVOL, OBV, MACD, Bollinger %B, ATR%, VWAP), el **Consejo IA** (6 miembros con memoria + Aurelio Rex, El Oráculo, solo tras los 6) con semáforos corto/medio/largo, predicción 7D y voz natural, **track-record visual** de cada voz vs el precio real (gráfico de líneas + puntuación a 7 días) y, en Mercado, tu **calculadora de posición** privada (solo localStorage).
4. **📖 Libro, Ballenas & DEX/CEX:** profundidad MEXC, calculadora de slippage ($100/$500/$1,000), cinta de agresores 100ms, comparador entre exchanges y **flujos CEX** en vivo (saldos Rostrum de wallets etiquetadas, Δ sesión/1h, alerta ≥$1,000 o ≥0.5%).
5. **🧪 Fragilidad & Liquidez** (pestaña propia): índice 0–100 (spread, profundidad ±2%, turnover, días para rotar 1% del supply, slippage $1,000) con gauge y lectura de tamaño seguro.
6. **⛓️ Cadena, Vaults & Explorer:** altura/dificultad/hashrate/chainwork desde `bits`, bloques, desbloqueos HODL Vault, Rich List y tokens nativos.
7. **⛏️ Minería & Emisión:** recompensa por bloque leída del coinbase on-chain, emisión diaria en NEX/USD, presión minera vs volumen 24h, hashrate/dificultad, pools recientes y eras de halving.
8. **📅 Eventos & C. Atrás:** histórico verificado + futuros con cuenta atrás en vivo (roadmap, desbloqueos on-chain y hallazgos de la **investigación diaria automática** del servidor vía `/api/events`: Foro, GitLab milestones, Google News, YouTube — solo fechas futuras reales con enlace).
9. **🌐 REDES SOCIALES:** YouTube oficial, Google News, Foro Discourse, Telegram/Reddit públicos y sentimiento CoinGecko/CMC vía `/api/social`.
10. **🛠️ Desarrollo en Vivo:** todos los repos `nexa/*`, `wallywallet/*` y VotePeer en GitLab, verificación horaria con alertas (fecha, autor, cambio, commit).
11. **💬 Grupo & Alertas:** único panel para conectar Telegram/Discord/WhatsApp, reglas de precio, resumen horario, rutina diaria (Consejo → Oráculo → arte PNG → audio MP3 → grupo) y estado de fuentes.

## Archivos

```
server.py               servidor local (stdlib, 0 deps core) + proxy anti-CORS,
                        IA multi-proveedor, TTS Edge/Gemini, watcher 24/7 y GitLab tracker
daily_engine.py         rutina diaria: paquete de datos en vivo, Consejo, Oráculo, arte y guion hablado
ABRIR-DASHBOARD.bat     lanzador de un clic (reinicia el servidor en el puerto 8765)
COMPARTIR-DASHBOARD.bat lanzador gratis para compartir con otra persona (túnel Cloudflare, sin tarjeta)
COMPARTIR.ps1           lógica del lanzador anterior (actualiza data_nexatag/remote_allowlist.txt y enlace-actual.txt)
index.html              interfaz por pestañas con guía "¿Cómo se usa?" en cada módulo
css/styles.css          tema oscuro/dorado
js/config.js            semillas verificadas (12-dic-2026), catálogo de contratos y enlaces oficiales
js/livechain.js         motor Rostrum WSS + radar unificado + track de contratos
js/app.js               TradingView + Lightweight Hitos + MEXC WS 100ms + indicadores/MTF + Consejo IA
js/bg-worker.js         Web Worker para mantener vivo el escaneo en segundo plano
data_nexatag/           datos LOCALES (claves, memoria, cachés) — ver .gitignore, no compartir
```

## Verificación rápida

- `python -m py_compile server.py daily_engine.py` y `node --check js/app.js js/livechain.js js/config.js`
- Con el servidor abierto: `http://127.0.0.1:8765/api/health` debe responder `{"ok": true, ... "version": "4.0"}`

Esto no es asesoría financiera.
