const GA_VERSION = 'ball-arena-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

function b64ToBytes(b64) {
  const bin = atob(b64.replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) { bytes[i] = bin.charCodeAt(i); }
  return bytes;
}
async function fetchText(url) {
  const r = await fetch(url);
  if (!r.ok) { throw new Error(url + ' -> ' + r.status); }
  return r.text();
}
async function serveWasm() {
  const manifest = JSON.parse(await fetchText('wasm-chunks.json'));
  const texts = await Promise.all(manifest.chunks.map((c) => fetchText('chunks/' + c)));
  const parts = texts.map(b64ToBytes);
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return new Response(out, { headers: { 'Content-Type': 'application/wasm', 'Content-Length': String(total) } });
}
async function serveB64(file, type) {
  const bytes = b64ToBytes(await fetchText(file));
  return new Response(bytes, { headers: { 'Content-Type': type, 'Content-Length': String(bytes.length) } });
}
self.addEventListener('fetch', (e) => {
  const path = new URL(e.request.url).pathname;
  if (path.endsWith('/index.wasm')) { e.respondWith(serveWasm()); return; }
  if (path.endsWith('/index.pck')) { e.respondWith(serveB64('index.pck.b64', 'application/octet-stream')); return; }
  if (path.endsWith('/index.png')) { e.respondWith(serveB64('index.png.b64', 'image/png')); return; }
  if (path.endsWith('/index.icon.png')) { e.respondWith(serveB64('index.icon.png.b64', 'image/png')); return; }
  if (path.endsWith('/index.apple-touch-icon.png')) { e.respondWith(serveB64('index.apple-touch-icon.png.b64', 'image/png')); return; }
});
