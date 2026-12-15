# NexaTag Mega Dashboard

![Version](https://img.shields.io/badge/version-4.0-2456a6)
![License: MIT](https://img.shields.io/badge/license-MIT-green)
![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
![Platform](https://img.shields.io/badge/plataforma-Windows%20%7C%20Web-555555)

Panel de control en tiempo real para **$NEXA** (@NexaMoney · CoinGecko `nexacoin`) que integra mercado, liquidez, cadena, minería, desarrollo, comunidad y análisis multi-agente en una única interfaz rápida y responsive.

Los datos de mercado y cadena funcionan sin API keys. Las funciones de IA, voz y automatización son opcionales y se configuran localmente.

<p align="center">
  <img src="docs/screenshots/desktop-mercado.png" alt="NexaTag Mega Dashboard en escritorio: precio en vivo, convertidor y gráfico" width="100%">
</p>

## Índice

- [Capturas](#capturas)
- [Aspectos destacados](#aspectos-destacados)
- [Inicio rápido](#inicio-rápido)
- [Acceso para compartir](#acceso-para-compartir)
- [Funciones por categoría](#funciones-por-categoría)
- [Experiencia en escritorio y móvil](#experiencia-en-escritorio-y-móvil)
- [Arquitectura y estructura](#arquitectura-y-estructura)
- [Configuración y seguridad](#configuración-y-seguridad)
- [Verificación para desarrollo](#verificación-para-desarrollo)
- [Solución de problemas](#solución-de-problemas)
- [Fuentes de datos](#fuentes-de-datos)
- [Licencia y aviso](#licencia-y-aviso)

## Capturas

| Escritorio: Análisis de Expertos | Móvil: Mercado en vivo |
|---|---|
| <img src="docs/screenshots/desktop-indicadores.png" alt="Vista de escritorio del Análisis de Expertos con el Consejo IA" width="100%"> | <img src="docs/screenshots/mobile-mercado.png" alt="Vista móvil del mercado con barra inferior de categorías" width="100%"> |

<p align="center">
  <strong>Móvil: todas las categorías agrupadas</strong><br>
  <img src="docs/screenshots/mobile-categorias.png" alt="Hoja móvil con todas las categorías agrupadas por tema" width="360">
</p>

> En el móvil, el botón **«☰ Categorías»** es el primero de la izquierda y abre el panel completo, agrupado por tema.

## Aspectos destacados

- **Precio y gráfico en vivo:** MEXC WebSocket a 100 ms, TradingView Pro y modo propio «NexaTag Hitos & Velas» con hitos del proyecto.
- **Señales de mercado:** indicadores explosivos, radar unificado, libro de órdenes, ballenas, flujos DEX/CEX e índice de fragilidad.
- **Red Nexa completa:** explorador en vivo vía Rostrum, vaults y desbloqueos, rich list, watchlist propia, minería y emisión.
- **Análisis de Expertos:** Consejo IA de seis voces, Oráculo, matriz multi-temporalidad e historial de predicciones contrastado con el precio real.
- **Proyecto y comunidad:** actividad de GitLab, foros, noticias, YouTube y redes sociales con verificación periódica.
- **Alertas y rutina diaria:** conexión de Telegram, Discord y WhatsApp, resumen horario y rutina diaria con análisis, arte y audio.
- **Responsive:** sidebar segmentada en escritorio y barra inferior fija con hoja de categorías en móvil.
- **Privacidad local:** credenciales y memoria en `data_nexatag/`, excluida del repositorio mediante `.gitignore`.

## Inicio rápido

### Requisitos

- Windows 10/11.
- Python 3.11 o superior.
- Navegador moderno con acceso a Internet.
- Opcional: Node.js, solo para comprobaciones de sintaxis durante el desarrollo.
- Opcional: `cloudflared`, únicamente para compartir la versión completa mediante túnel.

### Opción recomendada: servidor local completo

1. Clona o descarga el repositorio.
2. Haz doble clic en `ABRIR-DASHBOARD.bat`.
3. El lanzador reinicia cualquier proceso anterior en el puerto `8765`, inicia `server.py` y abre el dashboard en `http://127.0.0.1:8765/index.html`.

El servidor escucha únicamente en `127.0.0.1`. Además de servir la interfaz, actúa como proxy local y habilita las funciones de IA, memoria, voz, tracker de desarrollo y rutina diaria.

Comprobación rápida:

```powershell
Invoke-RestMethod http://127.0.0.1:8765/api/health
```

Respuesta esperada:

```json
{"ok": true, "proxy": true, "version": "4.0"}
```

### Inicio manual

```powershell
python server.py
```

Después abre `http://127.0.0.1:8765/index.html`.

### Solo frontend

También puedes abrir `index.html` directamente. En ese modo continúan el gráfico, los WebSockets públicos y varias fuentes directas, pero no estarán disponibles el proxy local, el Consejo IA con claves propias, la memoria del servidor, la voz neural ni la rutina diaria.

## Acceso para compartir

### Enlace público fijo

- **GitHub Pages:** <https://goanarchy.github.io/NEXA-Mega-Dashboard/>
- URL estable y sin instalación para consultar la versión pública.
- Modo directo: mercado, cadena, indicadores y redes en vivo.
- Sin servidor local no incluye claves personales, memoria compartida ni rutina diaria.

### Enlace completo mediante Cloudflare Tunnel

1. Haz doble clic en `COMPARTIR-DASHBOARD.bat`.
2. Copia la URL `https://….trycloudflare.com` generada.
3. Envía el enlace únicamente a personas de confianza.

Este modo ejecuta el servidor en tu PC y conserva proxy, IA, voz, memoria y rutina diaria. La URL cambia en cada ejecución, el equipo debe permanecer encendido y no debe publicarse. Para cerrar el acceso, detén `cloudflared` o vuelve a iniciar el dashboard con `ABRIR-DASHBOARD.bat`.

## Funciones por categoría

### Mercado y señales

| Categoría | Contenido |
|---|---|
| **Mercado y gráfico** | Precio tick a tick, cambios 1 h–1 Y, capitalización, FDV, oferta, ATH/ATL, convertidor NEXA ⇄ USD con impacto sobre el libro, TradingView `MEXC:NEXAUSDT`, modo Hitos & Velas y calculadora privada de posición. |
| **Explosivos en vivo** | Termómetro de explosión temprana 0–100, seguimiento de contratos P2ST y HODL Vaults vía Rostrum WSS, y radar segundo a segundo de transferencias, swaps, anomalías, ballenas, GitLab y foro. |
| **Indicadores y Consejo IA** | **Análisis de Expertos** con Consejo IA, Oráculo, Matriz Multi-Temporalidad e historial de predicciones; debajo, suite técnica de 12 indicadores y gráfico con precio, EMA, Bollinger y SuperTrend. |

#### Análisis de Expertos

Incluye:

- Consejo IA de seis participantes con memoria histórica.
- Oráculo, con síntesis final tras las seis voces.
- Semáforos de corto, medio y largo plazo.
- Predicción a siete días y lectura por voz.
- Historial de predicciones frente al precio real, con puntuación y curva de seguimiento.

La suite técnica incluye TTM Squeeze, CVD, SuperTrend, ADX, StochRSI, RSI y divergencias, Z-Score/RVOL, OBV, MACD, Bollinger %B, ATR % y VWAP.

### Liquidez y riesgo

| Categoría | Contenido |
|---|---|
| **Libro y ballenas** | Profundidad de MEXC, calculadora de slippage, cinta de operaciones agresoras, comparador entre exchanges y flujos CEX en vivo desde wallets etiquetadas. |
| **Fragilidad** | Índice 0–100 con spread, profundidad ±2 %, rotación, días para mover el 1 % de la oferta y slippage estimado para operaciones de referencia. |

### Red Nexa

| Categoría | Contenido |
|---|---|
| **Cadena y vaults** | Altura, dificultad, hashrate y chainwork; bloques recientes, desbloqueos de HODL Vaults, rich list en vivo y watchlist propia de direcciones. |
| **Minería y emisión** | Recompensa por bloque leída del coinbase, emisión diaria, presión minera frente al volumen, hashrate/dificultad, pools recientes y eras de halving. |
| **Eventos y cuentas atrás** | Historia verificada y próximos hitos con cuenta regresiva: roadmap, desbloqueos on-chain y hallazgos de la investigación diaria del servidor. |

### Proyecto, comunidad y avisos

| Categoría | Contenido |
|---|---|
| **Redes sociales** | YouTube oficial, Google News, Foro Discourse, Telegram/Reddit públicos y sentimiento de CoinGecko/CMC. |
| **Desarrollo en vivo** | Actividad de los repositorios `nexa/*`, `wallywallet/*` y VotePeer en GitLab, con verificación horaria y alertas de nuevos commits o releases. |
| **Grupo y alertas** | Configuración centralizada de Telegram, Discord y WhatsApp; reglas de precio, resumen horario, rutina diaria y estado de fuentes. |
| **Guía paso a paso** | Wizard interactivo para familiarizarse con las principales secciones. |

## Experiencia en escritorio y móvil

### Escritorio

El panel lateral está segmentado en cinco grupos:

1. Mercado y señales.
2. Liquidez y riesgo.
3. Red Nexa.
4. Proyecto y comunidad.
5. Avisos y ayuda.

### Móvil

- Barra inferior fija y siempre visible: **Categorías · Mercado · Explosivos · Indicadores · Cadena**.
- Botón «☰ Categorías» en primer lugar, a la izquierda.
- Hoja inferior con las once categorías agrupadas, descripción breve y estado activo destacado.
- Píldora superior con la categoría actual.
- Al cambiar de categoría, la vista vuelve arriba para evitar perder el contexto.
- Enlaces directos por hash, por ejemplo `#view-cadena` o `#view-indicadores`.
- Tablas con scroll propio, formularios de una columna y objetivos táctiles ampliados.

## Arquitectura y estructura

```text
MEXC · Rostrum · CoinGecko/CMC · GitLab · Foro · RSS
                         │
              ┌──────────▼──────────┐
              │      server.py       │
              │ Proxy local · IA ·   │
              │ Memoria · TTS ·      │
              │ Watchers 24/7        │
              └──────────┬──────────┘
                         │
              ┌──────────▼──────────┐
              │    Navegador / UI    │
              │ Mercado · Cadena ·   │
              │ Análisis · Alertas   │
              └─────────────────────┘
```

```text
.
├── index.html                 Interfaz principal y todas las vistas
├── css/
│   └── styles.css             Tema visual y diseño responsive
├── js/
│   ├── app.js                 Mercado, gráficos, indicadores y Consejo IA
│   ├── livechain.js           Rostrum WSS, radar y seguimiento de contratos
│   ├── config.js              Datos verificados, contratos y enlaces oficiales
│   └── bg-worker.js           Worker para mantener activo el escaneo
├── assets/avatars/            Avatares del Consejo IA y del Oráculo
├── docs/screenshots/          Capturas utilizadas en esta documentación
├── server.py                  Servidor local, proxy, IA, TTS y tareas periódicas
├── daily_engine.py            Rutina diaria: análisis, arte y audio
├── ABRIR-DASHBOARD.bat        Lanzador local recomendado
├── COMPARTIR-DASHBOARD.bat    Lanzador del túnel de Cloudflare
├── COMPARTIR.ps1              Lógica de configuración del túnel
├── push_to_github.bat         Publicación en GitHub
└── data_nexatag/              Datos locales y credenciales (no versionado)
```

## Configuración y seguridad

- Las claves de IA y los tokens de mensajería se guardan solo en `data_nexatag/` en tu máquina.
- La carpeta `data_nexatag/` está excluida por `.gitignore`; aun así, no debe compartirse ni capturarse en imágenes.
- El servidor local escucha en `127.0.0.1:8765` y solo acepta el origen exacto autorizado para el túnel cuando se activa.
- Los secretos se muestran enmascarados en la interfaz.
- El enlace público de GitHub Pages no utiliza tu servidor ni tus credenciales.
- El enlace de Cloudflare es temporal y debe tratarse como privado.

## Verificación para desarrollo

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

### Servidor local

```powershell
Invoke-RestMethod http://127.0.0.1:8765/api/health
```

Debe responder con `"ok": true` y `"version": "4.0"`.

## Solución de problemas

| Problema | Acción recomendada |
|---|---|
| El puerto 8765 ya está en uso | Cierra el dashboard anterior o vuelve a ejecutar `ABRIR-DASHBOARD.bat`, que reinicia el servidor. |
| La página abre sin proxy | Ábrela desde `http://127.0.0.1:8765`, no como archivo local independiente. |
| El Consejo IA no responde | Configura una clave opcional en la propia interfaz y comprueba la conexión del proveedor. |
| La voz neural no suena | Revisa el estado del servidor y el endpoint `/api/health`. |
| El túnel no genera enlace | Instala `cloudflared` y vuelve a ejecutar `COMPARTIR-DASHBOARD.bat`. |
| Una categoría abre a media página | Debe volver arriba automáticamente; recarga y comprueba que estés usando la última versión. |

## Fuentes de datos

- **Mercado:** MEXC Spot/WebSocket, CoinGecko y CoinMarketCap.
- **Cadena y contratos:** Rostrum WSS y el protocolo Nexa.
- **Gráficos:** TradingView y Lightweight Charts.
- **Desarrollo:** GitLab.
- **Comunidad y noticias:** Foro Discourse, Google News, YouTube RSS, Telegram y Reddit públicos.
- **IA y voz:** proveedores opcionales configurados localmente por el usuario.

## Licencia y aviso

Distribuido bajo la licencia [MIT](LICENSE).

Esto no es asesoría financiera ni una garantía de precio. Los análisis automatizados pueden contener errores y deben contrastarse con fuentes primarias antes de tomar cualquier decisión.
