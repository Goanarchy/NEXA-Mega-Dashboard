/* NexaTag · Motor On-Chain en Vivo vía Rostrum WSS (electrum.nexa.org:20004)
   - Tabla en movimiento segundo a segundo con TODAS las transferencias y movimientos de la red
   - Track de contratos importantes + auto-descubrimiento P2ST en vivo + semáforo
   - Dificultad, Hashrate estimado y Chainwork calculados en vivo desde cada cabecera */
(function(){
"use strict";
var CFG = window.NEXA_CONFIG || {};
var $ = function(id){ return document.getElementById(id); };
var esc = function(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); };
function safeUrl(u){ try{ var x=new URL(String(u==null?"":u), window.location.href); return (x.protocol==="http:"||x.protocol==="https:") ? x.href : "#"; }catch(e){ return "#"; } }
var SAT = 100;
var EXPLORER = CFG.explorer || "https://explorer.nexa.org";

function fmtInt(v){ return Number(v||0).toLocaleString("en-US"); }
function fmtNexa(sat){
  var v = Number(sat)/SAT;
  if(!isFinite(v)) return "—";
  if(Math.abs(v)>=1e9) return (v/1e9).toFixed(2)+"B";
  if(Math.abs(v)>=1e6) return (v/1e6).toFixed(2)+"M";
  if(Math.abs(v)>=1e5) return (v/1e3).toFixed(1)+"K";
  return v.toLocaleString("en-US",{maximumFractionDigits:2});
}
function fmtTime(ts){ var d=new Date(ts); function p(n){return (n<10?"0":"")+n;} return p(d.getUTCHours())+":"+p(d.getUTCMinutes())+":"+p(d.getUTCSeconds()); }
function fmtDateTime(ts){
  var d=new Date(ts);
  if(isNaN(d.getTime())) return "—";
  var m=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  function p(n){return (n<10?"0":"")+n;}
  return d.getDate()+" "+m[d.getMonth()]+" · "+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds());
}
function fmtAgo(ts){
  var s = Math.max(0, Math.round((Date.now()-ts)/1000));
  if(s<60) return "hace "+s+"s";
  var m = Math.floor(s/60); if(m<60) return "hace "+m+"m";
  var h = Math.floor(m/60); if(h<48) return "hace "+h+"h";
  return "hace "+Math.floor(h/24)+"d";
}
function shortHash(h){ h=String(h||""); return h.length>14 ? h.slice(0,8)+"…"+h.slice(-4) : h; }
function fmtUsdVal(n){
  if(!isFinite(n)||n<=0) return "0.00";
  if(n>=1e9) return (n/1e9).toFixed(2)+"B";
  if(n>=1e6) return (n/1e6).toFixed(2)+"M";
  if(n>=1e3) return (n/1e3).toFixed(1)+"K";
  return n.toFixed(n<1?4:2);
}

/* ============ PoW en vivo ============ */
function bitsToDifficulty(bits){
  if(!bits || isNaN(bits)) return null;
  var exp = (bits >>> 24) & 0xff;
  var mant = bits & 0x00ffffff;
  if(!mant) return null;
  return (0x00ffff / mant) * Math.pow(2, 8 * (0x1d - exp));
}
function fmtHashrate(hps){
  if(!hps || !isFinite(hps)) return "—";
  if(hps>=1e15) return (hps/1e15).toFixed(2)+" PH/s";
  if(hps>=1e12) return (hps/1e12).toFixed(2)+" TH/s";
  if(hps>=1e9) return (hps/1e9).toFixed(2)+" GH/s";
  return (hps/1e6).toFixed(1)+" MH/s";
}
function fmtChainwork(hex){
  try{
    if(!hex) return null;
    var cw = BigInt("0x"+String(hex).replace(/^0x/,""));
    var e18 = Number(cw / 1000000000000000n) / 1000;
    return e18.toFixed(2)+"×10¹⁸";
  }catch(e){ return null; }
}

/* ============ parser Nexa ============ */
function hexToBytes(hex){ var out=new Uint8Array(hex.length/2); for(var i=0;i<out.length;i++) out[i]=parseInt(hex.substr(i*2,2),16); return out; }
function bytesToHex(b, a, c){ var s=""; for(var i=a;i<a+c;i++){ var h=b[i].toString(16); s+=(h.length<2?"0":"")+h; } return s; }
function readVarint(b, o){
  var f=b[o];
  if(f<0xfd) return [f, o+1];
  if(f===0xfd) return [b[o+1] | (b[o+2]<<8), o+3];
  if(f===0xfe) return [(b[o+1] | (b[o+2]<<8) | (b[o+3]<<16) | (b[o+4]<<24))>>>0, o+5];
  var lo=(b[o+1] | (b[o+2]<<8) | (b[o+3]<<16) | (b[o+4]<<24))>>>0;
  var hi=(b[o+5] | (b[o+6]<<8) | (b[o+7]<<16) | (b[o+8]<<24))>>>0;
  return [lo + hi*4294967296, o+9];
}
function leNum(b, o, len){ var v=0n; for(var i=len-1;i>=0;i--) v=(v<<8n) | BigInt(b[o+i]); return v; }
function parseLockingScript(hex){
  var r = {group:false, groupId:null, groupAmt:null, tplKind:"?", tplHash:null, hidden:null, visible:""};
  var b; try{ b=hexToBytes(hex); }catch(e){ return r; }
  if(!b.length) return r;
  try {
  var i=0;
  if(b[0]===0x00){ i=1; }
  else if(b[0]===0x14 || b[0]===0x20){
    var gl=b[0]; r.group=true; r.groupId=bytesToHex(b,1,gl); i=1+gl;
    var p=b[i];
    if(p===2||p===4||p===8){ r.groupAmt = leNum(b, i+1, p).toString(); i+=1+p; }
  } else if(b[0]===0x40){
    r.group=true; r.groupId=bytesToHex(b,1,Math.min(32,b.length-1)); i=1+64;
  } else { return r; }
  if(i>=b.length) return r;
  if(b[i]===0x51){ r.tplKind="w1"; i++; }
  else if(b[i]===0x14){ r.tplKind="custom"; r.tplHash=bytesToHex(b,i+1,20); i+=21; }
  else if(b[i]===0x20){ r.tplKind="custom"; r.tplHash=bytesToHex(b,i+1,32); i+=33; }
  else return r;
  if(i<b.length){
    if(b[i]===0x00){ i++; }
    else if(b[i]===0x14){ r.hidden=bytesToHex(b,i+1,20); i+=21; }
    else if(b[i]===0x20){ r.hidden=bytesToHex(b,i+1,32); i+=33; }
  }
  if(i<b.length) r.visible=bytesToHex(b,i,b.length-i);
  }catch(e){ /* script truncado o malformado: se devuelve lo parseado hasta el fallo */ }
  return r;
}
function classifyLegacy(hex){
  if(hex.indexOf("6a")===0) return "opreturn";
  if(hex.indexOf("76a914")===0 && hex.slice(-4)==="88ac") return "p2pkh";
  if(hex.charAt(0)==="4" && hex.slice(-2)==="ac") return "p2pk";
  if(/^5[123]/.test(hex)) return "multisig";
  return "script";
}
function parseTx(b, off){
  var start=off, version=b[off++], r, i;
  r=readVarint(b,off); var nin=r[0]; off=r[1];
  var ins=[];
  for(i=0;i<nin;i++){
    var type=b[off++], outpoint=bytesToHex(b,off,32); off+=32;
    r=readVarint(b,off); off=r[1];
    var script=bytesToHex(b,off,r[0]); off+=r[0];
    var seq=b[off]|(b[off+1]<<8)|(b[off+2]<<16)|(b[off+3]<<24); off+=4;
    var amt=leNum(b,off,8); off+=8;
    ins.push({type:type, outpoint:outpoint, script:script, seq:seq>>>0, amount:amt});
  }
  r=readVarint(b,off); var nout=r[0]; off=r[1];
  var outs=[];
  for(i=0;i<nout;i++){
    var otype=b[off++], val=leNum(b,off,8); off+=8;
    r=readVarint(b,off); off=r[1];
    var oscript=bytesToHex(b,off,r[0]); off+=r[0];
    outs.push({type:otype, value:val, script:oscript});
  }
  var lock=b[off]|(b[off+1]<<8)|(b[off+2]<<16)|(b[off+3]<<24); off+=4;
  return {tx:{version:version, ins:ins, outs:outs, locktime:lock>>>0, bytes:off-start}, end:off};
}
function parseBlock(hex){
  var b=hexToBytes(hex), candidates=[200,196,204,192];
  for(var ci=0;ci<candidates.length;ci++){
    try{
      var off=candidates[ci]; if(off>=b.length) continue;
      var r=readVarint(b,off); off=r[1];
      if(!(r[0]>0 && r[0]<1000000)) continue;
      var txs=[], ok=true;
      for(var i=0;i<r[0];i++){ var p=parseTx(b,off); txs.push(p.tx); off=p.end; if(off>b.length){ ok=false; break; } }
      if(ok && off===b.length && txs.length===r[0] && txs[0] && txs[0].ins.length===0){
        return {txs:txs, exact:true, header:candidates[ci]};
      }
    }catch(e){}
  }
  var off2=200, r2=readVarint(b,off2); off2=r2[1], txs2=[];
  for(var j=0;j<r2[0];j++){ var p2=parseTx(b,off2); txs2.push(p2.tx); off2=p2.end; }
  return {txs:txs2, exact:(off2===b.length), header:200};
}
function minerTagFromCoinbase(tx){
  if(!tx || !tx.outs.length) return "";
  var last=tx.outs[tx.outs.length-1];
  if(last.type!==0 || last.script.indexOf("6a")!==0) return "";
  try{
    var b=hexToBytes(last.script), i=1; if(i>=b.length) return "";
    var hl=b[i++]; i+=hl; if(i>=b.length) return "";
    var tl=b[i++], s="";
    for(var j=0;j<tl && i+j<b.length;j++){ s+=String.fromCharCode(b[i+j]); }
    return s.replace(/[^\x20-\x7e]/g,"").trim();
  }catch(e){ return ""; }
}
window.NEXA_PARSER = { parseBlock:parseBlock, parseLockingScript:parseLockingScript, parseTx:parseTx, minerTagFromCoinbase:minerTagFromCoinbase };

/* ============ estado ============ */
var RICH_ADDRS = [
  "nexa:nqtsq5g5t7zejr9zvsut586sjmm47weu4828de5tqgycpyj7",
  "nexa:nqtsq5g55wfy26zm5r696xy8al4ypjeu8cn9q02v44lhqe43",
  "nexa:nqtsq5g5scpg3nk8k630sqptewymd2em9m0lsclxswy7zwhh",
  "nexa:nqtsq5g5jzucu7pge4jxpajvz3h27fqdq9nepr06nr7dfaug",
  "nexa:qz5nnwq08d0e95mu6dqg5x0uedrp7sf8xq8spmefg2",
  "nexa:nqtsq5g5ae68atqrmvauy94jrqj6569rmvmpjlgdaz88cwjd",
  "nexa:nqtsq5g5l6vnygqpuym2hrul39nzurusar0fgtpeal703nnw",
  "nexa:nqtsq5g5g9q4kxf27jf3kmqumh386emr3hqsa34p0xc5h9e4"
];
var S = {
  ws:null, urlIdx:0, connected:false, seq:1000, pending:{}, backoff:3500,
  height:0, lastBlockAt:0, blockTimes:[], blocks:[],
  diff:null, chainwork:null,
  priceUsd:0, circSupply:(CFG.marketSnapshot&&CFG.marketSnapshot.circulatingSupply)||11303925000000,
  whaleUsd:25, paused:false, filter:"all",
  subs:{}, tpls:{}, events:[], scanned:{}, evtSeq:0, selectedTpl:null
};
try{ var wu=parseFloat(localStorage.getItem("nexatag_whale_usd")); if(wu>0) S.whaleUsd=wu; }catch(e){}
var ROSTRUM_URLS = (CFG.rostrum && CFG.rostrum.length) ? CFG.rostrum : ["wss://electrum.nexa.org:20004","wss://rostrum.nexa.org:20004"];

function knownTplName(hash){
  if(!hash) return null;
  hash=hash.toLowerCase();
  for(var k in S.tpls){ if((S.tpls[k].hash||"").toLowerCase()===hash) return S.tpls[k].name; }
  var list=CFG.templates||[];
  for(var i=0;i<list.length;i++){ if(list[i].hash.toLowerCase()===hash) return list[i].name; }
  return null;
}

/* ============ Rostrum WS ============ */
function rpc(method, params, ms){
  return new Promise(function(resolve, reject){
    if(!S.ws || S.ws.readyState!==1) return reject(new Error("offline"));
    var id=++S.seq;
    var timer=setTimeout(function(){ if(S.pending[id]){ delete S.pending[id]; reject(new Error("timeout "+method)); } }, ms||15000);
    S.pending[id]={resolve:resolve, reject:reject, timer:timer};
    try{ S.ws.send(JSON.stringify({jsonrpc:"2.0", id:id, method:method, params:params||[]})); }
    catch(e){ clearTimeout(timer); delete S.pending[id]; reject(e); }
  });
}
function setStatus(txt, mode){
  var dot=$("rostDot"), st=$("rostStatus"), badge=$("otcBadge");
  if(dot) dot.className="dot "+(mode==="live"?"live":mode==="down"?"bad":"warn");
  if(st) st.textContent=txt;
  if(badge) badge.textContent = mode==="live" ? "EN VIVO · Rostrum WSS" : "ROSTRUM · "+(mode==="down"?"SIN CONEXIÓN":"CONECTANDO…");
  if(window.NEXA_setSource) window.NEXA_setSource("rostrum", mode==="live");
  var cb=$("chainBadge");
  if(cb) cb.textContent = mode==="live" ? "EN VIVO · Rostrum WSS" : "SNAPSHOT explorador";
}
function connect(){
  var url=ROSTRUM_URLS[S.urlIdx % ROSTRUM_URLS.length];
  setStatus("ROSTRUM · conectando a "+url.replace("wss://","")+"…", "wait");
  var ws;
  try{ ws=new WebSocket(url); }catch(e){ scheduleReconnect(); return; }
  S.ws=ws;
  ws.onopen=function(){
    S.connected=true; S.backoff=3500;
    rpc("server.version", ["NexaTag","1.4"]).then(function(){ return rpc("blockchain.headers.subscribe", []); }).then(function(){
      setStatus("ROSTRUM · EN VIVO · "+url.replace("wss://",""), "live");
      return rpc("blockchain.headers.tip", []);
    }).then(function(tip){
      if(tip && tip.height) onTip(tip.height);
    }).catch(function(){ try{ ws.close(); }catch(e){} }); // handshake falló: cerrar para que onclose reconecte con backoff
    resubAll();
  };
  ws.onmessage=function(ev){
    var m; try{ m=JSON.parse(ev.data); }catch(e){ return; }
    if(m.id!==undefined && m.id!==null && S.pending[m.id]){
      var p=S.pending[m.id]; delete S.pending[m.id]; clearTimeout(p.timer);
      if(m.error) p.reject(new Error(m.error.message||"rpc error")); else p.resolve(m.result);
      return;
    }
    if(m.method==="blockchain.headers.subscribe" && m.params && m.params[0]){
      var hd=m.params[0];
      if(hd.height && hd.height!==S.height) onNewHeight(hd.height);
    } else if(m.method==="blockchain.scripthash.subscribe" && m.params && m.params[0]){
      onSubNotify(m.params[0]);
    }
  };
  ws.onclose=function(){
    // Rechazar al instante los RPCs en vuelo (no esperar su timeout de 15s).
    Object.keys(S.pending).forEach(function(id){ var p=S.pending[id]; clearTimeout(p.timer); try{ p.reject(new Error("socket cerrado")); }catch(e){} });
    S.pending={};
    if(S.ws===ws){ S.connected=false; setStatus("ROSTRUM · reconectando…", "down"); scheduleReconnect(); }
  };
  ws.onerror=function(){ try{ ws.close(); }catch(e){} };
}
function scheduleReconnect(){
  S.urlIdx=(S.urlIdx+1)%ROSTRUM_URLS.length;
  var wait=S.backoff; S.backoff=Math.min(30000, S.backoff*2);
  setTimeout(connect, wait);
}
setInterval(function(){ if(S.connected) rpc("server.ping", []).catch(function(){ try{ if(S.ws) S.ws.close(); }catch(e){} }); }, 25000); // ping sin respuesta (timeout) = socket muerto: cerrar y reconectar

/* ============ bloques + métricas PoW ============ */
function blockRow(b){
  return "<tr><td class='mono'><a href='"+EXPLORER+"/block/"+b.height+"' target='_blank' rel='noopener'>#"+fmtInt(b.height)+"</a></td>"+
    "<td class='mono small'>"+fmtDateTime(b.time*1000)+" ("+fmtAgo(b.time*1000)+")</td><td>"+esc(b.miner||"—")+"</td>"+
    "<td class='num'>"+fmtInt(b.txs)+"</td><td class='num'>"+fmtNexa(b.volumeSat)+"</td></tr>";
}
function renderBlocks(){
  var tb=$("blocksBody"); if(!tb) return;
  tb.innerHTML=S.blocks.slice(0,12).map(blockRow).join("");
}
function avgBlockSecs(){
  var t=S.blockTimes; if(t.length<3) return 120;
  var span=(t[t.length-1]-t[0])/1000, n=t.length-1;
  var a = n>0 ? span/n : 120;
  return (a>20 && a<1800) ? a : 120;
}
function updatePowStatsUI(){
  var avg=avgBlockSecs();
  if(S.diff){
    var dEl=$("chDiff"), dsEl=$("chDiffSub");
    if(dEl) dEl.textContent=(S.diff/1e3).toFixed(2)+"×10³";
    if(dsEl) dsEl.textContent="EN VIVO · bloque #"+fmtInt(S.height);
    var hps=S.diff * 4294967296 / avg;
    var hEl=$("chHashrate"), hsEl=$("chHashrateSub");
    if(hEl) hEl.textContent=fmtHashrate(hps);
    if(hsEl) hsEl.textContent="en vivo (~"+Math.round(avg)+"s/bloq)";
  }
  if(S.chainwork){
    var wEl=$("chWork"), wsEl=$("chWorkSub");
    if(wEl) wEl.textContent=S.chainwork;
    if(wsEl) wsEl.textContent="chainwork acumulado en vivo";
  }
}
function updateHeightUI(flash){
  var hEl=$("termHeight"), cEl=$("chHeight"), sEl=$("sideHeight");
  if(hEl) hEl.textContent="#"+fmtInt(S.height);
  if(cEl) cEl.textContent="#"+fmtInt(S.height);
  if(sEl) sEl.textContent="#"+fmtInt(S.height);
  if(flash && hEl){ hEl.classList.remove("flash"); void hEl.offsetWidth; hEl.classList.add("flash"); }
}
function patchUnlockEtas(){
  var tb=$("unlocksBody"); if(!S.height) return;
  var un=(CFG.chainSnapshot||{}).unlocks||[], avg=avgBlockSecs();
  var futureList=[];
  var rows=tb?tb.rows:[];
  for(var i=0;i<un.length;i++){
    var u=un[i], remain=Math.max(u.block - S.height, 0), m=S.subs[u._sh];
    if(tb && rows[i] && m && m.balanceSat!=null && rows[i].cells[2]) rows[i].cells[2].textContent=fmtNexa(m.balanceSat)+" NEX";
    var bal=(m&&m.balanceSat!=null)?m.balanceSat:(u.balanceSat||null);
    if(remain>0){
      var secs=Math.round(remain*avg), etaMs=Date.now()+secs*1000;
      futureList.push({id:"vault:"+u.block, block:u.block, remain:remain, timeSec:Math.floor(etaMs/1000), label:"🔓 Desbloqueo Vault #"+fmtInt(u.block), nexaTxt:bal!=null?fmtNexa(bal)+" NEXA":""});
    }
    if(!tb || !rows[i] || !rows[i].cells[3]) continue;
    var cell=rows[i].cells[3];
    if(remain===0){
      cell.innerHTML=(bal===0)?"<span style='color:var(--mut)'>💸 VACIADO</span>":"<span class='up'>🔓 DESBLOQUEADO</span>";
    } else {
      var secs2=Math.round(remain*avg), hrs=Math.floor(secs2/3600), mins=Math.round((secs2%3600)/60), etaMs2=Date.now()+secs2*1000;
      cell.innerHTML=fmtInt(remain)+" bloq ≈ "+hrs+"h "+mins+"m<div class='small'>"+fmtDateTime(etaMs2)+"</div>";
    }
  }
  window.NEXA_FUTURE_UNLOCKS=futureList;
}
function loadBlockInfo(h, wantTx){
  return rpc("blockchain.block.header_verbose", [h]).then(function(hv){
    if(!hv || !hv.height) return null;
    var info={height:hv.height, time:hv.time||0, txs:hv.txcount||0, size:hv.size||0, miner:"", volumeSat:0, hash:hv.hash||"", bits:hv.bits, chainwork:hv.chainwork};
    if(h>=S.height){
      var d=bitsToDifficulty(hv.bits); if(d) S.diff=d;
      var cw=fmtChainwork(hv.chainwork); if(cw) S.chainwork=cw;
    }
    if(!wantTx) return info;
    return rpc("blockchain.block.get", [h]).then(function(hex){
      try{
        var pb=parseBlock(hex);
        if(pb.txs[0]) info.miner=minerTagFromCoinbase(pb.txs[0]);
        var vol=0;
        for(var i=1;i<pb.txs.length;i++){ var tx=pb.txs[i]; for(var j=0;j<tx.outs.length;j++) vol+=Number(tx.outs[j].value); }
        info.volumeSat=vol;
        if(info.txs===0) info.txs=pb.txs.length;
      }catch(e){}
      return info;
    }).catch(function(){ return info; });
  });
}
function onTip(h){
  S.height=h;
  var jobs=[];
  for(var i=9;i>=0;i--){ if(h-i>0) jobs.push(loadBlockInfo(h-i, true)); }
  Promise.all(jobs.map(function(p){ return p.catch(function(){return null;}); })).then(function(list){ // un header malo no descarta los demás bloques
    var ok=list.filter(Boolean).sort(function(a,b){return b.height-a.height;});
    S.blocks=ok;
    if(ok[0]){
      var d=bitsToDifficulty(ok[0].bits); if(d) S.diff=d;
      var cw=fmtChainwork(ok[0].chainwork); if(cw) S.chainwork=cw;
      S.lastBlockAt=ok[0].time*1000;
    }
    S.blockTimes=ok.map(function(b){return b.time*1000;}).sort(function(a,b){return a-b;});
    S.scanned={};
    updateHeightUI(false); updatePowStatsUI(); renderBlocks(); patchUnlockEtas();
    /* sembrar la tabla en movimiento con los últimos 8 bloques completos */
    var chain=Promise.resolve();
    for(var k=0;k<8;k++){ (function(hh){ if(hh>0) chain=chain.then(function(){ return scanBlockHeight(hh, true); }); })(h-k); }
    return chain;
  }).catch(function(){});
  bootSubscriptions();
}
function onNewHeight(h){
  if(h<=S.height) return;
  S.height=h;
  loadBlockInfo(h, true).then(function(info){
    if(info){
      S.blocks=S.blocks.filter(function(b){return b.height!==info.height;});
      S.blocks.unshift(info); S.blocks=S.blocks.slice(0,14);
      S.blockTimes.push(info.time*1000); if(S.blockTimes.length>24) S.blockTimes.shift();
      S.lastBlockAt=info.time*1000;
      var d=bitsToDifficulty(info.bits); if(d) S.diff=d;
      var cw=fmtChainwork(info.chainwork); if(cw) S.chainwork=cw;
      /* registrar bloque minado en la tabla en movimiento */
      var cbRewardSat = info.volumeSat>0 ? info.volumeSat : 500000000;
      pushEvent("tx", "BLOQUE", "Bloque #"+fmtInt(info.height),
        "Minado por "+(info.miner||"pool")+" · "+fmtInt(info.txs)+" tx(s) · "+fmtInt(info.size)+" B",
        null, {origin:"Red Nexa #"+fmtInt(info.height), nexaSat:cbRewardSat, url:EXPLORER+"/block/"+info.height});
    }
    updateHeightUI(true); updatePowStatsUI(); renderBlocks(); patchUnlockEtas();
    scanBlockHeight(h, false);
  }).catch(function(){ updateHeightUI(true); });
}

/* ============ TABLA EN MOVIMIENTO SEGUNDO A SEGUNDO ============ */
function usdOfSat(sat){ return S.priceUsd ? (Number(sat)/SAT)*S.priceUsd : 0; }
function tokenNameByGroup(g){
  if(!g || !CFG.chainSnapshot) return null;
  var ts=CFG.chainSnapshot.tokens||[];
  for(var i=0;i<ts.length;i++){ if(ts[i].id===g) return ts[i].name+" ("+ts[i].symbol+")"; }
  return null;
}
function filterMatches(ev, flt){
  if(!flt || flt==="all") return true;
  if(flt==="tx") return ev.kind==="tx" || ev.kind==="contract" || ev.kind==="swap" || ev.kind==="token";
  if(flt==="contract") return ev.kind==="contract";
  if(flt==="swap") return ev.kind==="swap" || ev.kind==="token";
  if(flt==="market") return ev.kind==="market" || ev.kind==="squeeze";
  if(flt==="whale") return ev.kind==="whale" || ev.kind==="vault" || ev.kind==="watch";
  if(flt==="dev") return ev.kind==="dev";
  return true;
}
function pushEvent(kind, badge, title, body, txid, meta){
  if(S.paused) return;
  meta = meta || {};
  var now = Date.now();
  for(var i=0;i<Math.min(5, S.events.length);i++){
    if(S.events[i].title===title && S.events[i].body===body && (now - S.events[i].at)<8000) return;
  }
  var nexaSat = meta.nexaSat != null ? meta.nexaSat : null;
  var nexaTxt = meta.nexaTxt || (nexaSat!=null ? (fmtNexa(nexaSat)+" NEXA") : "—");
  var usdVal = meta.usdVal != null ? meta.usdVal : (nexaSat!=null && S.priceUsd>0 ? usdOfSat(nexaSat) : null);
  var usdTxt = usdVal != null ? ("$"+fmtUsdVal(usdVal)) : "—";
  var ev = {
    id:++S.evtSeq, kind:kind, badge:badge, title:title, body:body,
    origin:meta.origin || (txid?"Red Nexa":"En vivo"),
    nexaTxt:nexaTxt, usdTxt:usdTxt, txid:txid||null, url:meta.url||null,
    at:meta.at || now, isNew:true, meta:meta
  };
  S.events.unshift(ev);
  if(S.events.length>150) S.events.length=150;
  renderFeed();
  var lt=$("termLastEvt");
  if(lt) lt.textContent=title+" · "+fmtDateTime(now);
}
function renderFeed(){
  var tb=$("radarTableBody"); if(!tb) return;
  var vis=S.events.filter(function(ev){ return filterMatches(ev, S.filter); });
  var cnt=$("otcCount"); if(cnt) cnt.textContent=vis.length+" movimientos visibles ("+S.events.length+" en sesión)";
  if(!vis.length){
    tb.innerHTML="<tr><td colspan='7' class='empty'>Esperando transferencias y movimientos en vivo…</td></tr>";
    return;
  }
  tb.innerHTML=vis.slice(0,55).map(function(ev, idx){
    var cls = (idx===0 && ev.isNew) ? " class='radar-row-new'" : "";
    ev.isNew = false;
    var link = ev.txid
      ? "<a href='"+EXPLORER+"/tx/"+esc(ev.txid)+"' target='_blank' rel='noopener' class='mono'>"+esc(shortHash(ev.txid))+" ↗</a>"
      : (ev.url ? "<a href='"+esc(safeUrl(ev.url))+"' target='_blank' rel='noopener' class='mono'>ver ↗</a>" : "<span class='mono small'>vivo</span>");
    return "<tr"+cls+">"+
      "<td class='mono small'>"+fmtDateTime(ev.at)+"</td>"+
      "<td><span class='ek k-"+ev.kind+"'>"+esc(ev.badge)+"</span></td>"+
      "<td class='mono small'>"+esc(ev.origin)+"</td>"+
      "<td><b>"+esc(ev.title)+"</b><div class='small'>"+esc(ev.body)+"</div></td>"+
      "<td class='num mono' style='color:var(--gold2)'>"+esc(ev.nexaTxt)+"</td>"+
      "<td class='num mono'>"+esc(ev.usdTxt)+"</td>"+
      "<td>"+link+"</td></tr>";
  }).join("");
}

/* ============ escáner de TODAS las transacciones de cada bloque ============ */
function scanTx(h, pos, tx, seed){
  var tin=0n, tout=0n, hasContractIn=false, i;
  for(i=0;i<tx.ins.length;i++){
    var inp=tx.ins[i];
    if(inp.type===0) tin+=inp.amount;
    if(inp.script.indexOf("4c")===0 && inp.script.length>60) hasContractIn=true;
  }
  var outs=tx.outs.map(function(o){
    tout += o.value;
    return { sat:o.value, script:o.script,
      tmpl:(o.type===1 ? parseLockingScript(o.script) : null),
      legacy:(o.type===0 ? classifyLegacy(o.script) : null) };
  });
  var customOuts=outs.filter(function(o){ return o.tmpl && o.tmpl.tplKind==="custom"; });
  var tokenOuts=outs.filter(function(o){ return o.tmpl && o.tmpl.group; });
  var totalSat = Number(tout > 0n ? tout : tin);
  var usdIn=usdOfSat(totalSat);
  var isWhale = S.priceUsd>0 && usdIn>=S.whaleUsd;

  /* Auto-descubrir cualquier contrato P2ST nuevo en cadena y agregarlo al Track */
  customOuts.forEach(function(o){
    if(o.tmpl && o.tmpl.tplHash){
      var kh = o.tmpl.tplHash.toLowerCase();
      if(!S.tpls[kh]){
        var autoT = registerTpl(kh, "Auto P2ST "+shortHash(kh), "Detectado en vivo en bloque #"+fmtInt(h), false, false);
        if(autoT){ loadTemplate(autoT); }
      }
    }
  });

  var needsVerbose = !!(customOuts.length || tokenOuts.length || hasContractIn || isWhale || tx.ins.length>=2 || !seed);
  if(!needsVerbose){
    /* Transferencia estándar en bloque seed: mostrarla directo sin saturar RPC */
    pushEvent("tx", "TRANSFERENCIA", "Transferencia on-chain ("+tx.ins.length+"→"+tx.outs.length+")",
      "Salida estándar UTXO confirmada en bloque #"+fmtInt(h),
      null, {origin:"Bloque #"+fmtInt(h), nexaSat:totalSat, url:EXPLORER+"/block/"+h});
    return Promise.resolve();
  }

  return rpc("blockchain.transaction.id_from_pos", [h, pos]).then(function(txid){
    return rpc("blockchain.transaction.get", [txid, true]).then(function(v){ return {txid:txid, v:v||{}}; })
      .catch(function(){ return {txid:txid, v:{}}; });
  }).catch(function(){ return null; }).then(function(res){
    if(!res) return;
    var txid=res.txid, v=res.v||{}, vin=v.vin||[], vout=v.vout||[];
    var tokIn=0, tokOut=0, coinOutSat=0, grpName=null, grpId=null;
    vin.forEach(function(x){ if(x.group){ tokIn+=Number(x.groupQuantity||0); } });
    vout.forEach(function(x){
      var spk=x.scriptPubKey||{};
      if(spk.group){ tokOut+=Number(spk.groupQuantity||0); grpId=spk.group; }
      else coinOutSat+=Number(x.value_satoshi||0);
    });
    if(grpId) grpName=tokenNameByGroup(grpId);
    var heads=[];
    if(tokIn>0 && tokOut>0 && coinOutSat>0){
      heads.push({kind:"swap", badge:"SWAP OTC",
        title:"Swap atómico OTC/P2P · "+fmtInt(tokOut)+" token(s) ⇄ "+fmtNexa(coinOutSat)+" NEXA",
        body:"Liquidación atómica en 1 tx"+(grpName?" · "+grpName:"")});
    }
    if(tokenOuts.length && !heads.length){
      var qty = tokOut>0 ? fmtInt(tokOut) : (tokenOuts[0].tmpl.groupAmt ? String(tokenOuts[0].tmpl.groupAmt) : "—");
      heads.push({kind:"token", badge:"TOKEN",
        title:"Movimiento de token nativo · "+qty+" uds."+(grpName?" · "+grpName:""),
        body:"Grupo UTXO "+(grpId?shortHash(grpId):"nativo")});
    }
    if(customOuts.length){
      var byTpl={};
      customOuts.forEach(function(o){
        var k=o.tmpl.tplHash; if(!byTpl[k]) byTpl[k]={sat:0, n:0};
        byTpl[k].sat+=Number(o.sat); byTpl[k].n++;
      });
      Object.keys(byTpl).forEach(function(k){
        var nm=knownTplName(k);
        heads.push({kind:"contract", badge:"CONTRATO", tplHash:k,
          title:"Contrato NexScript · "+(nm||("plantilla "+shortHash(k))),
          body:byTpl[k].n+" output(s) P2ST · "+fmtNexa(byTpl[k].sat)+" NEXA"});
      });
    }
    if(hasContractIn && !customOuts.length){
      heads.push({kind:"contract", badge:"CONTRATO",
        title:"Gasto desde contrato NexScript",
        body:"Input desbloqueado con plantilla push en scriptSig"});
    }
    if(isWhale && !heads.length){
      heads.push({kind:"whale", badge:"BALLENA CHAIN",
        title:"Transferencia ballena on-chain",
        body:tx.ins.length+" in → "+tx.outs.length+" out"+(v.fee_satoshi?" · fee "+fmtNexa(v.fee_satoshi)+" NEXA":"")});
    }
    if(!heads.length){
      heads.push({kind:"tx", badge:"TX RED",
        title:"Transferencia confirmada ("+tx.ins.length+"→"+tx.outs.length+")",
        body:"Movimiento directo UTXO"+(v.fee_satoshi?" · fee "+fmtNexa(v.fee_satoshi)+" NEXA":"")});
    }
    heads.forEach(function(hd){
      pushEvent(hd.kind, hd.badge, hd.title, hd.body, txid,
        Object.assign({origin:"Bloque #"+fmtInt(h), nexaSat:totalSat}, hd.tplHash?{tplHash:hd.tplHash.toLowerCase()}:{}));
      if(hd.tplHash) markTplUse(hd.tplHash, hd.title, txid);
    });
  }).catch(function(){});
}
function scanBlockHeight(h, seed){
  if(S.scanned[h]) return Promise.resolve();
  return rpc("blockchain.block.get", [h]).then(function(hex){
    var pb; try{ pb=parseBlock(hex); }catch(e){ return; }
    S.scanned[h]=true; // solo tras descargar/parsear bien: si falla, se reintenta en el próximo seed
    var jobs=[];
    for(var pos=1; pos<pb.txs.length; pos++) jobs.push(scanTx(h, pos, pb.txs[pos], seed));
    return Promise.all(jobs);
  }).catch(function(){});
}

/* ============ track de contratos ============ */
function loadUserTpls(){ try{ return JSON.parse(localStorage.getItem("nexatag_tpls_v1")||"[]"); }catch(e){ return []; } }
function saveUserTpls(){
  var out=[];
  for(var k in S.tpls){ var t=S.tpls[k]; if(t.user) out.push({hash:t.hash, name:t.name, isAddr:!!t.isAddr}); }
  try{ localStorage.setItem("nexatag_tpls_v1", JSON.stringify(out)); }catch(e){}
}
function registerTpl(hashOrAddr, name, desc, user, isAddr){
  var key=String(hashOrAddr||"").trim();
  if(!isAddr){
    key=key.toLowerCase().replace(/^0x/,"");
    if(!/^[0-9a-f]{40}$|^[0-9a-f]{64}$/.test(key)) return null;
  } else {
    if(key.indexOf("nexa:")!==0) return null;
  }
  var id=key.toLowerCase();
  if(S.tpls[id]) return S.tpls[id];
  S.tpls[id]={hash:key, name:name||((isAddr?"Contrato/Dir ":"Plantilla ")+shortHash(key)), desc:desc||"", user:!!user, isAddr:!!isAddr,
    scripts:[], loadedAt:0, lastUseAt:0, lastUseTitle:"", lastUseTxid:null, useCount:0, everUsed:false};
  return S.tpls[id];
}
function tplSumSat(t){
  var s=0;
  t.scripts.forEach(function(sc){ var m=S.subs[sc.scripthash]; if(m&&m.balanceSat!=null) s+=m.balanceSat; });
  return s;
}
var SEMAPHORE_RECENT_MS = 15*60*1000;
function tplState(t){
  if(!t) return {cls:"red", txt:"SIN DATOS", plain:"Aún no hay información."};
  var recent = t.lastUseAt && (Date.now()-t.lastUseAt) < SEMAPHORE_RECENT_MS;
  if(recent) return {cls:"green", txt:"EN USO AHORA", plain:"🟢 Verde: movimiento reciente ("+fmtAgo(t.lastUseAt)+")."};
  if(t.everUsed || t.scripts.length>0) return {cls:"amber", txt:"USADO ANTES", plain:"🟡 Amarillo: tiene saldo o scripts activos sin movimiento en últimos 15 min."};
  return {cls:"red", txt:"SIN USO", plain:"🔴 Rojo: sin actividad detectada todavía."};
}
function markTplUse(hash, title, txid){
  if(!hash) return;
  var t=S.tpls[String(hash).toLowerCase()]; if(!t) return;
  t.lastUseAt=Date.now(); t.lastUseTitle=title||""; t.lastUseTxid=txid||null; t.useCount++; t.everUsed=true;
  renderTplTable();
  if(S.selectedTpl===String(hash).toLowerCase()) renderTplDetail(true);
}
function renderTplTable(){
  var tb=$("tplBody"); if(!tb) return;
  var keys=Object.keys(S.tpls);
  if(!keys.length){ tb.innerHTML="<tr><td colspan='5' class='small'>Sin contratos registrados.</td></tr>"; return; }
  tb.innerHTML=keys.map(function(k){
    var t=S.tpls[k], st=tplState(t);
    var sum=t.scripts.length? fmtNexa(tplSumSat(t))+" NEXA" : "…";
    var when=t.lastUseAt? "<div class='small'>Últ: "+fmtDateTime(t.lastUseAt)+"</div>" : (t.loadedAt? "<div class='small'>"+fmtDateTime(t.loadedAt)+"</div>" : "<div class='small'>cargando…</div>");
    var rm=t.user? "<button class='mini-btn' data-rmtpl='"+esc(k)+"' title='Quitar'>✕</button>" : "";
    var sel=S.selectedTpl===k?" sel":"";
    return "<tr class='tpl-row"+sel+"' data-tpl='"+esc(k)+"'><td class='sema-cell'><span class='sema sema-"+st.cls+"'></span><span class='sema-txt "+st.cls+"'>"+st.txt+"</span></td>"+
      "<td><b>"+esc(t.name)+"</b><div class='addr mono'>"+esc(shortHash(t.hash))+"</div>"+(t.desc?"<div class='small'>"+esc(t.desc)+"</div>":"")+"</td>"+
      "<td class='num'>"+fmtInt(t.scripts.length)+"</td><td class='num' style='color:var(--gold2)'>"+sum+when+"</td><td>"+rm+"</td></tr>";
  }).join("");
}
function tplEvents(hash){
  hash=String(hash||"").toLowerCase();
  return S.events.filter(function(ev){ return ev.meta && ev.meta.tplHash===hash; });
}
function renderTplDetail(light){
  var box=$("tplDetail"); if(!box) return;
  var hash=S.selectedTpl, t=hash?S.tpls[hash]:null;
  if(!t){ box.innerHTML="<div class='evt empty'>👆 Toca cualquier contrato arriba para ver su semáforo, scripts y saldo vivo.</div>"; return; }
  var st=tplState(t), sumSat=tplSumSat(t);
  var sumUsd=S.priceUsd? "≈ $"+fmtUsdVal((sumSat/SAT)*S.priceUsd) : "—";
  var evs=tplEvents(hash);
  var evHtml=evs.length? evs.slice(0,6).map(function(ev){
    var link=ev.txid? " · <a href='"+EXPLORER+"/tx/"+esc(ev.txid)+"' target='_blank' rel='noopener'>tx ↗</a>" : "";
    return "<div class='sig info'><div class='t'>"+fmtDateTime(ev.at)+"</div><div class='h'>"+esc(ev.title)+"</div><div class='d'>"+esc(ev.body)+link+"</div></div>";
  }).join("") : "<div class='empty'>Sin movimientos recientes en esta sesión.</div>";
  var scrHtml=t.scripts.length? t.scripts.slice(0,30).map(function(sc){
    var m=S.subs[sc.scripthash];
    var bal=(m&&m.balanceSat!=null)? fmtNexa(m.balanceSat)+" NEXA" : "…";
    return "<tr><td class='mono small'>"+esc(shortHash(sc.scripthash))+"</td><td class='num' style='color:var(--gold2)'>"+bal+"</td><td class='small'>"+(m&&m._balAt?fmtDateTime(m._balAt):"—")+"</td></tr>";
  }).join("") : "<tr><td colspan='3' class='small'>Cargando scripts…</td></tr>";
  box.innerHTML=
    "<div class='tpl-det-head'><span class='sema sema-big sema-"+st.cls+"'></span><div><b>"+esc(t.name)+"</b><div class='small'>"+st.txt+" — "+esc(st.plain)+"</div></div></div>"+
    "<div class='tpl-det-grid'>"+
      "<div class='tpl-stat'><label>Saldo en vivo</label><div class='v' style='color:var(--gold2)'>"+fmtNexa(sumSat)+" NEXA</div><div class='small'>"+sumUsd+"</div></div>"+
      "<div class='tpl-stat'><label>Scripts</label><div class='v'>"+fmtInt(t.scripts.length)+"</div><div class='small'>"+(t.loadedAt?fmtDateTime(t.loadedAt):"—")+"</div></div>"+
      "<div class='tpl-stat'><label>Movimientos sesión</label><div class='v'>"+fmtInt(t.useCount)+"</div><div class='small'>"+(t.lastUseAt?fmtDateTime(t.lastUseAt):"ninguno")+"</div></div>"+
    "</div>"+
    "<div class='addr mono' style='margin-bottom:8px'>"+(t.isAddr?"dirección ":"plantilla ")+esc(t.hash)+"</div>"+
    evHtml+
    "<div class='tpl-scripts mt8'><table><thead><tr><th>Script</th><th class='num'>Saldo</th><th>Refresco</th></tr></thead><tbody>"+scrHtml+"</tbody></table></div>";
  if(!light) refreshTplBalances(t, true);
}
function refreshTplBalances(t, rerender){
  if(!t || !S.connected) return Promise.resolve();
  var jobs=t.scripts.slice(0,60).map(function(sc){ return fetchBalance(sc.scripthash); });
  return Promise.all(jobs).then(function(){ if(rerender) renderTplDetail(true); renderTplTable(); }).catch(function(){});
}
function openTplDetail(hash){ S.selectedTpl=String(hash||"").toLowerCase(); renderTplTable(); renderTplDetail(false); }
function loadTemplate(t){
  if(t.isAddr){
    return addrToSh(t.hash).then(function(sh){
      if(!sh){ renderTplTable(); return; }
      t.scripts=[{scripthash:sh}]; t.loadedAt=Date.now();
      return subscribeSh(sh, {label:t.name, kind:"tpl", tplHash:t.hash.toLowerCase()}).then(function(){
        var m=S.subs[sh]; if(m && m.balanceSat>0) t.everUsed=true;
        renderTplTable();
      });
    }).catch(function(){ renderTplTable(); });
  }
  return rpc("blockchain.script.list_template", [t.hash, null, null]).then(function(res){
    var scripts=(res&&res.scripts)||[], cursor=res&&res.cursor, pages=0;
    function nextPage(){
      if(!cursor || pages>=4 || scripts.length>=240) return Promise.resolve();
      pages++;
      return rpc("blockchain.script.list_template", [t.hash, null, cursor]).then(function(r2){
        scripts=scripts.concat((r2&&r2.scripts)||[]); cursor=r2&&r2.cursor; return nextPage();
      }).catch(function(){});
    }
    return nextPage().then(function(){
      t.scripts=scripts; t.loadedAt=Date.now();
      if(scripts.length>0) t.everUsed=true;
      var jobs=scripts.slice(0,60).map(function(sc){
        return subscribeSh(sc.scripthash, {label:t.name+" · "+shortHash(sc.scripthash), kind:"tpl", tplHash:t.hash});
      });
      return Promise.all(jobs).then(function(){ renderTplTable(); });
    });
  }).catch(function(){ renderTplTable(); });
}
function addTemplateFromUI(){
  var inp=$("tplInput"), nameInp=$("tplNameInput"), note=$("tplNote");
  var raw=(inp&&inp.value||"").trim(), customName=(nameInp&&nameInp.value||"").trim();
  var isAddr=/^nexa:/i.test(raw);
  var hexVal=raw.toLowerCase().replace(/^0x/,"");
  if(!isAddr && !/^[0-9a-f]{40}$|^[0-9a-f]{64}$/.test(hexVal)){
    if(note) note.textContent="Entrada inválida: pega 40/64 hex o una dirección nexa:…";
    return;
  }
  var val=isAddr?raw:hexVal;
  var t=registerTpl(val, customName||((isAddr?"Contrato ":"Plantilla ")+shortHash(val)), "Seguimiento personalizado en vivo.", true, isAddr);
  saveUserTpls(); renderTplTable();
  if(note) note.textContent="Suscribiendo "+shortHash(val)+" en Rostrum…";
  if(inp) inp.value=""; if(nameInp) nameInp.value="";
  if(S.connected && t){
    loadTemplate(t).then(function(){
      var key=val.toLowerCase();
      if(note && S.tpls[key]) note.textContent="Activo: "+S.tpls[key].scripts.length+" script(s) en tiempo real.";
    });
  }
}
function renderContractCatalog(){
  var box=$("contractCatalogBox"); if(!box) return;
  box.innerHTML=(CFG.contractCatalog||[]).map(function(c){
    return "<div class='feat' style='padding:9px 11px'><h3 style='font-size:12px'>"+esc(c.name)+"</h3><p style='font-size:11px'>"+esc(c.desc)+" <a href='"+esc(safeUrl(c.url))+"' target='_blank' rel='noopener'>ver ↗</a></p></div>";
  }).join("");
}

/* ============ suscripciones por scripthash ============ */
function fetchBalance(sh){
  return rpc("blockchain.scripthash.get_balance", [sh]).then(function(b){
    var m=S.subs[sh];
    if(m&&b){ m.balanceSat=Number(b.confirmed||0)+Number(b.unconfirmed||0); m._balAt=Date.now(); }
    return b;
  }).catch(function(){ return null; });
}
function fetchLastBlockForRich(sh, m){
  return rpc("blockchain.scripthash.get_history", [sh]).then(function(hist){
    if(Array.isArray(hist) && hist.length){
      var last=hist[hist.length-1];
      if(last && last.height>0){ m.lastHeight=last.height; patchRich(m); }
    }
  }).catch(function(){});
}
function subscribeSh(sh, meta){
  if(!sh) return Promise.resolve();
  var m=S.subs[sh]||(S.subs[sh]={label:"",kind:"",balanceSat:null});
  if(meta){ for(var k in meta) m[k]=meta[k]; }
  if(m._subbed) return fetchBalance(sh).then(function(){ if(m.kind==="rich") patchRich(m); if(m.kind==="vault") patchUnlockEtas(); });
  m._subbed=true;
  return rpc("blockchain.scripthash.subscribe", [sh]).then(function(){
    return fetchBalance(sh);
  }).then(function(){
    if(m.kind==="rich"){ patchRich(m); fetchLastBlockForRich(sh, m); }
    if(m.kind==="vault") patchUnlockEtas();
    if(m.kind==="tpl") renderTplTable();
  }).catch(function(){ m._subbed=false; });
}
function addrToSh(address){ return rpc("blockchain.address.get_scripthash", [address]).catch(function(){ return null; }); }
function patchRich(m){
  var tb=$("richBody"); if(!tb||!m||m.idx==null||m.balanceSat==null) return;
  var row=tb.rows[m.idx]; if(!row) return;
  var nexa=m.balanceSat/SAT, usd=S.priceUsd? "$"+fmtUsdVal(nexa*S.priceUsd) : "—";
  if(row.cells[2]) row.cells[2].innerHTML="<span style='color:var(--gold2)'>"+fmtNexa(m.balanceSat)+" NEX</span><div>"+usd+"</div>";
  if(row.cells[3] && S.circSupply>0) row.cells[3].textContent=(nexa/S.circSupply*100).toFixed(2)+"%";
  if(row.cells[4] && m.lastHeight) row.cells[4].innerHTML="<a href='"+EXPLORER+"/block/"+m.lastHeight+"' target='_blank' rel='noopener'>"+fmtInt(m.lastHeight)+"</a>";
}
function resubAll(){
  Object.keys(S.subs).forEach(function(sh){
    var m=S.subs[sh]; m._subbed=false;
    rpc("blockchain.scripthash.subscribe", [sh]).then(function(){ m._subbed=true; fetchBalance(sh); }).catch(function(){});
  });
}
function onSubNotify(sh){
  var m=S.subs[sh]; if(!m||m._busy) return;
  m._busy=true;
  fetchBalance(sh).then(function(b){
    m._busy=false; if(!b) return;
    var nowSat=m.balanceSat, prev=m._prevBal;
    if(prev==null){ m._prevBal=nowSat; return; }
    if(nowSat===prev) return;
    var delta=nowSat-prev; m._prevBal=nowSat;
    var arrow=delta>0?"▲":"▼";
    if(m.kind==="rich"){
      patchRich(m); fetchLastBlockForRich(sh, m);
      pushEvent("whale","RICH LIST","Rich #"+(m.idx+1)+" "+arrow+" "+fmtNexa(Math.abs(delta))+" NEXA",
        m.label+" · saldo "+fmtNexa(nowSat)+" NEXA", null, {origin:"Rich List", nexaSat:Math.abs(delta)});
    } else if(m.kind==="tpl"){
      renderTplTable();
      if(m.tplHash) markTplUse(m.tplHash, "Movimiento ("+(delta>0?"+":"-")+fmtNexa(Math.abs(delta))+" NEXA)", null);
      pushEvent("contract","CONTRATO","Movimiento en "+m.label.split(" · ")[0],
        "Script "+shortHash(sh)+" · saldo "+fmtNexa(nowSat)+" NEXA ("+(delta>0?"+":"")+fmtNexa(delta)+")", null,
        {origin:"Contrato P2ST", nexaSat:Math.abs(delta), tplHash:m.tplHash?m.tplHash.toLowerCase():""});
    } else if(m.kind==="vault"){
      patchUnlockEtas();
      pushEvent("vault","VAULT","HODL Vault "+arrow+" "+m.label,
        "Saldo vivo "+fmtNexa(nowSat)+" NEXA", null, {origin:"HODL Vault", nexaSat:Math.abs(delta)});
    } else {
      pushEvent("watch","WATCHLIST","Movimiento en "+m.label+" "+arrow,
        "Saldo vivo "+fmtNexa(nowSat)+" NEXA", null, {origin:"Watchlist", nexaSat:Math.abs(delta)});
    }
  });
}
var _watchSyncBusy=false;
function syncWatchlist(){
  if(_watchSyncBusy||!S.connected) return; _watchSyncBusy=true;
  var list=[]; try{ list=JSON.parse(localStorage.getItem("nexatag_watch_v1")||"[]"); }catch(e){}
  Promise.all(list.slice(0,20).map(function(w){
    if(!w.address) return Promise.resolve();
    return addrToSh(w.address).then(function(sh){
      if(sh) return subscribeSh(sh, {label:w.label||shortHash(w.address), kind:"watch", address:w.address});
    });
  })).then(function(){ _watchSyncBusy=false; }).catch(function(){ _watchSyncBusy=false; });
}
function refreshTokenGenesis(){
  var ts=(CFG.chainSnapshot&&CFG.chainSnapshot.tokens)||[], tb=$("tokensBody"); if(!tb) return;
  ts.forEach(function(tk, idx){
    rpc("token.genesis.info", [tk.id]).then(function(info){
      if(!info) return;
      var row=tb.rows[idx]; if(!row) return;
      if(row.cells[3] && info.document_url){
        row.cells[3].innerHTML=esc(tk.supply)+"<div><a href='"+esc(safeUrl(info.document_url))+"' target='_blank' rel='noopener'>doc ↗</a> · h"+fmtInt(info.height||0)+"</div>";
      }
    }).catch(function(){});
  });
}
var _booted=false;
function bootSubscriptions(){
  if(_booted) return; _booted=true;
  (CFG.templates||[]).forEach(function(t){ registerTpl(t.hash, t.name, t.desc, false, !!t.isAddr); });
  loadUserTpls().forEach(function(t){ registerTpl(t.hash, t.name, "Seguimiento personalizado en vivo.", true, !!t.isAddr); });
  renderTplTable();
  Object.keys(S.tpls).forEach(function(k){ loadTemplate(S.tpls[k]); });
  (CFG.watchSeed||[]).forEach(function(w){
    addrToSh(w.address).then(function(sh){ if(sh) subscribeSh(sh,{label:w.label,kind:"watch",address:w.address}); });
  });
  RICH_ADDRS.forEach(function(addr, idx){
    addrToSh(addr).then(function(sh){
      if(sh) subscribeSh(sh,{label:"Rich #"+(idx+1), kind:"rich", address:addr, idx:idx});
    });
  });
  (((CFG.chainSnapshot||{}).unlocks)||[]).forEach(function(u){
    addrToSh(u.address).then(function(sh){
      if(sh){ u._sh=sh; subscribeSh(sh,{label:"desbloqueo bloque "+fmtInt(u.block), kind:"vault", address:u.address}); }
    });
  });
  refreshTokenGenesis();
  syncWatchlist();
  setInterval(syncWatchlist, 15000);
  setInterval(function(){
    if(!S.connected) return;
    rpc("blockchain.headers.tip", []).then(function(tip){
      if(tip&&tip.height&&tip.height>S.height) onNewHeight(tip.height);
    }).catch(function(){});
  }, 20000);
  setInterval(function(){ renderTplTable(); if(S.selectedTpl) renderTplDetail(true); }, 30000);
  setInterval(function(){
    if(!S.connected) return;
    Object.keys(S.tpls).forEach(function(k){ refreshTplBalances(S.tpls[k], S.selectedTpl===k); });
  }, 60000);
  setInterval(function(){
    if(!S.connected) return;
    rpc("mempool.count", []).then(function(r){
      var el=$("termMempool"); if(el) el.textContent=(r&&r.count!=null)? fmtInt(r.count)+" tx" : "—";
    }).catch(function(){});
  }, 20000);
}

/* ============ UI + arranque ============ */
function bindUI(){
  var w=$("otcWhaleUsd");
  if(w){
    w.value=S.whaleUsd;
    w.addEventListener("change", function(){
      var v=parseFloat(w.value); if(v>0){ S.whaleUsd=v; try{ localStorage.setItem("nexatag_whale_usd", String(v)); }catch(e){} }
    });
  }
  var pz=$("otcPause"); if(pz) pz.addEventListener("change", function(){ S.paused=!!pz.checked; });
  var fltBox=$("radarFilters");
  if(fltBox) fltBox.addEventListener("click", function(e){
    var b=e.target&&e.target.closest?e.target.closest("[data-flt]"):null; if(!b) return;
    fltBox.querySelectorAll("[data-flt]").forEach(function(x){ x.classList.remove("active"); });
    b.classList.add("active"); S.filter=b.getAttribute("data-flt")||"all"; renderFeed();
  });
  var add=$("tplAdd"); if(add) add.addEventListener("click", addTemplateFromUI);
  var tplForm=$("tplForm"); if(tplForm) tplForm.addEventListener("submit", function(e){ e.preventDefault(); addTemplateFromUI(); });
  var inp=$("tplInput"); if(inp) inp.addEventListener("keydown", function(e){ if(e.key==="Enter"){ e.preventDefault(); addTemplateFromUI(); } });
  var tb=$("tplBody");
  if(tb) tb.addEventListener("click", function(e){
    var btn=e.target&&e.target.getAttribute&&e.target.getAttribute("data-rmtpl");
    if(!btn){
      var tr=e.target&&e.target.closest?e.target.closest("[data-tpl]"):null;
      if(tr) openTplDetail(tr.getAttribute("data-tpl"));
      return;
    }
    var t=S.tpls[btn]; if(!t) return;
    t.scripts.forEach(function(sc){
      var m=S.subs[sc.scripthash];
      if(m&&m.kind==="tpl"){ rpc("blockchain.scripthash.unsubscribe", [sc.scripthash]).catch(function(){}); delete S.subs[sc.scripthash]; }
    });
    delete S.tpls[btn]; saveUserTpls();
    if(S.selectedTpl===btn){ S.selectedTpl=null; renderTplDetail(true); }
    renderTplTable();
  });
}
function tick1s(){
  var c=$("termClock"); if(c) c.textContent=fmtTime(Date.now())+" UTC";
  if(S.lastBlockAt){
    var age=fmtAgo(S.lastBlockAt);
    var ba=$("termBlockAge"); if(ba) ba.textContent="último bloque "+age;
    var hs=$("chHeightSub"); if(hs && S.connected) hs.textContent="Rostrum en vivo · "+age+" · ≈"+Math.round(avgBlockSecs())+"s/bloq";
  }
}
function setPrice(p, circ){
  if(p>0){
    S.priceUsd=p;
    var el=$("termPrice"); if(el) el.textContent="$"+p.toFixed(10).replace(/0+$/,"").replace(/\.$/,".0");
  }
  if(circ>0) S.circSupply=circ;
}
function boot(){
  if(typeof document==="undefined") return;
  setPrice((CFG.marketSnapshot&&CFG.marketSnapshot.price)||0);
  renderFeed(); renderContractCatalog(); bindUI();
  (CFG.templates||[]).forEach(function(t){ registerTpl(t.hash, t.name, t.desc, false, !!t.isAddr); });
  loadUserTpls().forEach(function(t){ registerTpl(t.hash, t.name, "Seguimiento personalizado en vivo.", true, !!t.isAddr); });
  renderTplTable();
  tick1s(); setInterval(tick1s, 1000);
  setTimeout(connect, 200);
}
window.NEXA_LIVE = { state:S, rpc:rpc, pushExternalEvent:pushEvent, setPrice:setPrice };
if(typeof document!=="undefined"){
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
}
})();
