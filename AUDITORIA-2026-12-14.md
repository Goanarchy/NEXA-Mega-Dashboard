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
