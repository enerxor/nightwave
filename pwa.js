// Nightwave PWA: ono što inače rade Nightwave.exe ili Android app (proxyji, tipka Natrag, buđenje Spotifyja), ovdje radi preglednik.
// Učitava se prije app.js. Zajednički app.js, style.css i index.html ostaju isti kao za exe i APK.
// Bez HTTPS-a nema Spotify prijave ni instalacije, a GitHub Pages http:// sam ne preusmjerava dok se ne uključi Enforce HTTPS
if (location.protocol === 'http:' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) location.replace('https:' + location.href.slice(5));
{
  const real = window.fetch.bind(window), json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
  window.fetch = (u, o) => {
    if (typeof u !== 'string' || u[0] !== '/') return real(u, o);
    if (u === '/ping') return Promise.resolve(new Response('nightwave 0.25.0'));
    if (u === '/discord') return Promise.resolve(json({}));
    if (u.startsWith('/lrc/')) return real('https://lrclib.net' + u.slice(4)).catch(() => real(u));
    // Ključ nije u PWA jer je stranica javna: AI radi samo s ključem iz Postavki i ide ravno pružatelju.
    if (u.startsWith('/ai/openai/')) return new Headers(o?.headers).get('authorization') ? real('https://api.deepseek.com' + u.slice(13), o)
      : Promise.resolve(json({ error: { message: (localStorage.nw_lang === 'hr' ? 'Za AI upiši svoj ključ u Postavke.' : 'Add your AI key in Settings to use AI.') } }, 401));
    // Kratki link (on.soundcloud.com): SoundCloudov oEmbed vrati pravu adresu pjesme
    if (u.startsWith('/scr?')) return scShort(new URLSearchParams(u.slice(5)).get('u'));
    return real(u, o);
  };
  const scShort = async s => { const j = await real('https://soundcloud.com/oembed?format=json&url=' + encodeURIComponent(s)).then(r => r.ok ? r.json() : null).catch(() => null);
    const m = j && new DOMParser().parseFromString(j.html, 'text/html').querySelector('iframe')?.src; const url = m && new URL(m).searchParams.get('url'); return url ? new Response(url) : new Response('', { status: 404 }); };

  if (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) {
    let model = '';
    navigator.userAgentData?.getHighEntropyValues?.(['model']).then(v => model = v.model || '', () => {});
    // Preglednik ne smije sam otvoriti drugu aplikaciju, pa treba dodir: pokaži gumb.
    window.NWAndroid = { model: () => model, version: () => '0.25.0', wakeSpotify() {
      if (document.querySelector('#wake')) return; const hr = localStorage.nw_lang === 'hr', d = document.createElement('div'); d.id = 'wake';
      d.innerHTML = `<span>${hr ? 'Otvori Spotify pa se vrati ovamo' : 'Open Spotify, then come back here'}</span><a href="${/Android/i.test(navigator.userAgent) ? 'intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.spotify.music;end' : 'spotify:'}">Spotify</a><button aria-label="Close">✕</button>`;
      d.querySelector('button').onclick = () => d.remove(); document.body.append(d); } };
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; const w = document.querySelector('#wake'); if (w && typeof player !== "undefined" && player?.ensure) player.ensure().then(id => id && w.remove()); });

    // Tipka Natrag: jedan korak u povijesti drži app otvorenim dok ima što zatvoriti ili kamo natrag
    const arm = () => { if (!history.state?.nw) history.pushState({ nw: 1 }, ''); };
    document.addEventListener('click', arm, true);
    addEventListener('popstate', () => { if (window.nwBack?.()) arm(); });
  }
  // Spotify pušta prijavu samo s adresa upisanih u Dashboardu: pokaži točnu adresu, dodir je kopira
  if (!localStorage.nw_tok) { const hr = localStorage.nw_lang === 'hr', u = location.origin + location.pathname, d = document.createElement('div'); d.className = 'rdr';
    d.innerHTML = `${hr ? 'Prvi put: ovu adresu dodaj u Spotify Dashboard kao Redirect URI' : 'First time: add this address in the Spotify Dashboard as a Redirect URI'}<button></button>`;
    const b = d.querySelector('button'); b.textContent = u + ' ⧉'; b.onclick = () => navigator.clipboard.writeText(u).then(() => b.textContent = u + ' ✓', () => {}); document.querySelector('.hero')?.append(d); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

  // Gumb za instalaciju, dok Nightwave nije instaliran
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); if (document.querySelector('#inst')) return;
    const b = document.createElement('button'); b.id = 'inst'; b.textContent = localStorage.nw_lang === 'hr' ? 'Instaliraj Nightwave' : 'Install Nightwave';
    b.onclick = () => { e.prompt(); b.remove(); }; document.querySelector('.hero')?.append(b); document.querySelector('.hero').classList.contains('hidden') && document.body.append(b); });

  // Netlifyjeva skripta za oznaku stoji na kraju stranice, pa je vidimo tek kad je sve učitano
  addEventListener('DOMContentLoaded', () => document.documentElement.classList.toggle('nfb', !!document.querySelector('script[data-nf-variant="public"]')));
}
