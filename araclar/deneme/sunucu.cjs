// iki oyunu yerelde açar: yakamoz http://127.0.0.1:8123, sis http://127.0.0.1:8125
const http = require('http'), fs = require('fs'), path = require('path'), KOK = path.join(__dirname, '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
for (const [ad, kapi] of [['yakamoz', 8123], ['sis', 8125]]) {
  const klasor = path.join(KOK, ad); http.createServer((q, r) => { const f = path.join(klasor, decodeURIComponent(q.url.split('?')[0])); if (f !== klasor + path.sep && !f.startsWith(klasor + path.sep)) { r.writeHead(403); return r.end(); } fs.readFile(f.endsWith(path.sep) ? f + 'index.html' : f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TUR[path.extname(f) || '.html'] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); }); }).listen(kapi, '127.0.0.1', () => console.log(`${ad}: http://127.0.0.1:${kapi}`));
}
