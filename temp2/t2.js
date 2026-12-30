// Samo za probnu stranicu /temp2/ (ne seli se u glavnu aplikaciju). Učitava se prije svega ostalog.
// Glavna aplikacija je na istoj domeni, pa joj ova smije čitati podatke, ali ih nikad ne mijenja:
// promjene idu u sessionStorage i nestanu kad se kartica zatvori.
{
  const real = window.localStorage, mem = window.sessionStorage, GONE = '\0';
  // Prijava je posuđena. Bez refresh tokena: Spotify ga mijenja pri svakom korištenju, pa bi osvježavanje odavde odjavilo glavnu aplikaciju.
  const login = () => { try { const t = JSON.parse(real.getItem('nw_tok')); return t?.exp > Date.now() ? JSON.stringify({ access: t.access, exp: t.exp }) : null; } catch { return null; } };
  const get = k => { const v = mem.getItem(k); return v === GONE ? null : k === 'nw_tok' ? login() : v ?? real.getItem(k); };
  const set = (k, v) => { if (k !== 'nw_tok') mem.setItem(k, String(v)); }, del = k => mem.setItem(k, GONE);
  const api = { getItem: get, setItem: set, removeItem: del };
  Object.defineProperty(window, 'localStorage', { configurable: true, value: new Proxy({}, {
    get: (_, k) => api[k] || (typeof k === 'string' ? get(k) ?? undefined : undefined),
    set: (_, k, v) => (set(k, v), true), deleteProperty: (_, k) => (del(k), true), has: (_, k) => get(k) !== null,
    ownKeys: () => [...new Set([...Object.keys(real), ...Object.keys(mem)])].filter(k => get(k) !== null),
    getOwnPropertyDescriptor: (_, k) => get(k) === null ? undefined : { value: get(k), writable: true, enumerable: true, configurable: true } }) });

  // Isto za spremljene liste (Cache Storage "nw")
  const open = caches.open.bind(caches), drop = caches.delete.bind(caches);
  caches.open = async n => { if (n !== 'nw') return open(n); const [a, b] = await Promise.all([open('t2nw'), open('nw')]);
    return { match: async q => await a.match(q) || b.match(q), put: (q, r) => a.put(q, r), keys: async () => [...new Map([...await b.keys(), ...await a.keys()].map(q => [q.url, q])).values()] }; };
  caches.delete = n => drop(n === 'nw' ? 't2nw' : n);
  // Service worker glavne aplikacije ostaje jedini na domeni
  if (navigator.serviceWorker) navigator.serviceWorker.register = () => Promise.resolve();

  // Poziva se odmah nakon app.js
  window.t2Login = () => {
    const hr = real.getItem('nw_lang') === 'hr', msg = hr ? 'Prijava je istekla. Otvori glavni Nightwave pa se vrati ovamo.' : 'Your login expired. Open the main Nightwave, then come back here.';
    window.token = async () => { if (!(tok?.exp > Date.now())) tok = JSON.parse(login()) || tok; if (!(tok?.exp > Date.now())) throw new Error(msg); return tok.access; };
    const out = () => !document.querySelector('#login').classList.contains('hidden'), back = () => { if (out() && get('nw_tok')) location.reload(); };
    addEventListener('storage', back); document.addEventListener('visibilitychange', back);
    document.querySelector('#login p').textContent = hr ? 'Probna verzija koristi prijavu iz glavnog Nightwavea. Otvori ga pa se vrati ovamo.' : 'This test version uses the login from the main Nightwave. Open it, then come back here.';
    const b = document.querySelector('#loginBtn'); b.textContent = hr ? 'Otvori glavni Nightwave' : 'Open the main Nightwave';
    b.onclick = () => { mem.removeItem('nw_tok'); if (login()) location.reload(); else window.open('/', '_blank'); };
  };
}
