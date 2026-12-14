# Auditoría NexaTag v4 — 14-dic-2026 (resumen simple)

Verificado con lectura completa por bloques (frontend, backend, cadena/estilos/docs), sintaxis Python+JS OK, endpoints locales OK y arranque real en Edge headless.

## ✅ Lo que ya está muy bien (no tocar)

- **Mercado en vivo serio:** MEXC WS 100ms con backoff+jitter, velas con epoch anti-carreras y fallback MEXC→CoinGecko, `fetchJson` con timeout `AbortController`.
- **On-chain real:** parser de bloques Nexa con validación, montos `BigInt`, backoff Rostrum con rotación de URLs, estado con topes de memoria (velas 5000, eventos 150…).
- **Backend robusto en lo esencial:** cache con TTL por fuente y fallback a contenido ≤300s ante 429/5xx, timeouts en red y subprocesos, locks anti-duplicado (rutina diaria, GitLab), arg-list sin `shell=True`, servidor solo en `127.0.0.1`, allowlist de hosts del proxy.
- **Seguridad de render:** `esc()` sistemático en casi todo `innerHTML` con datos externos, salidas IA por `.value`, `rel="noopener"`, 0 `eval`/`Function`.
- **Datos base sanos:** 317 ids HTML sin duplicados y todos los que usa el JS existen; ATH/halving/circulante internamente consistentes; landmarks y wizard con roles ARIA correctos.

## 🔧 Mejorado en esta pasada (aplicado y probado)

1. **P0 secretos expuestos (x2):** guarda de origen en endpoints con claves/tokens y en todos los POST (una web pública ya no puede leer `ai_keys`/tokens ni disparar la rutina diaria), **y** bloqueo 403 de `/data_nexatag/*`, `/server.py` y `__pycache__` como estáticos (era el bypass del punto anterior). `.gitignore` nuevo para que `data_nexatag/` nunca se suba/comparta.
2. **P0 Worker 24/7 muerto:** `bg-worker.js` emitía `type` y `app.js` esperaba `kind`+`ready`; además el fallback por intervalos quedaba desactivado para siempre y el badge mentía. Ahora el worker emite `kind`+`ready` al arrancar, `app.js` solo marca el worker como activo al recibir `ready` (si falla, mandan los intervalos), y sobre error lo limpia. **Verificado en Edge: el badge ya dice “24/7 WORKER + SERVIDOR ACTIVO”.**
3. **Rostrum que no se colgaba “conectando”:** si el handshake RPC falla, el socket se cierra y reconecta con backoff; al caer el socket se rechazan al instante los RPCs en vuelo (sin esperar 15s); ping sin respuesta = cierre y reconexión.
4. **Datos que no se perdían por un fallo:** un header malo ya no descarta los otros 9 bloques (allSettled-equivalente); un bloque solo se marca “escaneado” tras descargar/parsear bien; `parseLockingScript` ya no aborta el bloque si un script viene truncado.
5. **Backend que ya no se rompe en silencio:** escritura JSON atómica (tmp+replace), POST con cuerpo no-objeto no tumba la conexión, vigilantes 24/7 toleran configs/alertas malformadas, la caché de GitLab no se pisa con vacío, y la rutina diaria aborta si MEXC no devuelve precio (nada de consejo sobre $0).
6. **Orden/limpieza:** fuera código muerto verificado (`buildChartMarkers`, `waSummaryText`, duplicado `height` en TradingView, `import shutil`, `prompt_base`, `.grid-3`, `@keyframes prismFloat/dotBounce`, `rostrumHttp` queda como nota), versiones unificadas a v4, `README` reescrito a la arquitectura actual, banner de “histórico” en el doc 01.
7. **Experiencia/accesibilidad:** scripts CDN con `defer` (un CDN colgado ya no congela el arranque; orden de ejecución preservado), teclear una clave IA = 1 POST guardado (debounce 600ms) en vez de uno por tecla, re-chequeo del proxy cada 60s (si el servidor arranca tarde, la UI se entera), `prefers-reduced-motion`, `:focus-visible`, contraste AA de `--mut2`, punto “sin conexión” en rojo ≠ ámbar “conectando”, labels `for=` en formularios clave, `waKey` como `password`, fuera la promesa falsa del “visor X/RSSHub” en la pestaña Social.

## 📋 Pendiente conocido (no aplicado: tocaría lógica con más riesgo, hacerlo con calma)

- Rendimiento: recomputación total de indicadores cada 1,5s (O(n·ventana), sparklines+gauge) y overlay O(eventos×velas) → versión incremental/búsqueda binaria y pausar trabajo pesado con pestaña oculta.
- El “medidor de energía” de APIs es cosmético (no bloquea llamadas) y varios botones IA no se deshabilitan al lanzarse → doble clic = cuota duplicada. Cablearlo de verdad.
- Watchdog de silencio del WS de MEXC (ping sin validar respuesta) y guardas de secuencia en depth/MTF (solo velas las tiene) para que respuestas fuera de orden no pisen datos.
- `fetch()` crudos a `/api/*` sin timeout (claves/config/dev) → pasarlos por el mismo patrón `AbortController` de `fetchJson`.
- Snapshot de cadena del 12-dic: KPIs que nunca se actualizan en vivo (txs/vaults/UTXO/QC) bajo badge “EN VIVO”, y ETAs de desbloqueo muertas en `config.js`. Mostrar sello “snapshot 12-dic” donde aplique.
- Saturación Rostrum en vivo: 2 RPC por tx sin límite de concurrencia y bloques descargados 2 veces; auto-descubrimiento de plantillas sin evicción. Limitar concurrencia y tamaño.
- Semántica tabs/labels KPI, targets táctiles <44px, tablas Cadena sin wrapper scroll en móvil, `localStorage` con claves en plano (riesgo acotado en local, pero mejor solo memoria/servidor).
- Deriva menor de docs 02 (métodos Rostrum listados vs usados, caveat de mempool, CoinEx como venue).

## 🚀 Features que un inversor de microcap ($NEXA, ~$4M mcap, vol ~$65K/día) agradecería — priorizadas

1. **Calculadora de MI posición:** NEXA que tienes, coste medio, P&L $/%, % del supply circulante, y “si vendo todo, ¿cuánto muevo el precio?” con el slippage real sobre el libro (hoy el convertidor/slippage son genéricos, no con tu tamaño). La #1 para quien ya está dentro.
2. **Track-record del Oráculo/Consejo:** puntuar las predicciones 7D guardadas contra el precio real (acierto %, por voz) y backtest simple de la señal 0–100. La memoria ya existe; falta el marcador público dentro del dashboard. Confianza = retención.
3. **Mapa de liquidez y fragilidad:** score diario (profundidad ±2%, spread, turnover vol/mcap, días para rotar el 1% del supply) con semáforo “mercado frágil/manipulable”. En microcaps delgadas esto vale más que otro indicador.
4. **Presión vendedora minera:** recompensa por bloque actual × bloques/día vs volumen comprador (5M NEX/bloque hoy) + hashrate tendencial. La pregunta PoW #1 de todo holder.
5. **Calendario de catalizadores con cuenta atrás:** una sola lista (desbloqueos HODL, hitos roadmap, halving, releases firmadas) con días restantes e impacto esperado — hoy está repartido entre gráfico, tabla de unlocks y config.
6. **Flujo hacia/desde exchanges:** etiquetar wallets CEX en la Rich List y alertar entradas/salidas grandes (señal clásica de venta/compra inminente en cadenas UTXO).
7. **Escenarios de valuación en 1 clic:** “a $10M/$50M/$100M de mcap y a ATH, el precio sería X y mi posición valdría Y” (con supply futuro por emisión). El ejercicio favorito del holder de microcap — con aviso de que es aritmética, no predicción.
8. **Fuerza relativa vs BTC** (30d, correlación/beta móvil): en qué momentos NEXA lidera al mercado y cuáles son solo arrastre de BTC.
9. **Resumen ejecutivo de 30 segundos** al abrir: precio, señal, squeeze sí/no, próximo desbloqueo, commit de hoy, ballena del día. La barra terminal ya va en esa dirección.
10. **Exportar/compartir:** informe 1-página (HTML/PDF) + CSV de velas/radar para el grupo, y PWA instalable con notificaciones aunque la pestaña esté cerrada (hoy eso depende de WhatsApp/Telegram del servidor).

## 🧪 Cómo se probó

- `node --check` en los 4 JS y compilación Python de `server.py`/`daily_engine.py`: OK.
- Simulación Node del Worker: emite `ready` al arrancar y market/candles/social/dev en su cadencia, todo con `kind`.
- Servidor reiniciado: `/api/health`, `/api/daily/status`, `/api/dev-activity`, `/index.html` → 200; orígenes externos a `/api/ai/keys` → 403; estáticos protegidos → 403.
- Edge headless real contra `127.0.0.1:8765`: carga con `defer`, badge **“24/7 WORKER + SERVIDOR ACTIVO”**, proxy y MEXC en vivo con hora actual.

## ➕ Implementado tras la auditoría (features 1–6 pedidas)

1. **Calculadora de posición** (Mercado, solo `localStorage`): tenencia, coste medio o total invertido → valor, P&L $/%, % del supply circulante, slippage de vender todo sobre el libro y valor a precio ATH.
2. **Track-record del Consejo** (Indicadores): gráfico ECharts con precio real diario (línea dorada) + línea punteada por voz (entrada → objetivo 7D), tabla de puntuación por predicción (dirección/error % al vencer) y badge de acierto. Parser de objetivos probado con los textos reales de la memoria (incl. números en palabras ES).
3. **Pestaña 🧪 Fragilidad & Liquidez**: gauge 0–100 con spread, profundidad ±2%, turnover, días para rotar 1% del supply y slippages, con razones puntuadas y lectura de tamaño seguro. Tag en la sidebar.
4. **Pestaña ⛏️ Minería & Emisión**: recompensa leída del coinbase del último bloque vía Rostrum, bloques/día observados, emisión diaria NEX/USD, presión minera vs volumen, hashrate/dificultad, pools recientes (tabla + barras), desbloqueos HODL con cuenta atrás y tabla de eras/halving.
5. **Pestaña 📅 Eventos & C. Atrás**: histórico verificado (15), futuros con cuenta atrás en vivo cada segundo (roadmap etiquetado como estimación + desbloqueos on-chain) e **investigación diaria automática** en el servidor (`/api/events`, hilo 24 h + botón “Investigar ahora”): escanea Foro, GitLab milestones, Google News y YouTube y solo guarda fechas futuras explícitas con enlace.
6. **Flujos CEX** (Libro & Ballenas): saldo vivo de direcciones etiquetadas como exchanges, Δ sesión y Δ ~1h por muestreo de 60 s, con alerta (toast + señal) si mueven ≥ $1,000 o ≥ 0.5%.

Verificado con clics reales en Edge (DevTools): gráfico de predicciones dibuja, gauge de fragilidad 57/100 “DELICADO”, minería en vivo (#1.212.195, recompensa 5M, emisión ≈4.29B NEX/día), eventos con cuenta atrás, calculadora con P&L y slippage correctos.

## 🔒 Endurecimiento de seguridad — segunda pasada (14-dic-2026)

Objetivo: que nadie pueda robar información (claves IA, tokens Telegram/Discord/WhatsApp, memoria) ni usar tu máquina como proxy, sin romper ninguna función. Todo verificado con batería de 34 pruebas HTTP + clics reales en Edge (0 violaciones CSP, 0 errores JS).

**Servidor (`server.py`)**
1. **CORS cerrado:** fuera `Access-Control-Allow-Origin: *`. Solo se responde con CORS al origen exacto del propio dashboard (`127.0.0.1:8765` / `localhost:8765`). Una web pública ya no puede *leer* ninguna respuesta del servidor local.
2. **Origen exacto en toda `/api/*`:** antes bastaba ser "cualquier puerto localhost"; ahora Origin/Referer deben coincidir con el puerto del dashboard (otra app local en otro puerto = 403). `OPTIONS` restringido igual.
3. **Anti DNS-rebinding:** el header `Host` debe ser `127.0.0.1:8765`/`localhost:8765` en TODA petición (GET/POST/OPTIONS). Un dominio malicioso que reapunte a 127.0.0.1 recibe 403.
4. **Secretos enmascarados:** `GET /api/ai/keys`, `/api/wa-config` y `/api/daily-config` ya no devuelven valores reales: devuelven máscara + mapa `_set` de presencia. El servidor sigue usando las claves guardadas al actuar (fallback), así que el Consejo/Oráculo/TTS funcionan igual. Un POST con la máscara conserva el secreto (nunca lo sobrescribe con `•••`); cadena vacía = borrar a propósito.
5. **Estáticos por whitelist:** solo se sirven extensiones de presentación (html/css/js/img/fuentes/md/txt) y `LICENSE`. Vetados: `data_nexatag/` (también con `\` o `%5c`), `.git/`, dotfiles, `__pycache__`, traversal `../`, `.py/.bat/.json` sueltos y listados de directorio — todos 403.
6. **Proxy anti-SSRF completo:** además del host https permitido, se rechazan userinfo (`host@evil`) y puertos ≠443; los redirects solo pueden saltar entre hosts permitidos (nada de redirects a IPs internas/metadata); respuestas acotadas a 2 MB.
7. **Descargas acotadas en todo el backend:** IA 4 MB, TTS 16 MB, GitLab/Telegram/proxy 2 MB, SSE 1 MB (antes `resp.read()` sin límite = DoS de RAM).
8. **`baseUrl` personal vetado:** OpenAI-compatible solo HTTPS público (bloqueados loopback, LAN `*.local/.lan/.home`, IPs privadas/link-local/reservadas como 169.254.169.254); Ollama solo loopback. Webhook de Discord solo `discord.com|discordapp.com/api/webhooks/...`; token de Telegram con formato validado antes de ir en la URL.
9. **Límites de abuso:** POST ≤ 2 MB (413, con drenaje limpio), rate-limit por endpoint (proxy 600/min; IA/TTS 30/min; rutina diaria y envíos 20/min; escrituras de config 120/min; resto POST 300/min → 429).
10. **Cabeceras:** CSP estricta (header + meta para modo `file://`), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` sin cámara/micro/geo/pagos, `Cache-Control: no-store` (ya estaba). Errores del proxy/IA sin filtrar claves ni URLs internas.

**Frontend (`js/app.js`, `js/livechain.js`, `index.html`)**
11. **`safeUrl()` en todo enlace con datos remotos** (tickers, foro, noticias, GitLab, tokens on-chain, eventos descubiertos…): solo `http/https`; un `javascript:` remoto ya no puede ejecutarse al hacer clic.
12. **Claves fuera de `localStorage` en modo servidor:** la copia espejo se elimina al sincronizar; el navegador solo conoce la *presencia* (`_set`). Los inputs quedan vacíos con aviso "guardada en el servidor ✓". En modo `file://` (sin servidor) se mantiene la persistencia local como único almacén.
13. **Inputs de secretos** con `type=password` + `autocomplete="off"` (ya estaban enmascarados).
14. **Cero handlers inline** (el `onerror` de noticias y el `onsubmit` del formulario de plantillas pasaron a listeners): la CSP de scripts es `'self'` + CDNs conocidos, sin `'unsafe-inline'` ni `'unsafe-eval'`.

**Riesgo residual (honesto):** un proceso malicioso ya corriendo *como tu usuario de Windows* podría leer `data_nexatag/*.json` directamente — ningún software local puede evitar eso sin cifrado con clave externa (que rompería el uso normal). Defensas razonables: disco cifrado (BitLocker), no compartir la carpeta, y rotar el token de GitHub que se mostró en una sesión anterior (GitHub → Settings → Developer settings → Personal access tokens).

## 📱 Optimización móvil — 14-dic-2026 (probada en Pixel 9 Pro XL por ADB)

- **Menú compacto:** el sidebar pasa a fila deslizable de 1 línea (≤680 px) con la pestaña activa centrada automáticamente (`scrollIntoView` guardado por `innerWidth`); la barra de estados también queda en 1 fila deslizable y fija arriba al hacer scroll.
- **Adiós desbordamiento horizontal:** rejillas con `minmax(0,1fr)` + `min-width:0` en hijos y `overflow-x:clip` en la página. Antes, las tarjetas del Consejo IA se cortaban por la derecha en el teléfono.
- **Tablas con scroll propio** (nunca de la página), formularios a 1 columna, gráficos más bajos en móvil, botones de 40–44 px, inputs a 16 px (sin zoom al enfocar) y `env(safe-area-inset-*)` para móviles con notch/agujero de cámara.
- **Sin tocar escritorio:** todo vive en media queries (`≤680px`, `≤480px`, paisaje bajo) + metas `viewport-fit=cover`/`theme-color`. Regresión en Edge (escritorio) sin cambios.
- **Verificación real por ADB** en un Pixel 9 Pro XL en la red local: captura XML/capturas en Mercado, gráfico Hitos, Explosivos (tabla de contratos), Indicadores & Consejo IA (tarjetas, semáforos y predicciones) y Eventos (cuenta atrás y tablas); también en horizontal. Sin cortes ni scroll horizontal.
