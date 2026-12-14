/* NexaTag 24/7 Background Heartbeat Worker (runs unthrottled when Chrome tab is in background) */
var tickCount = 0;
postMessage({ kind: "ready", at: Date.now() });
setInterval(function () {
  tickCount++;
  postMessage({ kind: "heartbeat", tick: tickCount, at: Date.now() });
  if (tickCount % 5 === 0) postMessage({ kind: "market", at: Date.now() });
  if (tickCount % 30 === 0) postMessage({ kind: "candles", at: Date.now() });
  if (tickCount % 180 === 0) postMessage({ kind: "social", at: Date.now() });
  if (tickCount % 3600 === 0) postMessage({ kind: "dev", at: Date.now() });
}, 1000);
