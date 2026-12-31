// Ljuska appa se otvara i bez mreže; glazba, API i slike uvijek idu na mrežu.
const C = 'nightwave-0.28.4-anim', SHELL = ['./', 'app.js', 'pwa.js', 'style.css', 'anim.js', 'anim.css', 'manifest.json', 'icon-192.png', 'icon-512.png'];
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('nightwave-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  // boja iz covera: slika mora doći s CORS-om, pa je dohvati ovdje; samo Spotify i SoundCloud slike
  if (u.pathname.endsWith('/img')) { const s = u.searchParams.get('u') || ''; if (/^https:\/\/[^/]*\.(scdn\.co|spotifycdn\.com|sndcdn\.com)\//.test(s)) e.respondWith(fetch(s, { mode: 'cors', credentials: 'omit' })); return; }
  if (r.mode === 'navigate') return e.respondWith(fetch(r).catch(() => caches.match('./')));
  e.respondWith(caches.open(C).then(c => c.match(r, { ignoreSearch: true })).then(m => m || fetch(r)));
});
