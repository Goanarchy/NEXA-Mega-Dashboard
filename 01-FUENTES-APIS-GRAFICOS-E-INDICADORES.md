# Mega Dashboard — Fuentes gratuitas sin tarjeta (verificado 12-dic-2026)

> ⚠️ **Documento histórico de investigación**, previo al dashboard actual. Sus recomendaciones genéricas (Kraken, Open-Meteo, Vite+TypeScript…) **no** describen el código vigente. La arquitectura real ($NEXA: MEXC/CoinGecko/Rostrum/GitLab/Foro, vanilla + `server.py`) está en `02-NEXA-TODAS-LAS-FUENTES.md` y `README.md`.

> Verificado contra documentación/precios oficiales y, donde aplica, probando el endpoint en vivo.
> La búsqueda web automatizada falló (HTTP 402), por eso todo lo de abajo viene de la fuente oficial.

## TL;DR — recomendación para construir

**Día 1, cero fricción (sin pedir ninguna key):**

| Necesidad | Fuente recomendada | Key | Por qué |
|---|---|---|---|
| Velas cripto en vivo | **Kraken Public API** (OHLC) | ❌ No | Probado en vivo, sin registro |
| Clima | **Open-Meteo** | ❌ No (uso no comercial) | Probado en vivo (Bogotá) |
| Macro / países | **World Bank API** | ❌ No | Probado en vivo (PIB Colombia) |
| Acciones diario (EOD) | **Stooq CSV** | ❌ No | CSV diario gratis, ideal respaldo |
| Divisas vs EUR | **Frankfurter (BCE)** | ❌ No | Tasas de referencia BCE, v2 vigente |
| Gráficos | **Lightweight Charts + ECharts** | ❌ Librerías libres | Apache 2.0, ver abajo |

**Después, cuando quieras tiempo real de acciones/forex (key gratis por email, sin tarjeta):**
Twelve Data Basic → FRED (macro USA) → CoinGecko Demo (cripto agregada).

---

## 1. Librerías de gráficos (100% gratis, directo en el front)

| Librería | Licencia | Ideal para | Nota |
|---|---|---|---|
| **TradingView Lightweight Charts** ⭐ | Apache 2.0 | **Gráfico principal de velas** | ~35 KB, streaming en vivo sin recargar, usado por Coinbase/Investing/Binance. Tú le das las velas `{time, open, high, low, close, volume}` |
| **Apache ECharts** ⭐ | Apache 2.0 | **Resto del dashboard** | 20+ tipos: barras, líneas, pie, heatmap, gauge, mapas, scatter. Rendimiento progresivo para millones de puntos |
| **Chart.js** | MIT (libre) | Gráficos simples en tarjetas | Muy fácil, animaciones lindas, menos potente para series financieras grandes |
| **ApexCharts** | Revisar licencia de la versión (tiene planes comerciales) | Prototipos rápidos y bonitos | Fácil y moderno (React/Vue/vanilla), pero su web actual habla de licencias community/comerciales: verifica antes de uso comercial |

**Decisión sugerida:** Lightweight Charts para velas + ECharts para todo lo demás (sparkline, gauges, distribución, comparativas).

Alternativa cero-código: **widgets embebidos de TradingView** (`tradingview.com/widget`) — pegas un iframe y tienes gráfico profesional sin API ni backend, a cambio de atribución/branding.

---

## 2. APIs con key GRATIS y SIN tarjeta (verificadas)

### Twelve Data — la mejor para acciones/forex/cripto en tiempo real
- Plan **Basic $0**: **8 créditos/min, 800 créditos/día**.
- Tiempo real: acciones US y ETFs, forex y cripto. **100+ indicadores técnicos** del lado del servidor.
- Ojo: 1 endpoint de fundamentales puede costar 100 créditos/símbolo; `time_series` cuesta 1/símbolo. Presupuesta antes de llamar.
- Licencia Basic: uso personal/interno, **no comercial**. Si algún día muestras los datos a público/clientes necesitas plan Business.
- Docs/precios: https://twelvedata.com/pricing · https://twelvedata.com/docs

### CoinGecko — cripto agregada ampliamente
- Plan **Demo $0, “No credit card required”** (explícito en su pricing): **10.000 créditos/mes, 100/min**, 65+ endpoints, datos desde ~60 s de frescura, atribución requerida.
- También mencionan una **Keyless Public API** para prototipar al instante.
- 1 llamada = 1 crédito (flat). Ideal: top por capitalización, market_chart, trending.
- https://www.coingecko.com/en/api/pricing

### FRED (Reserva Federal de San Luis) — macro USA de referencia
- Key gratis pidiendo cuenta (email), sin tarjeta. Toda llamada requiere key.
- Series típicas para un dashboard: `DGS10` (bono 10Y), `CPIAUCSL` (IPC), `UNRATE` (desempleo), `FEDFUNDS` (tasa), `VIXCLS` (VIX), `SP500`.
- https://fred.stlouisfed.org/docs/api/fred · keys: https://fredaccount.stlouisfed.org/apikeys

### Alpha Vantage — útil pero con cuota muy baja hoy
- Plan gratis estándar: **25 peticiones/día** (verificado en su página premium). Muchos endpoints intraday/tiempo real ahora están marcados premium.
- A cambio: 50+ indicadores técnicos propios (`RSI`, `MACD`, `BBANDS`…), fundamentales, noticias/sentimiento, commodities, macro.
- Úsala como fuente secundaria/backup de indicadores, no como principal por la cuota diaria.
- https://www.alphavantage.co/documentation/ · https://www.alphavantage.co/premium/

### Finnhub
- Página de pricing no respondió en esta revisión. Existe plan gratis histórico con límites, pero **no verificado aquí**: confirma cuota y si pide tarjeta antes de adoptarla. https://finnhub.io/pricing

---

## 3. APIs directas SIN key (probadas en vivo cuando se indica ✅)

| Fuente | Endpoint de ejemplo | Qué da | Estado |
|---|---|---|---|
| **Kraken Public** ✅ | `https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=1440` | Velas OHLCV cripto (1m→1día) | Probado: respondió sin key |
| **Open-Meteo** ✅ | `https://api.open-meteo.com/v1/forecast?latitude=4.7108&longitude=-74.0721&current=temperature_2m&hourly=temperature_2m&timezone=auto` | Clima actual + pronóstico 16 días, histórico, aire, marine | Probado (Bogotá). Key solo para uso comercial |
| **World Bank** ✅ | `https://api.worldbank.org/v2/country/COL/indicator/NY.GDP.MKTP.CD?format=json&per_page=3` | PIB, población, inflación y miles de series por país | Probado (Colombia) |
| **Binance Spot (market data)** ⚠️ | `https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=3` | Velas cripto excelentes, sin key | Desde este entorno devolvió **451 (geo-restringido)**. En Colombia suele funcionar; en US/UE puede bloquear. Ten siempre fallback (Kraken) |
| **Stooq** | `https://stooq.com/q/d/l/?s=aapl.us&i=d` (CSV) | Histórico diario de acciones, índices, forex | Sin key, EOD (no tiempo real) |
| **Frankfurter** | Docs v2: https://frankfurter.dev (v1 congelada) | Tasas BCE vs ~30 divisas | Sin key. Ojo: la canasta BCE **no incluye COP**; para USD/COP usa Twelve Data, BanRep (TRM) o un conversor en backend |
| **Yahoo Finance (no oficial)** ⚠️ | `query1.finance.yahoo.com/v8/finance/chart/AAPL` | Casi todo, sin key | No oficial: CORS/inestabilidad y riesgo ToS. Solo prototipo vía backend, nunca como única fuente |

RSS para noticias (sin key, robusto) es mejor primera opción que una API de noticias con cuota minúscula.

---

## 4. Indicadores: calcúlalos tú, no gastes cuota de API

Pedírselos a Twelve Data/Alpha Vantage consume créditos. Con las velas ya descargadas puedes calcular en el navegador:

- **JS:** paquete `technicalindicators` (npm) o implementar SMA/EMA/RSI/MACD/ATR/Bollinger (≈50 líneas, sin dependencias).
- **Python (si hay backend):** `pandas-ta` / `TA-Lib`.
- Reserva los indicadores “de servidor” de la API solo para validación puntual.

Puente recomendado: una sola función `toCandles(data)` que normalice cualquier fuente al formato de Lightweight Charts: `{ time (epoch s), open, high, low, close, volume }`.

---

## 5. Arquitectura propuesta para Mega Dashboard (0 USD)

```
Vite + TypeScript (vanilla o React)
├─ Lightweight Charts ........ gráfico principal de velas (streaming)
├─ Apache ECharts ............ tarjetas, gauges, mini-gráficos
├─ Capa de datos (cache en memoria/localStorage)
│   ├─ Cripto:  Kraken (sin key) → CoinGecko Demo → Twelve Data
│   ├─ Acciones: Twelve Data Basic (800/día) → Stooq EOD (respaldo)
│   ├─ Forex:   Twelve Data (USD/COP…) / Frankfurter-BCE
│   ├─ Macro:   FRED (key gratis) + World Bank (sin key)
│   └─ Clima:   Open-Meteo (sin key)
└─ (Opcional) mini-backend Node/Python para ocultar keys y cachear
```

**Presupuesto Twelve Data (800/día):** refresca cotizaciones cada 60 s solo para la lista visible, velas de 15 min–1 h con cache, y batch (`time_series` de varios símbolos = 1 crédito por símbolo). Nunca polling de 1 s contra el plan gratis.

Seguridad: las keys **nunca** en el front público; si el dashboard se publica, pon un proxy simple que las inyecte.

---

## 6. Orden de adopción sugerido

1. **MVP sin keys:** Kraken + Open-Meteo + World Bank + Stooq + Frankfurter + Lightweight Charts/ECharts.
2. **Registra gratis (email, sin tarjeta):** Twelve Data y FRED; CoinGecko Demo para cripto agregada.
3. Alpha Vantage solo como respaldo de indicadores/fundamentales (25/día).
4. Mide el uso diario antes de añadir más widgets en vivo.

## Fuentes oficiales consultadas
- Twelve Data pricing — https://twelvedata.com/pricing
- CoinGecko API pricing (Demo sin tarjeta) — https://www.coingecko.com/en/api/pricing
- Alpha Vantage (25/día gratis; premium) — https://www.alphavantage.co/documentation/ · https://www.alphavantage.co/premium/
- FRED API y keys — https://fred.stlouisfed.org/docs/api/fred · https://fred.stlouisfed.org/docs/api/api_key.html
- Lightweight Charts (Apache 2.0) — https://www.tradingview.com/lightweight-charts/
- Apache ECharts — https://echarts.apache.org/en/index.html
- Chart.js — https://www.chartjs.org/ · ApexCharts — https://apexcharts.com/
- Open-Meteo docs — https://open-meteo.com/en/docs
- Frankfurter API root (v1 frozen / v2 current) — https://api.frankfurter.app/
