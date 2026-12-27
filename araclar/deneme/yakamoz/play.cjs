const CIKTI = require('path').join(__dirname, '..', 'cikti', 'yakamoz') + '/'; require('fs').mkdirSync(CIKTI, { recursive: true });
// Oyunu test modunda açar ve verilen adımları çalıştırır. Kullanım: node play.cjs script.js
const { chromium } = require('playwright'); const path=require('path');
module.exports = async function(fn, o={}){ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:o.w||1120,height:o.h||630},deviceScaleFactor:o.dpr||1,hasTouch:!!o.touch,isMobile:!!o.touch}); const p=await ctx.newPage(); const errs=[]; p.on('console',m=>{const t=m.text(); if(m.type()==='error'||m.type()==='warning'&&!/GPU stall|GL Driver/.test(t)) {errs.push(t); console.log('['+m.type()+'] '+t.slice(0,700));} else if(/LOG/.test(t)) console.log(t);}); p.on('pageerror',e=>{errs.push(String(e)); console.log('PAGEERROR '+(e.stack||e).slice(0,1200));});
 await p.goto('http://127.0.0.1:8123/index.html?test&q='+(o.q||'dusuk')+(o.query||'')); await p.waitForFunction('window.READY===1',null,{timeout:120000});
 const S=CIKTI;
 const h={p,b,ctx,errs, run:(sec,dt=1/30)=>p.evaluate(async([sec,dt])=>{ const {tick}=await import('/js/main.js'); const n=Math.round(sec/dt); for(let i=0;i<n;i++){ tick(dt); if(i%15===0) await new Promise(r=>setTimeout(r,0)); } },[sec,dt]), shot:async n=>{ await p.evaluate(()=>E.render()); await p.screenshot({path:S+n+'.png'}); }, S };
 try { await fn(h); } finally { await b.close(); } return errs; };
