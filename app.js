// Nightwave: lagani Spotify player (Web API + Web Playback SDK) s DistroKids info.
const $ = s => document.querySelector(s);
// Android app: Samsung uštedom/"Ukloni animacije" javlja reduced-motion, a vlasnik animacije želi; na desktopu poštuj postavku.
const noMotion = () => !window.NWAndroid && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SP = 'https://api.spotify.com/v1', DK = ''; // /api/* prosljeđuje na distro.kids: server.py, a na webu functions/api/
const REDIRECT = location.origin + location.pathname;
const SCOPES = 'streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state user-library-read user-library-modify user-read-recently-played user-top-read user-follow-read user-follow-modify playlist-read-private playlist-read-collaborative playlist-modify-private playlist-modify-public';
const cfg = JSON.parse(localStorage.nw_cfg || '{}');           // {clientId, dkKey}
if (!cfg.aiDs) { cfg.aiDs = 1; if (!cfg.aiKey?.startsWith('sk-ant')) cfg.aiKey = cfg.aiModel = ''; localStorage.nw_cfg = JSON.stringify(cfg); } // 0.21.0: stari ključ i model bili su za drugi servis
// vlasnikov Spotify app (Client ID nije tajna); stari ID s prvog računa zamijeni i odjavi
if (!cfg.clientId || cfg.clientId === '1938117c9c8647f5a03407dfe73a8a7d') cfg.clientId = 'be557cbfb51244628f234b7ac7a7f233';
if (localStorage.nw_cid !== cfg.clientId) { localStorage.removeItem('nw_tok'); localStorage.nw_cid = cfg.clientId; } // token vrijedi samo za svoj app
if (localStorage.nw_scopes !== SCOPES) localStorage.removeItem('nw_tok'); // nove dozvole traže ponovnu prijavu
let tok = JSON.parse(localStorage.nw_tok || 'null');           // {access, refresh, exp}
let player, deviceId, state, tracks = [], ctx = null, curId = null, me = null, pls = [], view = 'search';
const liked = new Set();
// Veza s Nightwaveom na drugom uređaju (0.20.0), objašnjena u odjeljku "PC ↔ mobitel".
// rem: zvuk je na drugom uređaju, a mi smo daljinski | own: zvuk je kod nas | ok: druga strana odgovara | local: naš player | away: Spotify svira na trećem uređaju
const LK = { sock: false, ok: false, rem: false, own: false, said: false, peer: null, snap: null, name: '', n: 0, nAt: 0, got: 0, sig: '', shut: 0, local: null, far: null, away: null };

// Jezik: engleski je zadani, hrvatski je prijevod (ključ = engleski tekst).
const L = localStorage.nw_lang || 'en';
const HR = {"Playback": "Reprodukcija", "Off": "Isključeno", "Crossfade": "Crossfade", "The song fades out and the next one fades in.": "Pjesma se na kraju stiša, a iduća se pojača.", "Search": "Pretraga", "Liked songs": "Lajkane pjesme", "Recently played": "Nedavno slušano", "Queue": "Red čekanja", "Playlists": "Playliste", "New playlist": "Nova playlista", "Settings": "Postavke", "Your music,": "Tvoja glazba,", "without the noise.": "bez buke.", "Log in with Spotify. Add your DistroKids key in Settings.": "Prijavi se sa Spotifyjem. DistroKids ključ dodaj u Postavke.", "Log in with Spotify": "Prijavi se sa Spotifyjem", "Song, artist, link…": "Pjesma, izvođač, link…", "Nothing playing": "Ništa ne svira", "Like": "Lajkaj", "Unlike": "Makni lajk", "Previous": "Prethodna", "Play/Pause": "Play/Pauza", "Next": "Sljedeća", "Position": "Pozicija", "Volume": "Glasnoća", "Language": "Jezik", "Redirect URI for the Spotify Developer Dashboard:": "Redirect URI za Spotify Developer Dashboard:", "DistroKids API key (optional)": "DistroKids API ključ (neobavezno)", "Test key": "Testiraj ključ", "Theme": "Tema", "Last played": "Zadnje slušano", "Up next": "Sljedeća", "Songs": "Pjesme", "Artists": "Izvođači", "Play something first": "Prvo pusti pjesmu", "Your own color": "Tvoja boja", "Pick one color and the app makes the other three (golden ratio).": "Izaberi jednu boju, a app napravi ostale tri (zlatni rez).", "Accent 1": "Akcent 1", "Accent 2": "Akcent 2", "Background": "Pozadina", "Default": "Zadano", "Log out": "Odjava", "Save": "Spremi", "Close": "Zatvori", "Cancel": "Odustani", "More": "Više", "Enter your Spotify Client ID first.": "Prvo upiši Spotify Client ID.", "Login failed": "Prijava nije uspjela", "Not logged in": "Nisi prijavljen", "Spotify does not allow this account in the app (Client ID {0}…). The email of the account you logged in with must be in User Management. Settings → Log out, then log in with the right account.": "Spotify ne pušta ovaj račun u app (Client ID {0}…). Email računa s kojim si prijavljen mora biti u User Management. Postavke → Odjava pa se prijavi pravim računom.", "No DistroKids key": "Nema DistroKids ključa", "Start the player with Nightwave.exe or start.bat (needed for DistroKids)": "Pokreni player preko Nightwave.exe ili start.bat (treba za DistroKids)", "Spotify Premium is required.": "Potreban je Spotify Premium.", "Player is still connecting, try again in a second.": "Player se još spaja, probaj za sekundu.", "Nothing here.": "Ništa ovdje.", "Loading…": "Učitavam…", "Spotify doesn't let apps read songs from playlists you don't own. Save it as your own playlist and try again.": "Spotify ne da čitati pjesme iz playlista koje nisu tvoje. Spremi je kao svoju playlistu pa probaj.", "Added to liked ♥": "Dodano u lajkane ♥", "Removed from liked": "Maknuto iz lajkanih", "My playlist": "Moja playlista", "Created playlist \"{0}\"": "Napravljena playlista \"{0}\"", "Added to {0}": "Dodano u {0}", "playlist": "playlistu", "Removed from playlist": "Maknuto iz playliste", "Rename playlist": "Preimenuj playlistu", "Delete \"{0}\" from your library?": "Izbrisati \"{0}\" iz tvoje biblioteke?", "Playlist deleted": "Playlista izbrisana", "Play": "Pusti", "Add to queue": "Dodaj u red čekanja", "Added to queue": "Dodano u red", "Add to playlist": "Dodaj u playlistu", "Remove from this playlist": "Makni iz ove playliste", "Copy link": "Kopiraj link", "Link copied": "Link kopiran", "Total {0} · average {1}/day": "Ukupno {0} · prosjek {1}/dan", "Released": "Izdano", "Tracks on album": "Pjesama na albumu", "P line": "P linija", "C line": "C linija", "yes": "da", "no": "ne", "Duration": "Trajanje", "Add a DistroKids key in Settings for distributor, credits and streams.": "Dodaj DistroKids ključ u Postavke za distributera, kredite i streamove.", "No data.": "Nema podataka.", "Distributor": "Distributer", "Credits": "Krediti", "Streams, last 28 days": "Streamovi, zadnjih 28 dana", "Saved ✓": "Spremljeno ✓", "Saved ✓ DistroKids key works": "Spremljeno ✓ DistroKids ključ radi", "Saved, but DistroKids: ": "Spremljeno, ali DistroKids: ", "Checking…": "Provjeravam…", "Key works ✓": "Ključ radi ✓", "Doesn't work: ": "Ne radi: ", "Rename": "Preimenuj", "Delete": "Izbriši", "Remove from library": "Makni iz biblioteke", "Album": "Album", "{0} songs": "{0} pjesama", "Playlist": "Playlista", "Artists": "Izvođači", "Artist": "Izvođač", "Albums": "Albumi", "Songs": "Pjesme", "Search for songs, artists and albums, or paste a Spotify link.": "Traži pjesme, izvođače i albume ili zalijepi Spotify link.", "Good morning": "Dobro jutro", "Good afternoon": "Dobar dan", "Good evening": "Dobra večer", "Jump back in": "Nastavi slušati", "Your top songs": "Tvoje top pjesme", "Your top artists": "Tvoji top izvođači", "Your playlists": "Tvoje playliste", "Home": "Početna", "Filter": "Filtriraj", "Sort": "Sortiraj", "Custom order": "Zadani redoslijed", "Title": "Naslov", "Date added": "Datum dodavanja", "Following": "Pratiš", "Follow": "Prati", "Unfollowed": "Više ne pratiš", "Popular": "Popularno", "Single": "Singl", "Go to {0}": "Idi na {0}", "Go to album": "Idi na album", "No lyrics found for this song.": "Za ovu pjesmu nema teksta.", "Mini player needs a newer Chrome or Edge.": "Mini player treba noviji Chrome ili Edge.", "Now playing": "Sada svira", "Lyrics": "Tekst", "Mini player": "Mini player", "Optional": "Neobavezno", "today's limit is used up, back tomorrow": "današnji limit je potrošen, sutra opet radi", "AI today: {0} of {1} ¢": "AI danas: {0} od {1} ¢", "today's DistroKids lookups are used up": "današnji DistroKids upiti su potrošeni", "Unknown": "Nepoznat", "Copy": "Kopiraj", "Copied ✓": "Kopirano ✓", "Uploaded": "Uploadano", "Streams": "Streamovi", "Not on Spotify anymore": "Više nije na Spotifyju", "in 28 days": "u 28 dana", "a day": "dnevno", "Available": "Dostupno", "Worldwide": "Svugdje", "{0} total · {1} in 28 days · average {2}/day": "Ukupno {0} · {1} u 28 dana · prosjek {2} dnevno", "{0} of {1} lookups left today": "Danas još {0} od {1} upita", "no answer right now, try again later": "trenutačno nema odgovora, probaj kasnije", "AI is analyzing the song…": "AI analizira pjesmu…", "Analyzing lyrics": "Analiziram tekst", "AI key (optional)": "AI ključ (neobavezno)", "AI reads the lyrics and makes the cards on the lyrics screen. A key is built in, so leave this empty. Paste your own DeepSeek or Anthropic (sk-ant…) key only to replace it.": "AI čita tekst i radi kartice na ekranu s tekstom. Ključ je već ugrađen, pa ovo ostavi prazno. Svoj DeepSeek ili Anthropic (sk-ant…) ključ zalijepi samo ako ga želiš zamijeniti.", "Start the player with Nightwave.exe": "Pokreni player preko Nightwave.exe", "Shows \"Listening to …\" on your Discord profile. Create an app called Nightwave at discord.com/developers/applications and paste its Application ID.": "Prikazuje \"Listening to …\" na tvom Discord profilu. Napravi app imena Nightwave na discord.com/developers/applications i zalijepi njegov Application ID.", "Shortcuts: Space play/pause · ←/→ seek 10 s · Shift+←/→ previous/next · ↑/↓ volume · L like · S shuffle · R repeat · / search · N now playing · M mini player": "Prečaci: razmak play/pauza · ←/→ premotaj 10 s · Shift+←/→ prethodna/sljedeća · ↑/↓ glasnoća · L lajk · S shuffle · R repeat · / pretraga · N sada svira · M mini player"};
const T = (s, ...a) => (L === 'hr' ? HR[s] ?? s : s).replace(/\{(\d)\}/g, (_, i) => a[i]);
Object.assign(HR, { 'Import SoundCloud playlist': 'Uvezi SoundCloud playlistu', 'SoundCloud playlist or likes link': 'Link SoundCloud playliste ili lajkova' });
Object.assign(HR, { 'Starting Spotify…': 'Palim Spotify…', 'Open the Spotify app on this phone, log in with the same account, then try again.': 'Otvori Spotify app na ovom mobitelu, prijavi se istim računom pa probaj opet.', 'Menu': 'Izbornik', 'Liked': 'Lajkano' });
Object.assign(HR, { 'Repeat off': 'Ponavljanje isključeno', 'Repeat all': 'Ponavljaj sve', 'Repeat one': 'Ponavljaj jednu', 'Shuffle on': 'Nasumično uključeno', 'Shuffle off': 'Nasumično isključeno', 'Press Play to start SoundCloud.': 'Pritisni Play da krene SoundCloud.', 'SoundCloud likes': 'SoundCloud lajkovi', "SoundCloud links": "SoundCloud linkovi", "Paste a SoundCloud link in Search and it plays here through SoundCloud's own player.": "Zalijepi SoundCloud link u Pretragu i svira ovdje preko SoundCloudovog playera.", "Play from SoundCloud": "Pusti sa SoundClouda", "SoundCloud link": "SoundCloud link", "Paste a SoundCloud link in Search. Songs you play are saved here.": "Zalijepi SoundCloud link u Pretragu. Pjesme koje pustiš spremaju se ovdje.", "SoundCloud links are off in Settings.": "SoundCloud linkovi su isključeni u Postavkama.", "SoundCloud player didn't load.": "SoundCloud player se nije učitao.", "Remove": "Makni", "Nightwave playlist": "Nightwave playlista", "New Nightwave playlist": "Nova Nightwave playlista", "Spotify playlist": "Spotify playlista", "Nightwave playlist (Spotify + SoundCloud)": "Nightwave playlista (Spotify + SoundCloud)", "My mix": "Moj mix", "Nightwave playlists": "Nightwave playliste", "Spotify playlists": "Spotify playliste", "Saved in this app, mixes Spotify and SoundCloud": "Spremljeno u appu, miješa Spotify i SoundCloud", "Add songs with right click → Add to playlist.": "Dodaj pjesme desnim klikom → Dodaj u playlistu.", "Import as Nightwave playlist": "Uvezi kao Nightwave playlistu", "Importing…": "Uvozim…", "Imported {0} songs ✓": "Uvezeno {0} pjesama ✓", "Nothing to import from this link.": "Na ovom linku nema pjesama za uvoz." });
const IC = {"play": "<svg viewBox=\"0 0 24 24\"><path d=\"M7.5 6.6c0-1.4 1.5-2.2 2.7-1.5l8.3 5.4c1.1.7 1.1 2.3 0 3l-8.3 5.4c-1.2.7-2.7-.1-2.7-1.5z\"/></svg>", "pause": "<svg viewBox=\"0 0 24 24\"><path d=\"M7 5.5A1.5 1.5 0 0 1 8.5 4h1A1.5 1.5 0 0 1 11 5.5v13A1.5 1.5 0 0 1 9.5 20h-1A1.5 1.5 0 0 1 7 18.5zm6 0A1.5 1.5 0 0 1 14.5 4h1A1.5 1.5 0 0 1 17 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5z\"/></svg>", "prev": "<svg viewBox=\"0 0 24 24\"><path d=\"M6 6a1 1 0 0 1 2 0v12a1 1 0 0 1-2 0zM18 7.2v9.6c0 .9-1 1.4-1.7.9l-6.9-4.8a1.1 1.1 0 0 1 0-1.8l6.9-4.8c.7-.5 1.7 0 1.7.9z\"/></svg>", "next": "<svg viewBox=\"0 0 24 24\"><path d=\"M18 6a1 1 0 0 0-2 0v12a1 1 0 0 0 2 0zM6 7.2v9.6c0 .9 1 1.4 1.7.9l6.9-4.8a1.1 1.1 0 0 0 0-1.8L7.7 6.3C7 5.8 6 6.3 6 7.2z\"/></svg>", "shuffle": "<svg viewBox=\"0 0 24 24\"><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M3 7h3.5c2 0 3.2 1 4.3 2.6l2.4 4.8C14.3 16 15.5 17 17.5 17H21M3 17h3.5c1.3 0 2.3-.5 3.1-1.3M14.4 8.3C15.2 7.5 16.2 7 17.5 7H21M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5\"/></svg>", "repeat": "<svg viewBox=\"0 0 24 24\"><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19M16 3l3 3-3 3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5M8 21l-3-3 3-3\"/></svg>"};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fmt = ms => { const s = Math.floor((ms || 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const toast = (m, kind = /✓|♥/.test(m) ? 'ok' : '', x) => { if (Date.now() - webDo.at < 8000) webSend({ k: 'say', t: m, err: kind === 'err' }); const t = $('#toast'), txt = m.replace(/\s*✓\s*/, ' ').trim(); t.textContent = txt;
  if (x) t.innerHTML = `<img src="${esc((x.src === 'sc' ? scArt(x.art) : x.art) || '')}" alt=""><span><b>${esc(x.title)}</b><small>${esc(txt)}</small></span>`, kind += ' song';
  t.className = 'toast on ' + kind; clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2500 + m.length * 40); };
const b64url = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// ---------- Spotify auth (PKCE, bez client secreta) ----------
async function login() {
  if (!cfg.clientId) return openSettings(T('Enter your Spotify Client ID first.'));
  const v = b64url(crypto.getRandomValues(new Uint8Array(48)));
  localStorage.nw_pkce = v; // localStorage: na Androidu se prijava radi u Chromeu, a app proces može biti ugašen u međuvremenu
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
  location = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({ client_id: cfg.clientId, response_type: 'code', redirect_uri: REDIRECT, code_challenge_method: 'S256', code_challenge: challenge, scope: SCOPES, show_dialog: 'true' }); // show_dialog: da se vidi i može promijeniti račun
}
async function tokenReq(params) {
  const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: cfg.clientId, ...params }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || j.error || T('Login failed'));
  tok = { access: j.access_token, refresh: j.refresh_token || tok?.refresh, exp: Date.now() + (j.expires_in - 60) * 1000 };
  localStorage.nw_tok = JSON.stringify(tok); localStorage.nw_scopes = SCOPES;
}
async function token() {
  if (!tok) throw new Error(T('Not logged in'));
  // Jedno osvježavanje za sve zahtjeve: Spotify mijenja refresh token pri svakom korištenju, pa bi paralelna osvježavanja izgubila prijavu.
  if (Date.now() > tok.exp) await (token.p ||= tokenReq({ grant_type: 'refresh_token', refresh_token: tok.refresh }).catch(e => {
    if (/invalid|revoked|expired/i.test(e.message)) { localStorage.removeItem('nw_tok'); tok = null; $('#content').classList.add('hidden'); $('#login').classList.remove('hidden'); }
    throw e; }).finally(() => { token.p = null; }));
  if (!tok) throw new Error(T('Not logged in'));
  return tok.access;
}
let spVia = false; let spWait = 0; // Spotify 429: svi zahtjevi pričekaju koliko Spotify kaže (Retry-After), umjesto da ga i dalje zatrpavaju
async function sp(path, opts = {}, retry = true) {
  if (spWait > Date.now()) await new Promise(r => setTimeout(r, spWait - Date.now()));
  const o = { signal: AbortSignal.timeout?.(20000), ...opts, headers: { Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' } };
  let r; try { r = await fetch((spVia ? '/sp' : SP) + path, o); }
  catch (e) { // Chrome zna odbiti Spotifyjeve odgovore samo za ovu adresu (0.25.1): tada ide preko exea. Samo GET, da se naredba ne izvrši dvaput.
    if (spVia || e.name !== 'TypeError' || (o.method || 'GET') !== 'GET') throw e;
    r = await fetch('/sp' + path, o).catch(() => null); if (!r?.headers.get('X-Nightwave')) throw e; // APK, PWA i exe bez mreže nemaju to zaglavlje
    spVia = true; }
  if (r.status === 401 && retry) { tok.exp = 0; return sp(path, opts, false); }
  if (r.status === 429) { const ra = Math.max(1, +r.headers.get('Retry-After') || 3); spWait = Math.max(spWait, Date.now() + ra * 1000);
    if (retry && ra <= 15) return sp(path, opts, false);
    throw new Error(T('Spotify is busy, try again in {0} s.', ra)); }
  if (r.status === 204 || r.status === 202) return null;
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch {}
  // Spotify neke 403 greške (npr. korisnik nije u User Management) šalje kao običan tekst
  if (r.status === 403 && /not be registered/.test(txt)) throw new Error(T('Spotify does not allow this account in the app (Client ID {0}…). The email of the account you logged in with must be in User Management. Settings → Log out, then log in with the right account.', cfg.clientId.slice(0, 6)));
  if (!r.ok) throw new Error(`Spotify ${r.status} na ${path.split('?')[0]}: ${j?.error?.message || txt.slice(0, 200) || r.statusText}`);
  return j;
}
// Pozadinski upiti idu jedan po jedan s razmakom. Inače Spotify zbog previše zahtjeva (429) blokira i ono što vlasnik baš čeka.
let bgLine = Promise.resolve();
const spBg = path => bgLine = bgLine.catch(() => {}).then(async () => { await new Promise(r => setTimeout(r, Math.max(350, spWait - Date.now() + 200))); return sp(path); });
// Veće liste čuvamo u Cache Storageu: localStorage ima 5 MB, pa se velika biblioteka tamo uopće nije spremila
const disk = { get: async k => { try { return await (await (await caches.open('nw')).match('/mem/' + encodeURIComponent(k)))?.json(); } catch {} },
  put: async (k, d) => { try { await (await caches.open('nw')).put('/mem/' + encodeURIComponent(k), new Response(JSON.stringify(d))); } catch {} } };
async function logout() { if (LK.ok) linkSend('bg'); try { await caches.delete('nw'); } catch {} localStorage.removeItem('nw_likedmem'); localStorage.removeItem('nw_tok'); tok = null; player?.disconnect(); location.reload(); }

// ---------- DistroKids ----------
// Račun ima 100 upita dnevno za sve (stranica, botovi, API) i automatske provjere distributora mu nisu dopuštene
// (auto_distributor_allowed: false). Zato player pita samo kad se otvori Info, a liste i traka pokazuju što već znamo.
async function dk(path, body) {
  // bez upisanog ključa server (exe, APK) doda ugrađeni; PWA ga nema pa dobije 401
  const key = cfg.dkKey ? { 'X-API-Key': cfg.dkKey } : {}, r = await fetch(DK + path, body ? { method: 'POST', headers: { ...key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { headers: key });
  const j = await r.json().catch(() => null);
  if (r.status === 404 && !j) throw new Error(T('Start the player with Nightwave.exe or start.bat (needed for DistroKids)'));
  if (r.status === 401 && !cfg.dkKey) throw new Error(T('Add a DistroKids key in Settings for distributor, credits and streams.'));
  if (r.status === 429) throw new Error(T("today's DistroKids lookups are used up"));
  if (!r.ok) throw new Error(typeof j?.error === 'string' ? j.error : j?.error?.message || j?.message || j?.detail || `DistroKids ${r.status}`);
  return j;
}
const dkTest = () => dk('/api/account/api-key').then(j => { const d = j?.daily_commands; return d?.limit ? ' ' + T('{0} of {1} lookups left today', d.remaining, d.limit) : ''; });
const trackUrl = id => `https://open.spotify.com/track/${id}`;
// Odgovori se pamte na disku, a isti upit u tijeku se ne šalje dvaput.
const dkWait = {};
function dkGet(path, id, days, extra) {
  const k = 'dk' + path + '/' + id;
  return dkWait[k] ||= (async () => {
    const c = await disk.get(k); if (c && Date.now() - c.t < days * 864e5) return c.j;
    const j = await dk(path, { track_url: trackUrl(id), ...extra }), v = { j, t: Date.now() }; await dkPut(k, v); if (LK.ok) linkSend('dkv', { l: [{ k, v }] }); return j;
  })().finally(() => delete dkWait[k]);
}
// popis zapamćenih odgovora {ključ: vrijeme}, da drugi uređaj zna što mu fali
let dkIdx; const dkAll = () => dkIdx ||= (async () => { const o = {}; try { const c = await caches.open('nw');
  for (const q of await c.keys()) { const k = decodeURIComponent(new URL(q.url).pathname.slice(5)); if (k.startsWith('dk/')) o[k] = (await (await c.match(q)).json()).t; } } catch {} return o; })();
const dkPut = async (k, v) => { await disk.put(k, v); (await dkAll())[k] = v.t; };
const distCache = JSON.parse(localStorage.nw_dist || '{}');
const distName = j => j?.distributor?.name || (j?.unknown_licensor ? T('Unknown') : '—');
const distChip = id => distCache[id] ? `<span class="chip dist">${esc(distCache[id].n)}</span>` : '';
function nowDist(id) { const h = id ? distChip(id) : ''; $('#npDist').classList.toggle('hidden', !h); $('#npDist').textContent = h && distCache[id].n; }
// Podaci o distributoru za Info; ime se odmah pokaže i u listi i u traci.
const licensor = id => dkGet('/api/track/licensor-metadata', id, 30).then(j => {
  distSet({ [id]: { n: distName(j), t: Date.now() } }); cloudSoon(); return j; });
function distSet(o) {
  for (const [id, d] of Object.entries(o)) { if (distCache[id]?.t > d.t) continue; distCache[id] = d;
    document.querySelectorAll(`.tr[data-id="${CSS.escape(id)}"] .dc`).forEach(e => e.innerHTML = distChip(id)); if (curId === id && !SCP.on) nowDist(id); }
  localStorage.nw_dist = JSON.stringify(distCache);
}

// ---------- Web Playback SDK ----------
// Mobitel od 0.24.0 svira sam kao i PC. spApp = zvuk ipak daje Spotify app: kad mobitel ne da zaštićeni zvuk (Widevine) ili kad je tako odabrano u izborniku uređaja.
let spApp = !!window.NWAndroid, sdkUp = null;
const drmOk = () => Promise.race([new Promise(f => setTimeout(f, 8000, 'Widevine: timeout')), (async () => {
  try { await (await navigator.requestMediaKeySystemAccess('com.widevine.alpha', [{ initDataTypes: ['cenc'], audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }] }])).createMediaKeys(); return ''; }
  catch (e) { return 'Widevine: ' + (e.message || e.name); } })()]);
function loadSdk() {
  if (!window.NWAndroid) return startSdk();
  if (cfg.spApp) return loadRemote();
  let done, timer; sdkUp = new Promise(f => done = f); // dodir na pjesmu dok se player još spaja čeka ovo (needDev)
  const fail = why => {
    if (spApp) return; clearTimeout(timer); spApp = true; localStorage.nw_sdkerr = why;
    const p = LK.local, t = player === p && state && !state.paused && !SCP.on && state.track_window.current_track; p?.disconnect(); deviceId = null; loadRemote(); done();
    if (!LK.rem) { state = null; renderNow(); } toast(T('This phone would not let Nightwave play Spotify by itself, so the Spotify app plays it.'), 'err'); if (t) needDev().then(d => d && player.play(t, Q?.ctx));
  };
  spApp = false;
  drmOk().then(why => { if (why) return fail(why); timer = setTimeout(fail, 15000, 'Spotify player: timeout'); startSdk(fail, () => { clearTimeout(timer); delete localStorage.nw_sdkerr; done(); }); });
}
function startSdk(fail, up) {
  window.onSpotifyWebPlaybackSDKReady = () => {
    if (window.NWAndroid && spApp) return; // stiglo prekasno, već vodimo Spotify app
    const p = LK.local = new Spotify.Player({ name: window.NWAndroid ? 'Nightwave Mobile' : 'Nightwave', getOAuthToken: cb => token().then(cb, e => toast(e.message, 'err')), volume: volGain($('#vol').value) });
    if (!LK.rem) player = p; p.addListener('ready', ({ device_id }) => { deviceId = device_id; p.setVolume(volGain(localStorage.nw_vol ?? 60)); up?.(); });
    deskPlayer(p);
    if (fail) { let ok = false; // zvuk je barem jednom krenuo: kasnija greška je samo ta pjesma, a ne mobitel
      p.addListener('player_state_changed', s => ok ||= !!s && !s.paused && s.position > 0);
      p.addListener('initialization_error', e => fail(e.message)); p.addListener('playback_error', e => ok || fail(e.message));
      document.addEventListener('pointerup', () => p.activateElement?.(), { once: true }); }
    for (const ev of ['initialization_error', 'authentication_error', 'account_error', 'playback_error'])
      if (!fail || !/^(init|play)/.test(ev)) p.addListener(ev, ({ message }) => toast(ev === 'account_error' ? T('Spotify Premium is required.') : message));
    p.addListener('autoplay_failed', () => { if (window.NWAndroid) return toast(T('Tap Play once more.'), 'err'); const t = 'The browser on your PC blocked the sound. Click once in Nightwave on the PC.'; toast(T(t), 'err'); if (LK.ok) linkSend('say', { t }); });
    p.connect();
  };
  const s = document.createElement('script'); s.src = 'https://sdk.scdn.co/spotify-player.js'; if (fail) s.onerror = () => fail('Spotify player: no internet'); document.head.append(s);
}
// PC: Next/Prev kao na mobitelu (0.19.0). SDK javi novo stanje tek kad pjesma krene, pa ekran odmah pokaže traženu pjesmu (want),
// a dojave za druge pjesme se preskaču dok se SDK ne smiri. Tada check() uzme pravo stanje, da ekran i zvuk uvijek kažu isto.
function deskPlayer(p) {
  const raw = { toggle: p.togglePlay.bind(p), resume: p.resume.bind(p), next: p.nextTrack.bind(p), prev: p.previousTrack.bind(p), seek: p.seek.bind(p) }, hist = [];
  let want = null, mine = false, chain = Promise.resolve(), n = 0, exact = 0, back = false, fromQ = null;
  const cur = () => state?.track_window?.current_track;
  const apply = s => {
    if (player !== p) return; const a = cur(), b = s?.track_window?.current_track;
    if (b && !sameT(a, b)) { if (a && !back) { hist.push(a); hist.splice(0, hist.length - 50); } fromQ = null; putVol(+$('#vol').value); } back = false;
    state = s && { ...s, repeat_mode: s.guess ? REP : repReal(s.repeat_mode, s.paused), at: Date.now() }; const k = qIdx(b); if (k >= 0) Q.i = k;
    syncHold(); if (s && !s.paused && SCP.on) scStop(); renderNow(); mixWatch(s);
  };
  p.addListener('player_state_changed', s => {
    if (player !== p) { if (!s || s.paused || Date.now() < LK.shut) return; LK.rem ? linkLeave() : goLocal(); } // sviranje je prebačeno ovamo iz Spotifyja
    if (want && Date.now() < want.until && !sameT(s?.track_window?.current_track, want.t)) return; apply(s); });
  // svira li trenutna pjesma stvarno iz liste koju znamo (a ne iz reda, shufflea ili nečeg puštenog drugdje)
  const onList = t => { const c = state?.context?.uri || ''; return !state?.shuffle && t.uri !== fromQ && qIdx(t) >= 0 && !(/^spotify:(playlist|album|artist):/.test(c) && c !== Q.ctx); };
  // iduća s liste; pjesma koje na listi nema je iz Spotifyjevog reda (dodana npr. s mobitela) i ide prva
  const listNext = (c, s1) => onList(c) && (!s1 || qIdx(s1) >= 0) ? qNext(c) : [];
  // Spotify ima samo komad naše liste, pa bi u krug vrtio taj komad: na kraju liste sami idemo na prvu
  const loopTo = c => REP === 1 && onList(c) && (!Q.ctx || state.context?.uri !== Q.ctx) && !qNext(c).length && Q.items.find(x => !isDead(x)) || null;
  // nakon duge pauze Spotify zaboravi listu i stane iza te pjesme: pusti je ponovno zajedno s listom
  const wake = () => { const c = cur(); if (!c || !state.paused || RET || Date.now() - state.at < 6e5) return false;
    if (MIX.active) { mixGo(MIX.id, MIX.i, 1, curPos()); return true; } if (!onList(c)) return false; go(c, Q.ctx, curPos()); return true; };
  const aim = (t, nx, c, pos = 0) => { want = { t, until: Date.now() + 8000, first: qIdx(t) > 0 && Q.items[Q.ctx ? 0 : qFrom(qIdx(t))] };
    apply({ shuffle: false, repeat_mode: REP, ...state, guess: true, context: { uri: c || '' }, paused: false, position: pos, duration: t.duration_ms, track_window: { current_track: t, next_tracks: nx } }); };
  const settle = (w, ms) => { w.until = Date.now() + ms; setTimeout(async () => {
    if (want !== w) return; const s = await p.getCurrentState().catch(() => null); if (want !== w) return; want = null; const c = s?.track_window?.current_track; if (!c) return;
    if (w.t && w.first && sameT(c, w.first) && !sameT(c, w.t)) { setDead(w.t.id, true); deadToast(); const d = qNext(w.t)[0]; if (d) return go(d); } // lista krenula od prve: tražena se ne može pustiti
    if (w.t && w.next && sameT(c, qNext(w.t)[0])) setDead(w.t.id, true); // SDK ju je sam preskočio
    apply(s); }, ms); };
  // naredbe idu jedna po jedna, a od više brzih klikova po listi pušta se samo zadnja pjesma
  const run = (f, ex) => { const w = want, k = ++n; if (ex) exact = k; return chain = chain.then(async () => { if (k < exact) return; await f(); if (want === w) settle(w, ex ? 2000 : w.t ? 1200 : 700); }).catch(e => { want = null; toast(e.message, 'err'); }); };
  const start = (t, c, pos) => { mine = true; const j = playIn(t, c, pos); mine = false; return j; };
  const go = (t, c = Q?.ctx, pos = 0) => { aim(t, state?.shuffle ? [] : qNext(t), c, pos); return run(() => start(t, c, pos), true); };
  const prevOf = () => { const c = cur(); return !c ? null : onList(c) ? Q.items.slice(0, qIdx(c)).findLast(x => !isDead(x)) : hist.findLast(x => !sameT(x, c)); };
  Object.assign(p, {
    togglePlay: async () => wake() || raw.toggle(), resume: async () => wake() || raw.resume(),
    sync: () => p.getCurrentState().then(s => { want = null; apply(s); }, () => {}),
    clear() { if (mine) return; if (want?.hold) { want.hold = false; settle(want, 4000); } else want = null; }, // nešto drugo je pušteno
    // kreće SoundCloud: zakašnjela dojava ili naredba Spotifyja ga ne smije ugasiti, a Spotify koji ipak krene stane
    quiet() { exact = ++n; const w = want = { until: Date.now() + 1500 }; if (state) state = { ...state, paused: true };
      setTimeout(async () => { if (want !== w) return; want = null; const s = await p.getCurrentState().catch(() => null); if (!want && SCP.on && s && !s.paused) p.pause(); }, 1500); },
    play: (t, c, pos) => go(t, c, pos),
    show(t, nx = [], pos = 0) { if (!t) return; aim(t, nx, undefined, pos); want.hold = true; want.first = null; },
    peekPrev: () => prevOf() || null,
    context: () => state?.context?.uri || null,
    one(t) { aim(t, []); fromQ = t.uri; return run(() => { mine = true; const j = sendPlay({ uris: [t.uri] }); mine = false; return j; }, true); }, // pjesma iz našeg reda; što ide poslije vodi RET
    // SDK zna samo iduće dvije pjesme; ostatak je naša lista ili Spotifyjev red (far, dohvaća ga renderNow)
    more() { const c = cur(), nt = state?.track_window?.next_tracks || []; if (!c) return []; const l = listNext(c, nt[0]); return l.length ? l : p.far?.id === c.id && p.far.q.length ? p.far.q : nt; },
    seek(ms) { if (state) { state = { ...state, position: ms, at: Date.now() }; tick(); } return raw.seek(ms); },
    nextTrack() {
      const c = cur(); if (!c) return raw.next();
      const nt = state.track_window.next_tracks || [], l = nt.filter(x => !sameT(x, c) && !isDead(x)), ln = listNext(c, l[0])[0] || (!l[0] || qIdx(l[0]) >= 0) && loopTo(c), nx = ln || l[0];
      if (!nx) { want = { until: Date.now() + 8000 }; return run(raw.next); }
      if (ln && !(!want && sameT(nt[0], ln))) return go(ln);
      aim(nx, ln ? qNext(ln) : l.slice(1), state.context?.uri); want.next = !!ln; return run(raw.next); },
    previousTrack() {
      const c = cur(), t = prevOf(); if (!c) return raw.prev(); if (!t) return onList(c) ? p.seek(0) : raw.prev();
      back = true; if (onList(c)) return go(t);
      const late = curPos() > 2500; hist.length = hist.lastIndexOf(t); aim(t, [c, ...state.track_window.next_tracks || []], state.context?.uri);
      return run(async () => { if (late) await raw.seek(0); await raw.prev(); }); },
  });
  // Spotify dobije najviše 100 pjesama odjednom: na kraju tog dijela nastavi listu
  setInterval(() => { const c = player === p && cur(); if (!c || want || SCP.on || takeover() || MIX.active || state.paused || REP === 2 || curPos() <= state.duration - 700 || !onList(c)) return;
    const nt = state.track_window.next_tracks?.[0], nx = qNext(c)[0] || loopTo(c);
    if (nx && (!nt || REP && (!Q.ctx || state.context?.uri !== Q.ctx) && qIdx(nt) >= 0 && !sameT(nt, nx))) go(nx); }, 300);
}
// ---------- Android: Spotify Connect ----------
// Kad je spApp, na mobitelu svira Spotify app (Premium), a Nightwave ga vodi preko Web API-ja.
// player glumi SDK (isti API i isti oblik stanja), pa ostatak appa ne zna razliku.
// Q = lista iz koje svira trenutna pjesma. Spotify je nakon mirovanja zaboravi, a pjesma puštena sama (uris: [jedna])
// nema ni prethodnu ni sljedeću pa se vrti u krug. Zato listu pamtimo mi, i svako puštanje ide s njom.
let Q = (() => { try { return JSON.parse(localStorage.nw_q || 'null'); } catch { return null; } })();
// ---------- Pjesme koje Spotify ne može pustiti (0.17.0) ----------
// Kontekst s takvom pjesmom Spotify pokrene od početka, pa ih moramo znati unaprijed. DEAD ostaje spremljen, provjera ide jednom po paljenju.
let DEAD = {}; try { DEAD = JSON.parse(localStorage.nw_dead || '{}'); } catch {}
const ALIVE = (() => { try { const a = JSON.parse(localStorage.nw_alive); if (Date.now() - a.t < 7 * 864e5) return a; } catch {} return { t: Date.now(), ids: [] }; })(); let deadOff = false;
const deadSeen = new Set(ALIVE.ids), tid = t => t?.id || t?.uri?.split(':')[2];
const isDead = t => !!t && t.src !== 'sc' && (!!DEAD[tid(t)] || t.is_playable === false || /^spotify:local:/.test(t.uri || ''));
const deadToast = () => toast(T("Spotify can't play this song."), 'err');
function setDead(id, on) {
  if (!!DEAD[id] === on) return; if (on) DEAD[id] = 1; else delete DEAD[id];
  try { localStorage.nw_dead = JSON.stringify(DEAD); } catch {}
  document.querySelectorAll('[data-id]').forEach(e => e.dataset.id === id && e.classList.toggle('dead', on)); paintQ(true);
}
// market=from_token vraća is_playable. Zaseban upit, jer s marketom u samoj listi Spotify zna zamijeniti id pjesme.
async function checkDead(l) { // zove se samo za pjesme koje se vide ili su iduće na redu, ne za cijelu listu
  if (deadOff) return;
  const ids = [...new Set(l.filter(t => t?.uri?.startsWith('spotify:track:')).map(tid))].filter(id => !deadSeen.has(id)); ids.forEach(id => deadSeen.add(id));
  for (let i = 0; i < ids.length; i += 50) {
    const part = ids.slice(i, i + 50), j = await spBg(`/tracks?market=from_token&ids=${part.join(',')}`).catch(e => { if (/Spotify 4\d\d/.test(e.message)) deadOff = true; });
    if (!j?.tracks?.some(Boolean)) return part.concat(ids.slice(i + 50)).forEach(id => deadSeen.delete(id));
    part.forEach((id, k) => setDead(id, !j.tracks[k] || j.tracks[k].is_playable === false));
    ALIVE.ids = [...deadSeen].slice(-5000); try { localStorage.nw_alive = JSON.stringify(ALIVE); } catch {}
  }
}
const slimT = t => ({ id: t.id, uri: t.uri, name: t.name, duration_ms: t.duration_ms, artists: (t.artists || []).map(a => ({ id: a.id, name: a.name, uri: a.uri })),
  album: { id: t.album?.id, name: t.album?.name, uri: t.album?.uri, images: [t.album?.images?.[0], t.album?.images?.at(-1)].filter(Boolean) } });
// Na disk ide 400 pjesama oko trenutne (ili 60 ako nema mjesta), u memoriji je cijela lista
const cutQ = (q, n = 400) => { if (!q) return q; const a = Math.max(0, (q.i ?? 0) - (n >> 2)); return { ...q, items: q.items.slice(a, a + n), i: (q.i ?? 0) - a }; };
const keepQ = q => { Q = q; for (const n of [400, 60]) try { localStorage.nw_q = JSON.stringify(cutQ(q, n)); return; } catch {} localStorage.removeItem('nw_q'); };
const setQ = (c, items, i = 0) => keepQ({ ctx: c || null, items: items.map(slimT), i });
const realCtx = c => /^spotify:(playlist|album|artist|user):|:collection$/.test(c || '') ? c : null;
const knownQ = t => { const c = realCtx(player?.context?.()); return qIdx(t) >= 0 && (!c || c === Q.ctx); }; // svira li t iz liste Q
// ---------- Repeat (0.28.2) ----------
// 0 = lista do kraja pa stane, 1 = cijela lista u krug, 2 = jedna pjesma u krug. Pamti ga Nightwave, jer Spotify ne zna za Nightwave playliste i SoundCloud i zaboravi ga kad se app ugasi.
let REP = +localStorage.nw_rep || 0, repOk = false, repAt = 0; // repOk: Spotify je potvrdio naš repeat, pa je svaka kasnija razlika promjena s drugog uređaja
const rep = () => LK.rem || LK.away ? state?.repeat_mode || 0 : REP;
const setRep = n => { REP = n; repOk = false; repAt = Date.now(); try { localStorage.nw_rep = n; } catch {} };
function repReal(n, paused) { // n = što javlja Spotify
  if (LK.rem || LK.away) return n;
  if (n === REP) repOk = true;
  else if (repOk) { setRep(n); repOk = true; }
  else if (!paused && Date.now() - repAt > 5000) { repAt = Date.now(); setTimeout(() => LK.rem || LK.away || SCP.on || setMode({ repeat_mode: REP }), 300); }
  return REP;
}
const qRest = () => Q ? Q.items.slice((Q.i ?? -1) + 1, (Q.i ?? -1) + 61).filter(x => !isDead(x)) : []; // nastavak liste iza zadnje svirane
const sameT = (a, b) => !!a && !!b && (a.id === b.id || a.name === b.name && a.artists?.[0]?.name === b.artists?.[0]?.name); // Spotify zna vratiti istu pjesmu pod drugim id-em
// Ista pjesma zna biti na listi više puta: uzmi onu najbližu mjestu na kojem smo, inače Next/Prev odlete na drugi kraj liste
const qIdx = t => { if (!t || !Q) return -1; const own = Q.items.indexOf(t), at = Q.i ?? 0; if (own >= 0) return own;
  const near = f => Q.items.reduce((b, x, k) => f(x) && (b < 0 || Math.abs(k - at) <= Math.abs(b - at)) ? k : b, -1), k = near(x => x.id === t.id); return k >= 0 ? k : near(x => sameT(x, t)); };
const qNext = t => { const i = qIdx(t); return i < 0 ? [] : Q.items.slice(i + 1, i + 60).filter(x => !isDead(x)).slice(0, 20); };
const qFrom = i => Math.max(0, Math.min(i - 30, Q.items.length - 100)); // početak komada od 100 koji dobije Spotify; kraća lista ide cijela
function bodyFor(t, c) {
  let i = qIdx(t);
  // Lajkane iz Spotifyja su kontekst koji API ne zna uvijek pustiti od određene pjesme, pa uzmi našu spremljenu listu
  if (i < 0 && /:collection$/.test(c || '')) { const k = (likedMem || []).findIndex(x => sameT(x, t)); if (k >= 0) { setQ(null, likedMem, k); i = qIdx(t); } }
  // offset po uri-ju uvijek pogodi prvu od duplih, pa takvu listu pošalji kao popis
  if (i >= 0 && (!Q.ctx || Q.items.filter(x => x.uri === Q.items[i].uri).length > 1)) { const a = qFrom(i), it = Q.items[i], l = Q.items.slice(a, a + 100).filter(x => x === it || !isDead(x)); return { uris: l.map(x => x.uri), offset: { position: l.indexOf(it) } }; }
  if (i >= 0) return { context_uri: Q.ctx, offset: { uri: Q.items[i].uri } };
  return c ? { context_uri: c, offset: { uri: t.uri } } : { uris: [t.uri, ...qRest().map(x => x.uri)] };
}
async function sendPlay(b) {
  repOk = false;
  player?.clear?.();
  const put = () => sp(`/me/player/play?device_id=${LK.away?.id || deviceId}`, { method: 'PUT', body: JSON.stringify(b) });
  try { await put(); } catch (e) { if (/404|NO_ACTIVE_DEVICE|not found/i.test(e.message) && player?.ensure && await player.ensure()) await put(); else throw e; }
}
// pusti pjesmu unutar njezine liste; ako Spotify odbije kontekst, pusti iste pjesme kao običan popis
async function playIn(t, c, pos = 0) {
  const at = pos > 0 ? { position_ms: Math.round(pos) } : {}, rest = (qIdx(t) >= 0 ? qNext(t) : qRest()).map(x => x.uri);
  try { await sendPlay({ ...bodyFor(t, c), ...at }); }
  catch (e) { await sendPlay({ uris: [t.uri, ...rest], ...at }).catch(() => toast(e.message, 'err')); }
}

function loadRemote() {
  const pc = !spApp, on = {}, emit = s => player === self && (on.player_state_changed || []).forEach(f => f(s)); // na PC-u isti player vodi Spotify koji svira drugdje
  if (!pc) repOk = true; // Spotify app sam pamti repeat
  let polled = 0; // kad je zadnji put nešto stvarno sviralo
  let next = [], lastId = null, lastItem = null, key = '', busy = 0, back = false, want = null, ctxUri = null, lastCtx = null, seeded = false, nextOk = false, tries = 0, target = null, chain = Promise.resolve(), fromQ = null, hush = 0, seekAt = 0; // back: prevs je već ažuriran optimistički
  // prethodne pjesme {t, c: kontekst} za instant "prev": prev pušta baš tu pjesmu, pa ekran i Spotify uvijek kažu isto
  const prevs = [], older = [], pushPrev = (t, c, q = Q) => { if (t && prevs.at(-1)?.t.id !== t.id) prevs.push({ t, c, q, fq: t === fromQ || sameT(t, fromQ) }); prevs.splice(0, prevs.length - 30); };
  // redoslijed liste znamo, a Spotifyjev red (kasni ili je od prošle liste) nudi pjesmu s drugog kraja iste liste
  const offList = (cur, nx, shuf) => { const n = !shuf && !sameT(cur, fromQ) && qIdx(cur) >= 0 && qNext(cur)[0]; return !!n && (!nx || qIdx(nx) >= 0 && !sameT(nx, n)); };
  const serial = f => chain = chain.then(f, f); // naredbe idu Spotifyju jedna po jedna, da se brzi swipeovi ne preteknu
  const posNow = () => state ? state.position + (state.paused ? 0 : Date.now() - state.at) : 0;
  // skoči na točno određenu pjesmu: ekran odmah, Spotify u pozadini (preskoči ako je u međuvremenu odabrana druga)
  function jump(t, c, nx, pos = 0, body) {
    hush = 0; back = true; nextOk = false; tries = 0; target = t; ctxUri = qIdx(t) >= 0 ? Q.ctx : c || null; const w = want = { t, until: Date.now() + 8000, sent: Infinity, first: qIdx(t) > 0 && !body && Q.items[Q.ctx ? 0 : qFrom(qIdx(t))] };
    emit({ shuffle: false, repeat_mode: REP, ...state, paused: false, position: pos, duration: t.duration_ms, track_window: { current_track: t, next_tracks: nx } });
    return serial(async () => { if (target !== t) return; w.sent = Date.now(); await (body ? sendPlay(body).catch(e => toast(e.message, 'err')) : playIn(t, c, pos)); w.until = Date.now() + 4000; [400, 1500].forEach(ms => setTimeout(poll, ms)); });
  }
  // want = optimistički cilj (pjesma/shuffle/repeat): dok Spotify ne potvrdi, poll ne smije vratiti staro stanje na ekran
  const stale = (j, s) => want && Date.now() < want.until && (want.t && j.item.id !== want.t.id && j.item.name !== want.t.name
    || want.shuffle !== undefined && s.shuffle !== want.shuffle || want.repeat !== undefined && s.repeat_mode !== want.repeat);
  // Što Spotify app na ovom mobitelu stvarno svira, od Androida. Točno i kad Spotifyjev web kasni ili nas blokira (429), a tad je ekran ostajao na staroj pjesmi.
  let lag = null, off = 0; // lag: stara pjesma koju web još javlja
  const local = () => { try { return JSON.parse(window.NWAndroid?.spNow?.() || 'null'); } catch { return null; } };
  const isLoc = (n, t) => t.id === n.id || t.name === n.title || Math.abs(t.duration_ms - n.dur) < 100; // ime zna biti prevedeno, a id drugačiji
  async function localCheck() {
    const free = () => player === self && !SCP.on && !LK.away && !busy && !(want && Date.now() < want.until) && Date.now() >= hush && !takeover();
    const cur = state?.track_window?.current_track, n = cur && free() && local(); if (!n) { off = 0; return; }
    if (isLoc(n, cur)) { off = 0; // dok web kasni, i pauzu i mjesto znamo samo odavde
      if (lag && (n.playing === state.paused || Math.abs(posNow() - n.pos) > 2000)) emit({ ...state, paused: !n.playing, position: n.pos }); return; }
    if (!n.playing || ++off < 2) return;
    off = 0; const hit = x => x && (x.id === n.id || x.name === n.title && n.artist.includes(x.artists?.[0]?.name));
    const t = state.track_window.next_tracks.find(hit) || Q?.items.find(hit) || upcoming().map(q => q.x).filter(x => x.uri).map(asTrack).find(hit)
      || spWait < Date.now() && await Promise.race([sp(n.id ? '/tracks/' + n.id : '/search?type=track&limit=5&q=' + encodeURIComponent(n.title + ' ' + n.artist)).then(r => [r, ...r?.tracks?.items || []].find(hit), () => null), new Promise(f => setTimeout(f, 2500))])
      || { nw: true, id: n.id || 'nw:' + n.title, uri: n.id ? 'spotify:track:' + n.id : '', name: n.title, duration_ms: n.dur, artists: [{ name: n.artist }], album: { name: '', images: [] } }; // bez covera, dok web ne proradi
    const m = local(); if (!free() || !m || m.title !== n.title || !sameT(cur, state?.track_window?.current_track)) return;
    if (!back) pushPrev(cur, ctxUri); back = false; lag = cur; lastId = t.id; lastItem = t; lastCtx = ctxUri; nextOk = false; tries = 0; key = '';
    const l = state.track_window.next_tracks, k = l.findIndex(hit); next = k >= 0 ? l.slice(k + 1) : state.shuffle ? [] : qNext(t);
    emit({ ...state, paused: false, position: m.pos, duration: n.dur || t.duration_ms, track_window: { current_track: t, next_tracks: next } });
  }
  async function poll() {
    if (player !== self || spWait > Date.now()) return; // za vrijeme 429 pollovi bi se nagomilali i svi krenuli odjednom, pa opet 429
    const t0 = Date.now(), j = await sp('/me/player').catch(() => undefined); if (j === undefined || busy || player !== self) return;
    const dv = j?.device, here = !dv?.id || dv.id === deviceId || !pc && isPhone(dv); if (j?.is_playing) polled = Date.now();
    if (pc && (!j?.item || here || Date.now() - polled > 3e5)) return goLocal(); // vratilo se na PC ili drugdje više ništa ne svira
    if (!(want && Date.now() < want.until)) LK.away = here || Date.now() - polled > 3e5 || (SCP.on || LK.own) && !j.is_playing ? null : dv; paintDev(); // davno pauziran PC ne smije oteti pjesmu puštenu na mobitelu
    self.far = !here && !LK.away;
    const n = lag && here && j?.item && sameT(j.item, lag) && local(); if (n && !isLoc(n, j.item)) return; lag = null;
    if (!j?.item) { if (key !== 'none') { key = 'none'; emit(null); } return; }
    const s = { paused: !j.is_playing, position: j.progress_ms + (j.is_playing ? Math.min(1000, (Date.now() - t0) / 2) : 0), duration: j.item.duration_ms, shuffle: j.shuffle_state, repeat_mode: { off: 0, context: 1, track: 2 }[j.repeat_state] || 0 };
    // Spotify je umjesto tražene pjesme krenuo od prve na listi: tražena se ne može pustiti. Zapamti to i idi na iduću.
    if (want?.first && !s.paused && (t0 + Date.now()) / 2 - j.progress_ms > want.sent && sameT(j.item, want.first) && !sameT(j.item, want.t)) {
      const d = want.t, n = qNext(d)[0]; setDead(d.id, true); deadToast(); want = null; if (n) return void jump(n, ctxUri, qNext(n)); }
    // /next je Spotify odveo na neku treću pjesmu, a ne na onu koju smo pokazali: vrati na pokazanu
    if (want?.path && Date.now() < want.until && t0 > want.sent + 1200 && !s.paused && ![want.t, ...want.path].some(x => sameT(x, j.item)) && (ctxUri || qIdx(want.t) >= 0)) return void jump(want.t, ctxUri, state.track_window.next_tracks);
    // nakon premotavanja Spotify još malo javlja staro mjesto
    if (Date.now() < seekAt && sameT(j.item, state?.track_window?.current_track) && Math.abs(s.position - posNow()) > 2000) s.position = posNow();
    if (stale(j, s) || !s.paused && Date.now() < hush) return; // hush: tek smo ga pauzirali, a Spotify još javlja da svira
    const fresh = !want || Date.now() >= want.until; // want ostaje do isteka: Spotify zna nakratko vratiti staru pjesmu i nakon potvrde
    if (fresh) want = null;
    ctxUri = j.context?.uri || null;
    if (fresh && Q && !MIX.active && ctxUri !== Q.ctx && !(ctxUri === null && qIdx(j.item) >= 0)) Q = null; // nešto je pušteno drugdje (npr. u Spotifyju)
    if (!seeded) { seeded = true; // nakon paljenja appa: povijest iz Nedavno slušano, da prev radi odmah
      sp('/me/player/recently-played?limit=10').then(r => (r?.items || []).filter(x => x.track?.id !== j.item.id).forEach(x => x.track && older.unshift({ t: x.track, c: x.context?.uri || null, q: null })), () => {}); }
    if (j.item.id !== lastId && !back && lastItem && !SCP.on && takeover() && sameT(lastItem, state?.track_window?.current_track) && posNow() > state.duration - 15000) { // Spotify je sam prešao na iduću prije nas (crossfade, kašnjenje): red ima prednost
      lastId = j.item.id; lastItem = j.item; lastCtx = ctxUri; nextOk = false; tries = 0; return void advance(); }
    if (j.item.id === lastId && fresh) back = false;
    if (j.item.id !== lastId) { if (lastItem && !back) pushPrev(lastItem, lastCtx); back = false;
      lastId = j.item.id; lastItem = j.item; lastCtx = ctxUri; nextOk = false; tries = 0; }
    if (!nextOk && tries < 5) { tries++;
      // red vrijedi samo ako je za ovu pjesmu; Spotify zna kasniti (prva u redu = trenutna) ili ponavljati jednu te istu
      const id = j.item.id, r = await sp('/me/player/queue').catch(() => null); if (lastId !== id || stale(j, s)) return;
      const l = (r?.queue || []).filter(x => x?.type !== 'episode');
      nextOk = sameT(r?.currently_playing, j.item) && !!l[0] && !sameT(l[0], j.item);
      next = nextOk && !offList(j.item, l[0], s.shuffle) ? l : s.shuffle ? [] : qNext(j.item); }
    s.repeat_mode = repReal(s.repeat_mode, s.paused);
    s.track_window = { current_track: j.item, next_tracks: next };
    const k = [j.item.id, s.paused, s.shuffle, s.repeat_mode, next[0]?.id].join();
    const drift = state && Math.abs(state.position + (state.paused ? 0 : Date.now() - state.at) - s.position) > 2000;
    if (k !== key || drift) { key = k; emit(s); }
  }
  // Uređaj = Spotify app na ovom mobitelu. Ako nije upaljen, NWAndroid ga probudi i vrati Nightwave naprijed.
  const isPhone = x => { const m = NWAndroid.model().toLowerCase(); return x.type === 'Smartphone' && x.name.toLowerCase().includes(m); };
  async function ensure() {
    if (pc) { goLocal(); return deviceId; }
    for (let i = 0; i < 12; i++) {
      const d = (await sp('/me/player/devices').catch(() => null))?.devices || [];
      const dev = d.find(isPhone) || d.find(x => x.type === 'Smartphone');
      if (dev) { LK.away = null; return deviceId = dev.id; }
      if (i === 0) { toast(T('Starting Spotify…')); NWAndroid.wakeSpotify(); }
      await new Promise(r => setTimeout(r, 1500));
    }
    toast(T('Open the Spotify app on this phone, log in with the same account, then try again.'), 'err');
  }
  const cmd = async (path, method = 'POST', fix) => {
    if (fix && state) { busy++; emit({ ...state, position: state.position + (state.paused ? 0 : Date.now() - state.at), ...fix(state) }); }
    return serial(async () => { try { await sp('/me/player' + path, { method }); }
    catch (e) { if (/404|NO_ACTIVE_DEVICE/.test(e.message) && await ensure()) await sp(`/me/player${path}${path.includes('?') ? '&' : '?'}device_id=${deviceId}`, { method }).catch(x => toast(x.message, 'err')); else if (path !== '/pause') toast(e.message, 'err'); } // već pauziran: nije greška
    finally { if (fix) busy--; }
    setTimeout(poll, 400); setTimeout(poll, 1500); });
  };
  function prevOf(cur, take) {
    const ok = x => !sameT(x.t, cur), h = prevs.findLast(ok), k = qIdx(cur), l = !state.shuffle && k >= 0 && !h?.fq && !sameT(cur, fromQ);
    if (l) { const t = Q.items.slice(0, k).findLast(x => !isDead(x)); if (take) while (prevs.length && (!ok(prevs.at(-1)) || sameT(prevs.at(-1).t, t))) prevs.pop(); return t && { t, c: Q.ctx, q: Q }; }
    if (h) { if (take) prevs.length = prevs.lastIndexOf(h); return h; }
    const o = k < 0 && older.findLast(ok); if (o && take) older.length = older.lastIndexOf(o); return o || null;
  }
  const self = {
    addListener: (ev, f) => (on[ev] ||= []).push(f), connect() {}, disconnect() {}, ensure, poll, sync: () => { key = ''; want = null; poll(); },
    // Spotify je nakon mirovanja izgubio listu, a mi je znamo: nastavi iz nje, na istom mjestu
    resume: () => { const t = state?.track_window?.current_track; return t && !nextOk && qIdx(t) >= 0 ? jump(t, ctxUri, state.shuffle ? [] : qNext(t), posNow()) : (hush = 0, cmd('/play' + (self.far && deviceId ? '?device_id=' + deviceId : ''), 'PUT', () => ({ paused: false }))); }, pause: () => { hush = Date.now() + 4000; return cmd('/pause', 'PUT', () => ({ paused: true })); },
    togglePlay() { return state && !state.paused ? this.pause() : this.resume(); },
    // next/prev/shuffle/repeat: ekran se mijenja odmah, Spotify dobije naredbu u pozadini
    nextTrack() { const tw = state?.track_window, cur = tw?.current_track; if (!cur) return cmd('/next');
      const l = tw.next_tracks.filter(x => !sameT(x, cur) && !isDead(x)), ln = !state.shuffle && !sameT(cur, fromQ) && qNext(cur)[0];
      const own = ln && (offList(cur, l[0], false) || sameT(l[0], ln)), nx = own ? ln : l[0] || qNext(cur)[0]; if (!nx) return cmd('/next');
      pushPrev(cur, ctxUri);
      // iduća s poznate liste: traži baš nju, jer "/next" preskoči jednu previše ako je Spotify u međuvremenu sam prešao dalje
      if (own || !nextOk || !l[0] || isDead(tw.next_tracks[0])) return jump(nx, ctxUri, state.shuffle ? l.slice(1) : qNext(nx).length ? qNext(nx) : l.slice(1));
      hush = 0; back = true; target = nx; const w = want = { t: nx, until: Date.now() + 8000, sent: Infinity, path: [...want?.path && Date.now() < want.until ? want.path : [], cur] };
      emit({ ...state, paused: false, position: 0, duration: nx.duration_ms, track_window: { current_track: nx, next_tracks: l.slice(1) } });
      return cmd('/next').then(() => { w.sent = Date.now(); w.until = Date.now() + 4000; }); },
    // Kao Spotify: na poznatoj listi pjesma prije u listi, inače (shuffle, pjesma iz reda, nepoznata lista) zadnja slušana.
    previousTrack() { const tw = state?.track_window, cur = tw?.current_track; if (!cur) return cmd('/previous');
      const e = prevOf(cur, true);
      if (!e) return this.seek(0); // nema prethodne: početak liste
      const nl = [cur, ...tw.next_tracks]; if (e.fq) { // bila je iz reda: iza nje opet ide ono što svira sada, pa ostatak liste
        fromQ = e.t; const k = qIdx(nl.at(-1)); if (k >= 0) nl.push(...Q.items.slice(k + 1, k + 40)); return jump(e.t, null, nl, 0, { uris: [e.t, ...nl].map(x => x.uri) }); }
      if (e.q && e.q !== Q) keepQ(e.q); // vrati i listu iz koje je ta pjesma bila
      return jump(e.t, e.c, !state.shuffle && qNext(e.t).length ? qNext(e.t) : nl); },
    context: () => ctxUri,
    peekPrev() { const cur = state?.track_window?.current_track; return cur && prevOf(cur)?.t || null; },
    // samo ta jedna pjesma; što ide poslije vodi Nightwaveov red (RET)
    one(t) { if (state?.track_window?.current_track) pushPrev(state.track_window.current_track, ctxUri); fromQ = t; return jump(t, null, [], 0, { uris: [t.uri] }); },
    // tap na pjesmu: cijela aplikacija (traka, Now playing, otok) odmah pokazuje novu pjesmu, poll je ne vraća na staru
    play(t, c, pos, oldQ) { if (state?.track_window?.current_track) pushPrev(state.track_window.current_track, ctxUri, oldQ); return jump(t, c, state?.shuffle ? [] : qNext(t), pos); },
    show(t, nx = [], pos = 0) { if (!t) return; if (state?.track_window?.current_track) pushPrev(state.track_window.current_track, ctxUri); hush = 0; back = true; nextOk = false; target = t; want = { t, until: Date.now() + 6000 };
      emit({ shuffle: false, repeat_mode: REP, ...state, paused: false, position: pos, duration: t.duration_ms, track_window: { current_track: t, next_tracks: nx.slice(0, 3) } }); },
    mode(m) { if (!state) return; if (m.shuffle !== undefined) { nextOk = false; tries = 0; } want = { ...want && Date.now() < want.until && want, ...m.shuffle !== undefined && { shuffle: m.shuffle }, ...m.repeat_mode !== undefined && { repeat: m.repeat_mode }, until: Date.now() + 5000 };
      emit({ ...state, position: state.position + (state.paused ? 0 : Date.now() - state.at), ...m });
      return cmd(m.shuffle !== undefined ? `/shuffle?state=${m.shuffle}` : `/repeat?state=${['off', 'context', 'track'][m.repeat_mode]}`, 'PUT'); },
    seek: ms => (seekAt = Date.now() + 3000, cmd('/seek?position_ms=' + Math.round(ms), 'PUT', () => ({ position: ms }))),
    setVolume(x) { if (LK.away) { const pct = LK.away.volume_percent = Math.round(100 * awayGain(x)); LK.avol = { pct, v: x * 100 }; clearTimeout(self.vt); self.vt = setTimeout(() => sp('/me/player/volume?volume_percent=' + pct, { method: 'PUT' }).catch(() => {}), 150); } }, // na samom mobitelu glasnoću vode njegove tipke
  };
  if (pc) LK.far = self; else { LK.local = self; if (!LK.rem) player = self; }
  self.addListener('player_state_changed', s => { state = s && { ...s, at: Date.now() }; { const k = qIdx(s?.track_window?.current_track); if (k >= 0) Q.i = k; } syncHold(); if (s && !s.paused && SCP.on) scStop(); renderNow(); mixWatch(s);
    // covere iduće i prethodne pjesme učitaj unaprijed da swipe odmah ima sliku
    [...(s?.track_window?.next_tracks || []).slice(0, 2), s && self.peekPrev()].forEach(t => t?.album?.images?.forEach((im, k) => (k === 0 || k === t.album.images.length - 1) && (new Image().src = im.url))); });
  if (!pc) ensure().then(poll);
  setInterval(() => { if (player === self && !document.hidden && (!window.NWBG || keepOn())) poll(); }, 1500);
  if (!pc) setInterval(() => { if (!document.hidden && (!window.NWBG || keepOn())) localCheck(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
}
const needDev = async () => LK.rem || LK.away?.id || deviceId || (await sdkUp, deviceId) || await player?.ensure?.();

async function playTrack(i) {
  if (isDead(tracks[i])) return deadToast();
  MIX.active = false; RET = null;
  if (!(await needDev())) return window.NWAndroid || toast(T('Player is still connecting, try again in a second.'));
  if (SCP.on) scStop();
  const t = tracks[i];
  if (!t) return;
  checkDead(tracks.slice(i, i + 40));
  const old = Q; setQ(ctx && !sorted ? ctx : null, tracks, i); if (narrow()) markCur(t);
  return startIn(t, Q.ctx, 0, old);
}
const startIn = (t, c, pos, old) => player?.play ? player.play(t, c, pos, old) : playIn(t, c, pos);
// Zadnja pjesma pamti se s listom i mjestom, da Play nakon paljenja appa nastavi točno tamo gdje si stao
let lastPlay = (() => { try { return JSON.parse(localStorage.nw_last || 'null'); } catch { return null; } })();
function saveLast() {
  if (LK.rem) return;
  if (window.NWBG && !SCP.on && !keepOn() && spApp) return; // u pozadini ne znamo što Spotify svira
  const t = curTrack(); if (!t || t.nw) return; const play = !curPaused(), same = lastPlay?.t.id === t.id; if (!play && !same) return;
  if (!play) lastPlay.pos = curPos(); // lista ostaje ona iz koje je svirala, i kad je došla do kraja
  else {
    const known = !SCP.on && knownQ(t), l = lastList(t, known), j = l ? JSON.stringify({ ...cutQ(l), id: t.id }) : ''; if (known && !same && Q.items.length > 400) keepQ(Q);
    if (j !== saveLast.j) try { saveLast.j = j; localStorage.nw_lastq = j; } catch { localStorage.removeItem('nw_lastq'); }
    lastPlay = { t: { ...slimT(t), sc: t.sc, url: t.url }, c: known ? Q.ctx : realCtx(player?.context?.()), pos: curPos(), at: Date.now(), mix: MIX.active && !RET ? { id: MIX.id, i: MIX.i } : null };
  }
  lastTrack = lastPlay.t;
  try { localStorage.nw_last = JSON.stringify(lastPlay); } catch {}
}
const qItem = t => t.sc ? { src: 'sc', url: t.url, title: t.name, user: t.artists[0].name, art: t.album.images[0]?.url } : spItem(t);
// Lista koju ne pamte ni Q ni spremljena playlista: dodane pjesme, ostatak reda, SoundCloud popis, nešto pušteno iz Spotifyja (q)
function lastList(t, known) {
  if (RET) return { items: [qItem(t), ...UQ, ...RET.list], i: 0 };
  if (MIX.active) return MIX.id === 'queue' ? { items: QMIX.items, i: MIX.i } : null;
  if (SCP.on) { const [l, i] = scOrd(); return i >= 0 && l !== SCP.list ? { items: l, i, sc: true } : null; }
  const l = known ? [] : nextT().filter(x => !sameT(x, t)); return l.length ? { items: [t, ...l].map(slimT), i: 0, q: true } : null;
}
setInterval(saveLast, 5000);
async function playLast() {
  const L = lastPlay?.t.id === lastTrack.id ? lastPlay : { t: lastTrack, c: lastTrack._c, pos: 0 }, at = L.pos > 5000 && L.pos < (L.t.duration_ms || 0) - 10000 ? L.pos : 0;
  let l = null; if (L === lastPlay) try { l = JSON.parse(localStorage.nw_lastq || 'null'); } catch {}
  if (l?.id !== L.t.id) l = null;
  let mix = L.mix; if (l && !l.q && !l.sc) { QMIX = { id: 'queue', items: l.items }; mix = { id: 'queue', i: l.i }; }
  if (mix) { const its = mixGet(mix.id)?.items || [], same = x => !!x && (L.t.sc ? x.url === L.t.url : x.uri === L.t.uri), i = same(its[mix.i]) || L.t.sc && its[mix.i]?.src === 'sc' ? mix.i : its.findIndex(same);
    if (i >= 0) return mixGo(mix.id, i, 1, at); }
  if (L.t.sc) { if (l?.sc) SCP.ord = l.items; return scPlay(L.t.url, null, at); }
  if (!(await needDev())) return;
  let c = realCtx(L.c);
  if (l?.q) keepQ({ ctx: c, items: l.items, i: l.i }); else if (c && Q && Q.ctx !== c) keepQ(null);
  if (/:collection$/.test(c || '') || !c && qIdx(L.t) < 0) { const k = (likedMem || []).findIndex(x => sameT(x, L.t)); if (k >= 0) { setQ(null, likedMem, k); c = null; } } // lista nepoznata, ali pjesma je u Lajkanima
  return startIn(L.t, c, at);
}

// ---------- Now playing ----------
let lastNp = null;
// "Up next": u Nightwave playlisti iduća stavka playliste, za SoundCloud iduća s popisa, inače Spotify red.
function nextUp() {
  if (LK.rem) return LK.snap?.nx;
  if (MIX.active) { const it = mixGet(MIX.id)?.items[MIX.i + 1]; return it && { art: it.src === 'sc' ? scArt(it.art) : it.art, title: it.title, user: it.user }; }
  if (UQ[0] || RET) { const it = upcoming()[0]?.x; return it && { art: it.src === 'sc' ? scArt(it.art) : it.art, title: it.title, user: it.user }; }
  if (SCP.on) { const [l, i] = scOrd(), it = i >= 0 && l[i + 1]; return it && { art: scArt(it.art), title: it.title, user: it.user }; }
  const nx = state?.track_window?.next_tracks?.[0];
  return nx && { art: nx.album.images.at(-1)?.url || '', big: nx.album.images[0]?.url || '', title: nx.name, user: nx.artists.map(a => a.name).join(', ') };
}
// Pjesma na koju vodi Prev, da je swipe može pokazati već dok prst vuče
function prevUp() {
  if (LK.rem) return LK.snap?.pv;
  const f = it => it && { art: it.src === 'sc' ? scArt(it.art) : it.art, title: it.title, user: it.user };
  if (RET) return RET.still ? null : f(RET.cur);
  if (MIX.active) return f(mixGet(MIX.id)?.items[MIX.i - 1]);
  if (SCP.on) { const [l, i] = scOrd(); return i > 0 && f({ src: 'sc', ...l[i - 1] }); }
  const t = player?.peekPrev?.(); return t && { ...f(spItem(t)), big: t.album?.images?.[0]?.url };
}
function paintNext() {
  const n = nextUp(); $('#upnext').classList.toggle('hidden', !n); if (!n) return;
  $('#unArt').src = n.art || ''; $('#unTitle').textContent = n.title; $('#unArtist').textContent = n.user;
}
function paintModes() {
  const n = rep(), k = n + '|' + !!state?.shuffle; if (paintModes.k === k) return; paintModes.k = k;
  $('#shuffle').classList.toggle('on', !!state?.shuffle);
  $('#repeat').classList.toggle('on', !!n);
  $('#repeat').innerHTML = IC.repeat + (n === 2 ? '<b class="one">1</b>' : '');
  $('#repeat').title = T(['Repeat off', 'Repeat all', 'Repeat one'][n]); $('#shuffle').title = T(state?.shuffle ? 'Shuffle on' : 'Shuffle off');
  for (const [m, d] of [['#npvShuf', '#shuffle'], ['#npvRep', '#repeat']]) { $(m).innerHTML = $(d).innerHTML; $(m).classList.toggle('on', $(d).classList.contains('on')); }
}
function renderNow() {
  if (SCP.on) return scPaint(); // dok svira SoundCloud, Spotify događaji ne smiju vratiti staru pjesmu u traku
  const t = state?.track_window?.current_track;
  $('#play').innerHTML = state && !state.paused ? IC.pause : IC.play;
  paintModes();
  $('#npInfo').disabled = !t;
  paintNext();
  paintMini(); presence();
  if (!t || t.id === lastNp) return tick();
  // PC: AI analiza kreće unaprijed (reseller odgovara 25-70 s), i za iduće dvije iz reda. Tek kad se pjesma zadrži, da brzo preskakanje ne troši AI i zahtjeve.
  if (!spApp && !LK.rem) { clearTimeout(renderNow.t); renderNow.t = setTimeout(() => { if (curId !== t.id) return; if (!window.NWAndroid) aiPrefetch(t);
    sp('/me/player/queue').then(j => { const q = (j?.queue || []).filter(x => x?.type === 'track'); if (sameT(j?.currently_playing, t)) { player.far = { id: t.id, q }; paintQ(); } if (!window.NWAndroid) q.slice(0, 2).forEach(aiPrefetch); }).catch(() => {}); }, 1500); }
  lastNp = curId = t.id; paintLikes(); if (t.sc || t.nw) { $('#npLike').classList.add('hidden'); $('#npInfo').disabled = true; } else if (!likedMem) checkLiked([t.id]);
  if (!state.paused && !t.nw) statPlay('sp', t.id, t.name, t.artists.map(a => a.name).join(', '));
  if (!$('#npv').classList.contains('hidden')) openNp();
  $('#npArt').src = t.album.images[0]?.url || '';
  $('#npTitle').textContent = t.name;
  $('#npArtist').textContent = t.artists.map(a => a.name).join(', ');
  nowDist(!t.sc && t.id);
  markCur(t);
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: t.name, artist: $('#npArtist').textContent, album: t.album.name, artwork: t.album.images.map(i => ({ src: i.url })) });
  tick();
}
function markCur(t) {
  const same = x => x && (x.id === t.id || x.name === t.name && x.artists?.[0]?.name === t.artists?.[0]?.name);
  document.querySelectorAll('.tr').forEach(r => r.classList.toggle('cur', r.dataset.id === t.id || same(tracks[r.dataset.i])));
}
let seeking = false;
function tick() {
  if (SCP.on || !state || seeking) return;
  const pos = Math.min(state.duration, state.position + (state.paused ? 0 : Date.now() - state.at));
  $('#pos').textContent = fmt(pos); $('#dur').textContent = fmt(state.duration);
  $('#seek').value = state.duration ? pos / state.duration * 1000 : 0; $('.bar').style.setProperty('--p', $('#seek').value / 10 + '%');
  syncLyrics(pos);
}
setInterval(tick, 500);

// ---------- Liste ----------
// head: {img, kind, sub} za zaglavlje playliste/albuma; extra: HTML iznad pjesama (npr. kartice u pretrazi)
let orig = [], sorted = false;
const italic = t => { const w = String(t).split(' '); return w.length > 1 ? esc(w.slice(0, -1).join(' ')) + ' <em>' + esc(w.at(-1)) + '</em>' : esc(t); };
let listKey = '';
const statVals = () => { const mins = Math.round(tracks.reduce((a, t) => a + (t.duration_ms || 0), 0) / 60000), arts = new Set(tracks.flatMap(t => t.artists.map(a => a.name))).size;
  return [[T('Songs'), tracks.length], [T('Duration'), mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : mins + ' min'], [T('Artists'), arts]]; };
function renderList(items, title, context = null, head = null, extra = '') {
  tracks = items.filter(t => t && t.id && t.type !== 'episode'); ctx = context; orig = tracks.slice();
  // isti ekran, samo svježiji popis: zamijeni pjesme na mjestu, bez novog zaglavlja, bljeska i skoka na vrh
  const key = [view, title, context].join('|'); if (head && !extra && key === listKey && $('#rows') && !swapPending) {
    $('#list').querySelectorAll('.stat b').forEach((b, i) => b.textContent = statVals()[i][1]); return sorted ? sortBy($('.sortsel').value) : (setVis($('.filt')?.value || ''), drawRows(true)); }
  listKey = key; sorted = false;
  $('#title').innerHTML = head ? '' : italic(title); $('#over').textContent = '';
  const tools = head && tracks.length > 1 ? `<div class="tools"><input class="field filt" type="search" placeholder="${T('Filter')}" aria-label="${T('Filter')}">
    <select class="field sortsel" aria-label="${T('Sort')}">${[['', T('Custom order')], ['name', T('Title')], ['artist', T('Artist')], ['album', T('Album')], ['dur', T('Duration')], ...(tracks[0]._added ? [['added', T('Date added')]] : [])].map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>` : '';
  // Zaglavlje: sitna oznaka, veliki naslov (zadnja riječ u kurzivu), sivi red, 3 info kartice, jedan akcent gumb
  $('#list').innerHTML = (head ? `<div class="phead">${cover(head.img, head.liked, head.round)}<div style="min-width:0"><div class="kind">${esc(head.kind)}</div><h1>${italic(title)}</h1>
    <div class="muted sub">${esc(head.sub || '')}</div>${tracks.length && !head.nostats ? `<div class="stats">${statVals().map(([k, v]) => `<div class="stat"><span class="kind">${k}</span><b>${v}</b></div>`).join('')}</div>` : ''}
    <div class="row"><button class="primary" data-act="playall">▶ ${T('Play')}</button>${head.btns || ''}</div></div></div>` : '') + extra + tools + '<div id="rows"></div>';
  setVis(); drawRows(false, extra);
}
// Duga lista crta samo redove oko ekrana (0.18.2): 2000 lajkanih je na mobitelu zaledilo ekran na sekundu.
let vis = [], win = [0, 0], rowH = 0;
const rowHtml = i => { const t = tracks[i]; return `
    <div class="tr${t.id === curId ? ' cur' : ''}${isDead(t) ? ' dead' : ''}" data-i="${i}" data-id="${t.id}">
      <span class="n">${i + 1}</span><img loading="lazy" src="${esc(t.album?.images?.at(-1)?.url || '')}" alt="">
      <div style="min-width:0"><div class="nm">${esc(t.name)}</div><div class="ar muted s">${esc(t.artists.map(a => a.name).join(', '))}</div></div>
      <span class="al muted">${esc(t.album?.name)}</span>
      <span class="dc">${distChip(t.id)}</span>
      <button class="ib lk${liked.has(t.id) ? ' on' : ''}" data-like="${t.id}" title="${T('Like')}" aria-label="${T('Like')}">${liked.has(t.id) ? '♥' : '♡'}</button>
      <span class="d">${fmt(t.duration_ms)}</span>
      <button class="ib" data-more="${i}" title="${T('More')}" aria-label="${T('More')}">⋯</button>
    </div>`; };
function setVis(q = '') { q = q.toLowerCase(); vis = []; tracks.forEach((t, i) => (!q || `${t.name} ${t.artists.map(a => a.name).join(' ')} ${t.album?.name}`.toLowerCase().includes(q)) && vis.push(i)); }
function drawRows(keep, extra) {
  const R = $('#rows'); if (!R) return;
  // iste pjesme na istim mjestima: ne diraj redove (slike se ne učitavaju ponovno)
  if (!(keep && vis.length >= win[1] && R.children.length === win[1] - win[0] && [...R.children].every((e, k) => +e.dataset.i === vis[win[0] + k] && e.dataset.id === tracks[vis[win[0] + k]].id))) { win = [0, 0]; R.innerHTML = tracks.length || extra ? '' : `<p class="muted">${T('Nothing here.')}</p>`; R.style.padding = ''; }
  winRows(true);
}
function winRows(force) {
  const R = $('#rows'), n = vis.length; if (!R || !n) return; let a = 0, b = n; const H = rowH || (narrow() ? 58 : 52);
  if (n > 100) { const m = scroller().getBoundingClientRect(), top = m.top - R.getBoundingClientRect().top;
    a = Math.min(n - 1, Math.max(0, Math.floor(top / H / 10 - 2) * 10)); b = Math.min(n, Math.max(a + 40, Math.ceil((top + m.height) / H / 10 + 2) * 10)); }
  if (!force && a === win[0] && b === win[1]) return; const [x, y] = win, html = (i, j) => vis.slice(i, j).map(rowHtml).join('');
  if (a >= y || b <= x) R.innerHTML = html(a, b);
  else { for (let k = x; k < a; k++) R.firstElementChild.remove(); for (let k = y; k > b; k--) R.lastElementChild.remove();
    if (a < x) R.insertAdjacentHTML('afterbegin', html(a, x)); if (b > y) R.insertAdjacentHTML('beforeend', html(y, b)); }
  win = [a, b]; const h = R.firstElementChild?.offsetHeight; if (h) rowH = h;
  R.style.padding = `${a * (rowH || H)}px 0 ${(n - b) * (rowH || H)}px`;
  clearTimeout(winRows.t); winRows.t = setTimeout(() => { const l = vis.slice(...win).map(i => tracks[i]).filter(Boolean); checkDead(l); if (!likedMem) checkLiked(l.map(t => t.id)); }, 500); // tek kad se lista smiri
}
document.querySelector('.main').addEventListener('scroll', () => { winRows.r ||= requestAnimationFrame(() => { winRows.r = 0; winRows(); }); }, { passive: true });
addEventListener('resize', () => { rowH = 0; winRows(); });
function sortBy(k) {
  const key = { name: t => t.name, artist: t => t.artists[0]?.name, album: t => t.album?.name, dur: t => t.duration_ms, added: t => t._added }[k];
  tracks = k ? orig.slice().sort((a, b) => { const x = key(a), y = key(b); return k === 'added' ? (y > x ? 1 : -1) : typeof x === 'number' ? x - y : String(x).localeCompare(String(y)); }) : orig.slice();
  sorted = !!k; filterRows($('.filt')?.value || '');
}
const filterRows = q => { setVis(q); drawRows(false, true); };
const navHist = []; let navBack = false, navOn = false; const scroller = () => document.querySelector('.main');
// skeleton umjesto "Loading…": ekran odmah ima oblik liste
const skel = (n = 9) => `<div class="lskel">${'<div class="sk"><i></i><div><b></b><b></b></div></div>'.repeat(n)}</div>`;
// Memorija ekrana: već otvorena playlista/album/izvođač crta se odmah, mreža samo provjeri je li se nešto promijenilo.
// key: ista vrijednost = ne pitaj Spotify (npr. snapshot_id playliste); undefined = nacrtaj staro pa osvježi u pozadini.
const vmem = new Map();
async function swr(v, key, load, draw) {
  let m = vmem.get(v) || await disk.get(v); if (view !== v) return; if (m) { vmem.set(v, m); draw(m.d); if (key !== undefined && m.key === key) return; } else $('#list').innerHTML = skel();
  const d = await load(d => { if (!m && view === v) draw(d); }); if (!d || view !== v) return; // prvi dio liste pokaži čim stigne
  const sig = x => (x.items || []).map(t => t?.id).join();
  if (!m || sig(m.d) !== sig(d)) draw(d); if (d.miss) return; const e = { key, d }; vmem.set(v, e); disk.put(v, e);
}
const copyBtn = name => `<button class="ghost" data-act="tomix:${esc(name)}">⧉ ${T('Copy to Nightwave')}</button>`;
async function show(v, el) {
  // povijest za tipku Natrag na Androidu: vraća na prethodni ekran, ne na Home
  if (!navBack && navOn && view !== v && !(v === 'search' && view === 'search')) { navHist.push({ v: view, y: scroller().scrollTop }); if (navHist.length > 30) navHist.shift(); }
  navBack = false; navOn = true;
  view = v;
  document.querySelectorAll('.nav,.pls button').forEach(b => b.classList.toggle('on', b === el)); movePill();
  { const tabs = [...document.querySelectorAll('.tabs button')], tv = tabs.some(b => b.dataset.tab === v) ? v : /^(mix:|album:|aimix|imp)/.test(v) || pls.some(p => p.id === v) ? 'library' : /^(queue|recent|sc|stats|new)$/.test(v) ? 'menu' : null;
    if (tv) { tabs.forEach(b => b.classList.toggle('on', b.dataset.tab === tv)); glassTo(document.querySelector('.tabs button.on')); } }
  if (narrow()) { $('#content').classList.remove('vin'); $('#content').classList.add('swap'); swapPending = true; }
  $('#q').classList.toggle('hidden', v !== 'search');
  try {
    if (v === 'home') return home();
    if (v === 'search') return $('#q').value.trim() ? search($('#q').value) : (renderList([], T('Search'), null, null, searchHint()), narrow() ? searchHome() : $('#q').focus());
    if (v === 'library') { plFresh(5000); return library(); }
    if (v.startsWith('artist:')) return artistPage(v.slice(7));
    if (v.startsWith('album:')) {
      return await swr(v, 1, async () => { const a = await sp(`/albums/${v.slice(6)}`); return { a, items: a.tracks.items }; },
        ({ a }) => renderList(a.tracks.items.map(t => ({ ...t, album: a })), a.name, a.uri, { img: a.images?.[0]?.url, kind: T('Album'), sub: `${a.artists.map(x => x.name).join(', ')} · ${(a.release_date || '').slice(0, 4)}` }));
    }
    if (v === 'liked') {
      // vlasnik: lista se ne smije crtati dvaput. Zapamćenu crtamo odmah, a promjene sa Spotifyja ulaze na mjestu.
      await likedBoot; if (view !== v) return; if (likedMem || likedPart) return drawLiked(), void likedSync().catch(() => {});
      $('#list').innerHTML = skel(); return await likedSync();
    }
    if (v === 'recent') {
      return await swr(v, undefined, async () => { const j = await sp('/me/player/recently-played?limit=50'), seen = new Set(); return { items: j.items.map(x => x.track).filter(t => t && !seen.has(t.id) && seen.add(t.id)) }; },
        d => renderList(d.items, T('Recently played')));
    }
    if (v === 'sc') return scView();
    if (v === 'stats') return statsView();
    if (v === 'new') return newView();
    if (v === 'imp') return impView();
    if (v === 'aimix') return aiMixView();
    if (v.startsWith('mix:')) return mixView(v.slice(4));
    if (v === 'queue') { renderList([], T('Queue'), null, null, '<div class="npq"><div class="qlist"></div></div>'); return paintQ(true); }
    const pl = pls.find(p => p.id === v) || { name: el?.textContent || '' };
    $('#title').textContent = pl.name;
    return await swr(v, pl.snapshot_id, async part => {
    // Personal tier: tuđe playliste (i Spotifyjeve, npr. Discover Weekly) vraćaju 403
    let j = await sp(`/playlists/${v}/items?limit=100`).catch(e => { throw /403/.test(e.message) ? new Error(T("Spotify doesn't let apps read songs from playlists you don't own. Save it as your own playlist and try again.")) : e; });
    // od 2026. Spotify vraća "item" umjesto "track"
    const out = l => ({ items: l.map(x => { const t = x.item || x.track; return t?.id && { ...slimT(t), type: t.type, is_playable: t.is_playable, _added: x.added_at }; }).filter(Boolean), total: j.total ?? l.length, miss: l.miss });
    if (j.total > j.items.length) { part(out(j.items)); const l = await allPages(`/playlists/${v}/items`, 100, j); if (view !== v) return; return out(l); }
    return out(j.items);
    }, d => renderList(d.items, pl.name, `spotify:playlist:${v}`, { img: pl.images?.[0]?.url, kind: T('Playlist'), sub: [pl.owner?.display_name, narrow() ? '' : T('{0} songs', d.total)].filter(Boolean).join(' · '), btns: copyBtn(pl.name) }));
  } catch (e) { if (view !== v) return; $('#title').innerHTML = ''; $('#list').innerHTML = `<div class="errbox"><p>${esc(e.message)}</p><button class="ghost" data-act="retry:${esc(v)}">↻ ${T('Try again')}</button></div>`; }
}
let qTimer;
const scResolve = async u => /\/\/on\.soundcloud\.com\//.test(u) ? fetch('/scr?u=' + encodeURIComponent(u)).then(r => r.ok ? r.text() : u).catch(() => u) : u;
async function search(q) {
  q = q.trim(); if (!q) { renderList([], T('Search'), null, null, searchHint()); return narrow() && searchHome(); }
  if (q.length > 1 && !/https?:|^genre:/.test(q)) { const h = JSON.parse(localStorage.nw_qhist || '[]').filter(x => x.toLowerCase() !== q.toLowerCase()); clearTimeout(search.t); search.t = setTimeout(() => localStorage.nw_qhist = JSON.stringify([q, ...h].slice(0, 8)), 1500); }
  { const su = scUrl(q.match(/https?:\/\/\S*soundcloud\.com\/\S+/i)?.[0] || ''); if (su) { q = await scResolve(su); if (view !== 'search') return; } } // i podijeljeni tekst "Listen to … https://on.soundcloud.com/…"
  if (scUrl(q)) return renderList([], T('Search'), null, null, `<div class="sh">${T('SoundCloud link')}</div><div class="row"><button class="primary" style="width:auto" data-act="sc:${esc(scUrl(q))}">▶ ${T('Play from SoundCloud')}</button>${/\/(sets\/|playlists\/|likes)/.test(q) ? `<button class="ghost" data-act="scimp:${esc(scUrl(q))}">＋ ${T('Import as Nightwave playlist')}</button>` : ''}</div>`);
  const m = q.match(/track[/:]([A-Za-z0-9]{22})/);
  try {
    if (m) return renderList([await sp(`/tracks/${m[1]}`)], T('Search'));
    const j = await sp('/search?' + new URLSearchParams({ q, type: 'track,artist,album', limit: 10 }));
    const ar = j.artists?.items.filter(Boolean) || [], al = j.albums?.items.filter(Boolean) || [];
    renderList(j.tracks.items, T('Search'), null, null,
      (ar.length ? shelf(T('Artists'), ar.map(a => card(a.images?.[0]?.url, a.name, T('Artist'), 'artist:' + a.id, true))) : '') +
      (al.length ? shelf(T('Albums'), al.map(a => card(a.images?.[0]?.url, a.name, a.artists.map(x => x.name).join(', '), 'album:' + a.id))) : '') +
      scHits(q) + `<div class="sh">${T('Songs')}</div>`);
  } catch (e) { const h = scHits(q); h ? renderList([], T('Search'), null, null, h) : toast(e.message, 'err'); }
}
async function loadPlaylists(get = sp) {
  const n = plJob.n = (plJob.n || 0) + 1; plJob.at = Date.now();
  const rec = get('/me/player/recently-played?limit=50').catch(() => null); // i ono što je svirano u Spotify appu
  me ||= await get('/me').catch(() => null);
  let all = [];
  for (let u = '/me/playlists?limit=50'; u;) { const j = await get(u); all.push(...j.items.filter(Boolean)); u = j.next?.replace(SP, ''); }
  if (n !== plJob.n) return; // u međuvremenu je krenulo novije čitanje
  // Spotify ne kaže kad je playlista spremljena, pa pamtimo kad smo je prvi put vidjeli: nove idu na vrh, ostale ostaju kako ih Spotify vrati
  for (const x of (await rec)?.items || []) plNote(plUri(x.context?.uri), +new Date(x.played_at));
  const old = JSON.parse(localStorage.nw_plseen || 'null'), seen = old || {};
  all.forEach(p => seen[p.id] ??= old ? plJob.at : 0);
  try { localStorage.nw_plseen = JSON.stringify(seen); } catch {}
  pls = all; plSeen = seen; drawPls(); if (plSig() !== plJob.sig) plChanged();
}
const plJob = {};
// Playlista spremljena u Spotifyju dok je Nightwave otvoren mora se pojaviti bez ponovnog pokretanja
const plFresh = (ms, get) => { if (tok && plJob.at && Date.now() - plJob.at > ms) loadPlaylists(get).catch(() => {}); };
addEventListener('focus', () => plFresh(6e4, spBg)); document.addEventListener('visibilitychange', () => { if (!document.hidden) plFresh(6e4, spBg); });
// Redoslijed: pinane, pa po zadnjem slušanju; što još nije svirano ide po tome kad je spremljeno.
let plSeen = JSON.parse(localStorage.nw_plseen || '{}'), plPlayed = JSON.parse(localStorage.nw_plplayed || '{}'), pins = JSON.parse(localStorage.nw_pins || '[]'), plFilter = '';
const plUri = u => /playlist:(\w+)$/.exec(u || '')?.[1];
const plNote = (k, t) => { if (!k || !(t > (plPlayed[k] || 0) + 6e4)) return false; plPlayed[k] = t; try { localStorage.nw_plplayed = JSON.stringify(plPlayed); } catch {} return true; };
setInterval(() => { const k = MIX.active ? MIX.id !== 'queue' && 'mix:' + MIX.id : !SCP.on && plUri(state?.context?.uri); if (k && !(SCP.on ? !SCP.playing : curPaused()) && plNote(k, Date.now())) drawPls(); }, 5000);
function plAll() {
  const at = x => Math.max(plPlayed[x.k] || 0, x.at), pin = x => (pins.indexOf(x.k) + 1) || Infinity;
  return [...pls.map(p => ({ k: p.id, name: p.name, by: p.owner?.display_name || '', img: p.images?.[0]?.url, sm: p.images?.at(-1)?.url, at: plSeen[p.id] || 0 })),
    // samo napravljena, a nikad puštena Nightwave playlista je gore jedan dan; poslije ne smije stajati iznad Spotify playlista kojima ne znamo zadnje slušanje
    ...mixList().map(m => ({ k: 'mix:' + m.id, nw: true, name: m.name, by: T('{0} songs', m.items.length), img: mixCov(m), sm: mixCov(m), at: Date.now() - mixAt(m) < 864e5 ? mixAt(m) : 0 }))]
    .sort((a, b) => (pin(a) === pin(b) ? 0 : pin(a) - pin(b)) || at(b) - at(a));
}
const plSig = () => JSON.stringify(plAll().map(x => [x.k, x.name, x.by, x.img, pins.includes(x.k)]));
const srcIc = nw => nw ? '<svg class="srcic nw" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="M6 10v4M10 7v10M14 9v6M18 11v2"/></svg>'
  : '<svg class="srcic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#000"/><path fill="#1ed760" d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>';
const pinIc = x => pins.includes(x.k) ? `<svg class="pinic" viewBox="0 0 24 24" role="img" aria-label="${T('Pinned')}"><path d="M8 3h8v2l-1.500 1v5l3 3v2H13v5l-1 1-1-1v-5H6.500v-2l3-3V6L8 5z"/></svg>` : '';
function plChanged() { plJob.sig = plSig(); if (view === 'library') library(); const h = $('#homePls'); if (h) h.innerHTML = homePls(); }
function homePls() {
  const l = plAll().slice(0, 7);
  return !l.length ? '' : `<div class="sh">${T('Your playlists')}</div><div class="ptiles"><button data-act="view:liked"><span class="tint heart">♥</span>${T('Liked songs')}</button>${l.map(x =>
      `<button data-act="pl:${esc(x.k)}"><span class="tint"><img src="${esc(x.img || '')}" alt="" loading="lazy"></span>${esc(x.name)}</button>`).join('')}</div>`;
}
function drawPls() {
  $('#playlists').innerHTML = plAll().map(x => `<button data-pl="${esc(x.k)}" class="plrow${x.k === view ? ' on' : ''}">${cover(x.sm)}<span><span class="t">${esc(x.name)}</span><span class="muted s">${pinIc(x)}${srcIc(x.nw)}${esc(x.by)}</span></span></button>`).join('');
}
function plMenu(k, x, y) {
  const id = k.slice(4), own = [{ t: '✎  ' + T('Rename'), f: () => k.startsWith('mix:') ? mixRename(id) : renamePl(k) }], nw = k.startsWith('mix:'), on = pins.includes(k);
  menu(x, y, [{ h: nw ? mixGet(id)?.name : pls.find(p => p.id === k)?.name },
    { t: '📌  ' + T(on ? 'Unpin' : 'Pin to top'), f: () => { pins = on ? pins.filter(z => z !== k) : [...pins, k]; localStorage.nw_pins = JSON.stringify(pins); drawPls(); plChanged(); } },
    ...nw || mine(k) ? own : [], { t: '🗑  ' + T(nw || mine(k) ? 'Delete' : 'Remove from library'), f: () => nw ? mixDelete(id) : deletePl(k) }]);
}
const plAddMenu = (x, y) => menu(x, y, [{ h: T('New playlist') }, { t: '＋  ' + T('Spotify playlist'), f: () => newPlaylist() }, { t: '＋  ' + T('Nightwave playlist (Spotify + SoundCloud)'), f: () => newMix() },
  { t: '✦  ' + T('AI playlist'), f: () => act('aimix') }, { t: '⇩  ' + T('Import SoundCloud playlist'), f: () => act('scask') }]);
Object.assign(HR, { 'All': 'Sve', 'Pinned': 'Pinano', 'Pin to top': 'Pinaj na vrh', 'Unpin': 'Makni pin' });
const mine = id => pls.find(p => p.id === id && (!me || p.owner?.id === me.id));

// ---------- Home ----------
// slika koja ne uspije: Spotify slike probaj još jednom preko lokalnog /img, inače tiho pokaži ♪ umjesto razbijene ikone
document.addEventListener('error', e => { const im = e.target; if (im.tagName !== 'IMG' || !im.getAttribute('src')) return;
  const u = im.src; if (!im.dataset.retry && /^https:\/\/[^/]*(scdn\.co|spotifycdn\.com)\//.test(u)) { im.dataset.retry = 1; im.src = '/img?u=' + encodeURIComponent(u); return; }
  im.classList.add('imgerr'); im.removeAttribute('src'); }, true);
const cover = (url, heart, round) => heart ? '<span class="cov heart">♥</span>' : url ? `<img class="cov${round ? ' round' : ''}" loading="lazy" src="${esc(url)}" alt="">` : '<span class="cov">♪</span>';
const card = (img, title, sub, act, round) => `<div class="card2" data-act="${esc(act)}" title="${esc(title)}">${cover(img)}<div class="ct">${esc(title)}</div><div class="muted s cs">${esc(sub || '')}</div><span class="cplay">▶</span></div>`.replace('class="cov"', `class="cov${round ? ' round' : ''}"`);
// Stavke pamte najmanji Spotify cover (64 px); veličina je zapisana u adresi slike
const spArt = (u, size) => (u || '').replace(/(\/image\/ab67616d0000)(4851|1e02)/, '$1' + size);
const mixCov = m => { const a = m.items.find(x => x.art)?.art; return a && (m.items.find(x => x.art).src === 'sc' ? scArt(a) : spArt(a, '1e02')); };
function library() {
  const l = plAll().filter(x => !plFilter || (plFilter === 'nw') === !!x.nw);
  renderList([], T('Playlists'), null, null, `<div class="plbar">${[['', T('All')], ['sp', srcIc() + 'Spotify'], ['nw', srcIc(true) + 'Nightwave']].map(([f, t]) => `<button class="mixchip${f === plFilter ? ' on' : ''}" aria-pressed="${f === plFilter}" data-act="plf:${f}">${t}</button>`).join('')}
      <button class="pladd" data-act="pladd" data-more title="${T('New playlist')}" aria-label="${T('New playlist')}">＋</button></div>
    <div class="lib">${plFilter === 'nw' ? '' : `<div class="card2" data-act="view:liked"><div class="covw"><span class="cov heart">♥</span>${srcIc()}</div><div class="ct">${T('Liked songs')}</div><div class="muted s cs">Spotify</div></div>`}`
    + l.map(x => `<div class="card2" data-k="${esc(x.k)}" data-act="pl:${esc(x.k)}" title="${esc(x.name)}"><div class="covw">${cover(x.img)}${srcIc(x.nw)}${pinIc(x)}</div><div class="ct">${esc(x.name)}</div><div class="muted s cs">${x.nw ? 'Nightwave' : 'Spotify'}${x.by ? ' · ' + esc(x.by) : ''}</div><button class="ib plmore" data-act="plmenu:${esc(x.k)}" data-more title="${T('More')}" aria-label="${T('More')}">⋯</button></div>`).join('') + '</div>');
}
const shelf = (title, cards) => cards.length ? `<div class="sh">${esc(title)}</div><div class="shelf">${cards.join('')}</div>` : '';
const searchHint = () => `<p class="muted">${T('Search for songs, artists and albums, or paste a Spotify link.')}</p>`;
let homeTracks = {}, lastTrack = null, topArtists = null, likedMem = null, likedN = 0, likedPart = null, likedJob = null; // likedN = broj na Spotifyju (može brojati i pjesme kojih više nema)
const likedSet = (l, n) => { likedMem = l; likedN = n; l.forEach(t => liked.add(t.id)); disk.put('liked', { n, l }); };
const likedBoot = (async () => { let m = await disk.get('liked'); if (!m) { try { const l = JSON.parse(localStorage.nw_likedmem || 'null'); if (l) m = { n: l.length, l }; } catch {} } localStorage.removeItem('nw_likedmem');
  if (m?.l && !likedMem) { likedMem = m.l; likedN = m.n; likedMem.forEach(t => liked.add(t.id)); } })();
const drawLiked = () => { const l = likedMem || likedPart; if (view === 'liked' && l) renderList(l, T('Liked songs'), null, { liked: true, kind: T('Playlist'), sub: narrow() ? '' : T('{0} songs', likedMem ? likedN : l.length), btns: copyBtn(T('Liked songs')) }); };
// Uskladi lajkane: nove na vrhu samo dodaj, cijelu listu čitaj tek kad se drugačije ne može. Prvi put se popis puni pred očima.
const likedSync = () => likedJob ||= (async () => {
  const get = p => view === 'liked' ? sp(p) : spBg(p), map = x => x.track?.id && { ...slimT(x.track), type: x.track.type, is_playable: x.track.is_playable, _added: x.added_at };
  const j = await get('/me/tracks?limit=50'), head = j.items.map(map).filter(Boolean);
  if (likedMem) { const k = likedMem[0] ? head.findIndex(t => t.id === likedMem[0].id) : -1;
    if (j.total === likedN + k && k >= 0 && head.slice(k).every((t, i) => likedMem[i]?.id === t.id)) { if (k) { likedSet([...head.slice(0, k), ...likedMem], j.total); drawLiked(); } return; } }
  const raw = [...j.items]; if (!likedMem) { likedPart = head; drawLiked(); }
  for (let o = j.items.length; o < j.total; o += 100) {
    const two = await Promise.all([o, o + 50].filter(x => x < j.total).map(x => get(`/me/tracks?limit=50&offset=${x}`).catch(() => get(`/me/tracks?limit=50&offset=${x}`))));
    two.forEach(r => raw.push(...r.items)); if (!likedMem) { likedPart = raw.map(map).filter(Boolean); drawLiked(); } }
  likedSet(raw.map(map).filter(Boolean), j.total); likedPart = null; drawLiked();
})().finally(() => likedJob = null);
setTimeout(() => likedBoot.then(() => tok && !likedMem && likedSync().catch(() => {})), 5000); // pripremi lajkane prije nego ih otvori
// Mobitel: prazna pretraga nije prazna (nedavno traženo, tvoji izvođači, žanrovi), a tipkovnica se ne otvara sama
async function searchHome() {
  const hist = JSON.parse(localStorage.nw_qhist || '[]');
  const paint = () => { if (view !== 'search' || $('#q').value.trim()) return;
  // vlasnik: kategorije iz njegove glazbe (žanrovi njegovih top izvođača), ne izmišljene
  const gc = {}; (topArtists || []).forEach(a => (a.genres || []).forEach(g => gc[g] = (gc[g] || 0) + 1));
  const gen = Object.keys(gc).sort((a, b) => gc[b] - gc[a]).slice(0, 7);
  const moods = [['✦ ' + T('AI playlist'), '', 'aimix'], ...(gen.length ? gen.map(g => [g, '', 'q:genre:"' + g + '"']) : (topArtists || []).slice(0, 7).map(a => [a.name, '', 'q:' + a.name]))];

    $('#list').innerHTML = `<div class="shome">
      ${hist.length ? `<div class="sh">${T('Recent searches')} <button class="linkb" data-act="qclear">${T('Clear')}</button></div><div class="qchips">${hist.map(q => `<button data-act="q:${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}
      ${topArtists?.length ? `<div class="sh">${T('Your artists')}</div><div class="qart">${topArtists.map(a => `<button data-act="artist:${esc(a.id)}"><img loading="lazy" src="${esc(a.images?.at(-1)?.url || a.images?.[0]?.url || '')}" alt=""><span>${esc(a.name)}</span></button>`).join('')}</div>` : ''}
      <div class="sh">${T(gen.length ? 'Your genres' : 'Browse')}</div><div class="qmood">${moods.map(([m, e, a], k) => `<button data-act="${esc(a)}" style="--h:${k * 41}deg"><b>${esc(m)}</b><i>${e}</i></button>`).join('')}</div></div>`; };
  paint();
  if (!topArtists) { topArtists = (await sp('/me/top/artists?limit=30&time_range=medium_term').catch(() => null))?.items || []; paint(); }
}
// Dok ništa ne svira, traka pokazuje zadnju slušanu pjesmu (bez obzira kad), a Play je pušta.
function showLast(t, at = 0) {
  if (lastPlay && lastPlay.at >= at) t = lastPlay.t; // naše je novije od Spotifyjevog Nedavno slušano (tamo uđe tek nakon 30 s)
  if (!t || lastNp) return; lastTrack = t;
  $('#npArt').src = t.album?.images?.at(-1)?.url || ''; $('#npTitle').textContent = t.name;
  $('#npArtist').textContent = (t.artists || []).map(a => a.name).join(', ');
}
let helloDone = false;
async function home() {
  const h = new Date().getHours();
  // vlasnik: pozdrav ne smije bljesnuti; drži ga barem 1,6 s, pa ga glatko ugasi prije vrtuljka.
  const t0 = Date.now(), hello = T(h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
  renderList([], '', null, null, '');
  $('#title').innerHTML = ''; $('#over').textContent = '';
  const first = !helloDone; helloDone = true; // vlasnik: pozdrav samo pri pokretanju, ne na svaki klik na Home
  if (first) $('#list').innerHTML = `<div class="hello"><div class="kind">${esc(new Date().toLocaleDateString(L === 'hr' ? 'hr-HR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))}</div><h1>${italic(hello)}</h1><div class="hdots"><i></i><i></i><i></i></div></div>`;
  const [rec, tt, ta] = await Promise.all([sp('/me/player/recently-played?limit=50'), sp('/me/top/tracks?limit=12&time_range=short_term'), sp('/me/top/artists?limit=12&time_range=medium_term')].map(p => p.catch(() => null)));
  if (view !== 'home') return;
  const slow = first && !noMotion();
  if (slow) { await new Promise(r => setTimeout(r, Math.max(0, 1600 - (Date.now() - t0)))); $('.hello')?.classList.add('out'); await new Promise(r => setTimeout(r, 450)); }
  if (view !== 'home') return;
  $('#over').textContent = new Date().toLocaleDateString(L === 'hr' ? 'hr-HR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const seen = new Set(), recent = (rec?.items || []).map(x => x.track && { ...x.track, _at: x.played_at, _c: x.context?.uri }).filter(t => t && !seen.has(t.id) && seen.add(t.id)).slice(0, 12);
  homeTracks = { recent, top: tt?.items || [] }; showLast(recent[0], Date.parse(recent[0]?._at) || 0);
  // v2.9 coverflow: nedavni albumi u 3D vrtuljku, coveri obojani u boje teme (CSS .tint), ispod top pjesme kao chipovi.
  const names = t => (t.artists || []).map(a => a.name).join(', ');
  const ago = d => { const m = Math.round((Date.now() - new Date(d)) / 60000); return !d ? '' : m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d'; };
  const date = new Date().toLocaleDateString(L === 'hr' ? 'hr-HR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#title').innerHTML = ''; $('#over').textContent = '';
  const albums = [], seenAl = new Set(); recent.forEach(t => { if (t.album?.id && !seenAl.has(t.album.id) && seenAl.add(t.album.id)) albums.push({ ...t.album, _at: t._at, _by: names(t) }); });
  // vlasnik: uvijek barem 5 covera. Dopuni albumima top pjesama pa playlistama; ako i dalje fali, ponovi.
  homeTracks.top.forEach(t => { if (t.album?.id && !seenAl.has(t.album.id) && seenAl.add(t.album.id)) albums.push({ ...t.album, _by: names(t) }); });
  pls.forEach(x => x.images?.[0]?.url && albums.push({ ...x, _by: x.owner?.display_name || '', _act: 'pl:' + x.id }));
  let al = albums.slice(0, 7); while (al.length && al.length < 5) al = al.concat(al).slice(0, 5);
  const L2 = $('#list');
  L2.innerHTML = `<div class="cfh"><div class="kind">${esc(date)} · ${T('Jump back in')}</div>
    <div class="cf">${al.map((a, i) => `<div class="cv tint" data-i="${i}"><img src="${esc(a.images?.[0]?.url || '')}" alt=""></div>`).join('')}</div>
    <button class="cfa l" data-step="-1" aria-label="Previous">‹</button><button class="cfa r" data-step="1" aria-label="Next">›</button>
    <div class="cfi"></div>
    <div class="dots">${al.map((_, i) => `<i data-i="${i}"></i>`).join('')}</div>
    <div class="chips"><button class="mixchip" data-act="smartmix">✦ ${T('Smart mix')}</button><button class="mixchip" data-act="daymix">${dayPart().ic} ${T(dayPart().name)}</button><button class="mixchip" data-act="newrel">🆕 ${T('New releases')}${REL.items.some(r => r.fresh) ? ' · ' + REL.items.filter(r => r.fresh).length : ''}</button><button class="mixchip" data-act="imp">＋ ${T('Playlist from a list')}</button>${homeTracks.top.slice(0, 8).map((t, i) => `<button data-act="track:top:${i}"><span class="tint"><img src="${esc(t.album?.images?.at(-1)?.url || '')}" alt=""></span>${esc(t.name)}</button>`).join('')}</div></div>
    <div id="homePls">${homePls()}</div>
    ${ta?.items?.length ? `<div class="sh">${T('Your top artists')}</div><div class="hart">${ta.items.slice(0, 10).map(a => `<button data-act="artist:${esc(a.id)}"><span class="tint"><img src="${esc(a.images?.[0]?.url || '')}" alt="" loading="lazy"></span>${esc(a.name)}</button>`).join('')}</div>` : ''}`;
  let cur = 0;
  const cfSet = k => {
    k = (k % al.length + al.length) % al.length || 0; cur = k;
    const a = al[k], info = L2.querySelector('.cfi');
    if (!a) { info.innerHTML = `<h1>${italic(greet())}</h1>`; return; }
    L2.querySelectorAll('.cf .cv').forEach(c => { let d = ((c.dataset.i - k) % al.length + al.length) % al.length; if (d > al.length / 2) d -= al.length; c.style.setProperty('--d', d); c.style.setProperty('--ad', Math.abs(d)); c.classList.toggle('on', !d); c.classList.toggle('far', Math.abs(d) > 2); });
    L2.querySelectorAll('.dots i').forEach(i => i.classList.toggle('on', +i.dataset.i === k));
    info.innerHTML = `<h1>${italic(a.name)}</h1><div class="muted">${esc([a._by, ago(a._at)].filter(Boolean).join(' · '))}</div><button class="primary" data-act="play:${esc(a.uri)}">▶ ${T('Play')}</button>`;
  };
  const greet = () => T(new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening');
  L2.querySelector('.cf').onclick = L2.querySelector('.dots').onclick = e => {
    const el = e.target.closest('[data-i]'); if (!el) return;
    el.classList.contains('on') && el.classList.contains('cv') ? act(al[+el.dataset.i]._act || 'album:' + al[+el.dataset.i].id) : cfSet(+el.dataset.i);
  };
  const cf = L2.querySelector('.cf'); let wheelAt = 0, downX = null;
  L2.querySelectorAll('.cfa').forEach(b => b.onclick = () => cfSet(cur + +b.dataset.step));
  cf.onwheel = e => { e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 4 || Date.now() - wheelAt < 280) return; wheelAt = Date.now(); cfSet(cur + Math.sign(d)); };
  cf.onpointerdown = e => { downX = e.clientX; };
  cf.onpointerup = e => { if (downX === null) return; const dx = e.clientX - downX; downX = null;
    if (Math.abs(dx) > 40) { cf.dataset.dragged = 1; cfSet(cur - Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / 160))); } };
  cf.addEventListener('click', e => { if (cf.dataset.dragged) { e.stopImmediatePropagation(); delete cf.dataset.dragged; } }, true);
  cfSet(0);
}
async function artistPage(id) {
  const v = 'artist:' + id, c = vmem.get(v); if (c) return drawArtist(c); // drugi put odmah, bez 10 zahtjeva
  $('#list').innerHTML = skel();
  const a = await sp(`/artists/${id}`);
  // Personal tier nema /artists/{id}/top-tracks, pa popularne pjesme tražimo pretragom
  const [st, al, fol] = await Promise.all([
    sp('/search?' + new URLSearchParams({ q: `artist:"${a.name}"`, type: 'track', limit: 10 })).catch(() => null),
    disco(id).catch(() => null),
    sp(`/me/library/contains?uris=${a.uri}`).catch(() => null)]);
  if (view !== v) return;
  const d = { a, top: (st?.tracks?.items || []).filter(t => t?.artists.some(x => x.id === id)), more: [], following: Array.isArray(fol) && fol[0], albums: al || [] };
  drawArtist(d);
  // vlasnik želi sve pjesme izvođača: Spotify nema endpoint za to, pa ih skupimo iz cijele diskografije (/albums?ids= po 20, inače album po album)
  if (d.albums.length) {
    const ids = d.albums.slice(0, 120).map(x => x.id), full = [];
    for (let k = 0; k < ids.length; k += 20) { const part = ids.slice(k, k + 20);
      const r = await sp('/albums?ids=' + part.join(',')).then(j => j.albums, () => Promise.all(part.map(x => sp('/albums/' + x).catch(() => null))));
      full.push(...(r || []).filter(Boolean)); if (view !== v) return; }
    const seen = new Set(d.top.map(t => t.name.toLowerCase()));
    for (const x of full) for (const t of x.tracks?.items || []) if (t.artists?.some(y => y.id === id) && !seen.has(t.name.toLowerCase())) { seen.add(t.name.toLowerCase()); d.more.push({ ...t, album: { id: x.id, name: x.name, images: x.images, uri: x.uri } }); }
    if (d.more.length) { const y = scroller().scrollTop; drawArtist(d); scroller().scrollTop = y; } // dopuna ne smije baciti na vrh
  }
  vmem.set(v, { d });
}
function drawArtist({ a, top, more, following, albums }) {
  renderList([...top, ...more], a.name, null, { img: a.images?.[0]?.url, round: true, nostats: true, kind: T('Artist'), sub: (a.genres || []).slice(0, 3).join(', '),
    btns: `<button class="ghost" data-act="follow:${a.uri}:${following ? 1 : 0}">${following ? T('Following') : T('Follow')}</button>` },
    `<div class="sh">${more.length ? T('All songs') : T('Popular')}</div>`);
  const grp = (t, list) => list.length ? `<div class="sh">${t} <span class="muted s">${list.length}</span></div><div class="dgrid">${list.map(x => card(x.images?.[0]?.url, x.name, `${(x.release_date || '').slice(0, 4)}${x.total_tracks > 1 ? ' · ' + T('{0} songs', x.total_tracks) : ''}`, 'album:' + x.id)).join('')}</div>` : '';
  if (albums.length) $('#list').insertAdjacentHTML('beforeend', `<div class="disco"><div class="kind">${T('Discography')}</div>` + grp(T('Albums'), albums.filter(x => x.album_type !== 'single')) + grp(T('Singles & EPs'), albums.filter(x => x.album_type === 'single')) + '</div>');
}
// Cijela diskografija: Personal tier dopušta najviše 10 po stranici, pa listamo stranice (do 200), bez duplih izdanja, najnovije prvo.
async function disco(id) {
  const base = `/artists/${id}/albums?include_groups=album,single,compilation&limit=10`, f = await sp(base), offs = [];
  for (let o = 10; o < Math.min(f.total || 0, 200); o += 10) offs.push(o);
  const rest = (await Promise.all(offs.map(o => sp(base + '&offset=' + o).then(r => r.items, () => [])))).flat(), seen = new Set();
  return [...f.items, ...rest].filter(x => x && !seen.has(x.album_type + '|' + x.name.toLowerCase()) && seen.add(x.album_type + '|' + x.name.toLowerCase())).sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
}
Object.assign(HR, { 'Recent searches': 'Nedavno traženo', 'Clear': 'Očisti', 'Your artists': 'Tvoji izvođači', 'Browse': 'Istraži', 'All songs': 'Sve pjesme', 'Discography': 'Diskografija', 'Singles & EPs': 'Singlovi i EP-ovi' });
async function playUris(body) {
  if (LK.rem) return linkCmd('uris', { b: body });
  if (!(await needDev())) return window.NWAndroid || toast(T('Player is still connecting, try again in a second.'));
  if (SCP.on) scStop(); // Spotify pjesma uvijek gasi SoundCloud i vraća traku na Spotify
  if (!MIX.active) keepQ(null); // kontekst bez popisa (kartica na Homeu): drži ga Spotify
  await sendPlay(body).catch(e => toast(e.message, 'err'));
  if (player?.poll) [250, 700, 1500].forEach(ms => setTimeout(player.poll, ms));
}
function act(a) {
  const [k, ...rest] = a.split(':'), v = rest.join(':');
  if (k === 'q') { $('#q').value = v; return search(v); }
  if (k === 'qclear') { localStorage.removeItem('nw_qhist'); return searchHome(); }
  if (k === 'pl') return show(v, document.querySelector(`[data-pl="${v}"]`));
  if (k === 'view') return show(v, document.querySelector(`[data-view="${v}"]`));
  if (k === 'album' || k === 'artist') return show(a, null);
  if (k === 'follow') { const [uri, on] = [rest.slice(0, 3).join(':'), rest[3] === '1'];
    vmem.delete(view); return sp(`/me/library?uris=${uri}`, { method: on ? 'DELETE' : 'PUT' }).then(() => { toast(T(on ? 'Unfollowed' : 'Following')); show(view, null); }, e => toast(e.message, 'err')); }
  if (['track', 'play', 'playall', 'sc'].includes(k)) MIX.active = false; if (['track', 'play', 'playall', 'sc', 'mixplay'].includes(k)) RET = null; // novo puštanje; dodane pjesme ostaju u redu
  if (k === 'play') return playUris(v.includes(':track:') ? { uris: [v] } : { context_uri: v });
  if (k === 'qplay') return qPlay(v);
  if (k === 'qdrop') { const q = upcoming().find(z => z.k === v); return q && qDrop(v, q.x); }
  if (k === 'sc') { SCP.ord = scAll().map(x => ({ url: x.url, title: x.title, user: x.user, art: x.art })); return scPlay(v); }
  if (k === 'scimp') return scImport(v);
  if (k === 'scask') return ask(T('SoundCloud playlist or likes link'), '').then(async u => { if (!u) return; const l = scUrl(u.match(/https?:\/\/\S+/)?.[0] || ''); l ? scImport(await scResolve(l)) : toast(T('Nothing to import from this link.'), 'err'); });
  if (k === 'plf') { plFilter = v || ''; return library(); }
  if (k === 'pladd') return plAddMenu(...lastXY);
  if (k === 'plmenu') return plMenu(v, lastXY[0] - 180, lastXY[1]);
  if (k === 'tomix') { const m = { id: Date.now().toString(36), name: v, items: tracks.filter(t => t.uri?.startsWith('spotify:track:')).map(spItem) }; if (!m.items.length) return;
    mixes.push(m); try { mixSave(); } catch { mixes.pop(); return toast(T('Not enough space on this device.'), 'err'); }
    toast(T('{0} copied to Nightwave', v) + ' ✓'); return show('mix:' + m.id, null); }
  if (k === 'aimix') return show('aimix', null);
  if (k === 'retry') return show(v, document.querySelector(`.nav[data-view="${v}"]`) || null);
  if (k === 'smartmix') return smartMix();
  if (k === 'daymix') return dayMix();
  if (k === 'newrel') return show('new', null);
  if (k === 'imp') return show('imp', null);
  if (k === 'scsync') return scSync(true);
  if (k === 'scadd') { const x = scAll().find(z => z.url === v); return x && menu(lastXY[0], lastXY[1], [{ h: x.title }, { t: '⇥  ' + T('Add to queue'), f: () => addQ({ src: 'sc', ...x }) }, ...mixMenuItems({ src: 'sc', ...x })]); }
  if (k === 'mixplay') { const [id, i] = v.split(':'); return mixGo(id, +i || 0); }
  if (k === 'mixmore') { const [id, i] = v.split(':'); return mixItemMenu(id, +i); }
  if (k === 'mixdel') { const [id, i] = v.split(':'), m = mixGet(id); m.items.splice(+i, 1); mixSave(); return mixView(id); }
  if (k === 'scdel') { SCP.list = SCP.list.filter(x => x.url !== v); linkDel[v] = Date.now(); localStorage.nw_del = JSON.stringify(linkDel); scSave(); linkSc(); cloudSoon(); return scView(); }
  if (k === 'track') { const [list, i] = v.split(':'), l = homeTracks[list]; if (SCP.on) scStop(); return needDev().then(d => { if (!d) return; const old = Q; setQ(null, l, +i); return startIn(l[+i], null, 0, old); }); }
  if (k === 'playall') return ctx && !tracks.length ? playUris({ context_uri: ctx }) : tracks.length && (ok => ok.length ? playTrack(ok[state?.shuffle ? Math.random() * ok.length | 0 : 0]) : deadToast())(tracks.map((t, i) => i).filter(i => !isDead(tracks[i])));
}

// ---------- Lajkovi ----------
// Sve stranice odjednom (po 5 zahtjeva paralelno), da se vide sve pjesme, ne samo prvih 50/100.
async function allPages(path, limit, first) {
  const offs = []; for (let o = first.items.length; o < (first.total || 0); o += limit) offs.push(o);
  const out = [...first.items], get = o => sp(`${path}?limit=${limit}&offset=${o}`).then(r => r.items);
  // stranica koja ne prođe označi listu nepotpunom (miss), da se takva ne spremi kao cijela
  for (let i = 0; i < offs.length; i += 3) out.push(...(await Promise.all(offs.slice(i, i + 3).map(o => get(o).catch(() => get(o)).catch(() => (out.miss = true, []))))).flat());
  return out;
}
const likeSeen = new Set();
async function checkLiked(ids) {
  ids = ids.filter(id => id && !likeSeen.has(id)); ids.forEach(id => likeSeen.add(id));
  for (let i = 0; i < ids.length; i += 40) {
    const part = ids.slice(i, i + 40);
    const r = await spBg('/me/library/contains?uris=' + part.map(id => 'spotify:track:' + id).join(',')).catch(() => null);
    if (!Array.isArray(r)) return part.forEach(id => likeSeen.delete(id));
    part.forEach((id, k) => r[k] ? liked.add(id) : liked.delete(id));
  }
  paintLikes();
}
function paintLikes() {
  document.querySelectorAll('[data-like]').forEach(b => { const on = liked.has(b.dataset.like); b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡'; });
  const n = $('#npLike'); n.classList.toggle('hidden', !curId); n.classList.toggle('on', liked.has(curId)); n.textContent = liked.has(curId) ? '♥' : '♡';
}
// jedan lajk ne smije tražiti ponovno učitavanje cijele biblioteke
function likedEdit(id, on) { if (!likedMem) return; const t = [state?.track_window?.current_track, ...tracks].find(x => x?.id === id), l = likedMem.filter(x => x.id !== id);
  if (on && t) likedSet([{ ...slimT(t), type: 'track', _added: new Date().toISOString() }, ...l], likedN + 1 - (likedMem.length - l.length)); else if (!on && l.length < likedMem.length) likedSet(l, likedN - 1); }
async function toggleLike(id) {
  if (/^sc:/.test(id)) return;
  const on = !liked.has(id);
  await sp(`/me/library?uris=spotify:track:${id}`, { method: on ? 'PUT' : 'DELETE' }).then(() => {
    on ? liked.add(id) : liked.delete(id); paintLikes(); likedEdit(id, on); toast(T(on ? 'Added to liked ♥' : 'Removed from liked'));
  }, e => toast(e.message, 'err'));
}

// ---------- Playliste: izrada, dodavanje, micanje ----------
function ask(title, value = '', input = true) {
  $('#askT').textContent = title; $('#askIn').value = value; $('#askIn').classList.toggle('hidden', !input);
  $('#ask').returnValue = ''; $('#ask').showModal(); if (input) $('#askIn').select();
  return new Promise(res => $('#ask').addEventListener('close', () => res($('#ask').returnValue === 'ok' ? (input ? $('#askIn').value.trim() : true) : null), { once: true }));
}
async function newPlaylist(uris = []) {
  const name = await ask(T('New playlist'), T('My playlist')); if (!name) return;
  try {
    const p = await sp('/me/playlists', { method: 'POST', body: JSON.stringify({ name, public: false }) });
    if (uris.length) await sp(`/playlists/${p.id}/items`, { method: 'POST', body: JSON.stringify({ uris }) });
    toast(T('Created playlist "{0}"', name)); await loadPlaylists();
  } catch (e) { toast(e.message, 'err'); }
}
async function addTo(pid, uris) {
  try { await sp(`/playlists/${pid}/items`, { method: 'POST', body: JSON.stringify({ uris }) }); toast(T('Added to {0}', pls.find(p => p.id === pid)?.name || T('playlist')));
    if (view === pid) show(pid, document.querySelector(`[data-pl="${pid}"]`)); } catch (e) { toast(e.message, 'err'); }
}
async function removeFrom(pid, uri) {
  try { await sp(`/playlists/${pid}/items`, { method: 'DELETE', body: JSON.stringify({ items: [{ uri }] }) }); toast(T('Removed from playlist'));
    show(pid, document.querySelector(`[data-pl="${pid}"]`)); } catch (e) { toast(e.message, 'err'); }
}
async function renamePl(pid) {
  const p = pls.find(x => x.id === pid), name = await ask(T('Rename playlist'), p?.name); if (!name) return;
  try { await sp(`/playlists/${pid}`, { method: 'PUT', body: JSON.stringify({ name }) }); await loadPlaylists(); if (view === pid) $('#title').textContent = name; } catch (e) { toast(e.message, 'err'); }
}
async function deletePl(pid) {
  const p = pls.find(x => x.id === pid);
  if (!await ask(T('Delete "{0}" from your library?', p?.name), '', false)) return;
  try { await sp(`/me/library?uris=spotify:playlist:${pid}`, { method: 'DELETE' }); toast(T('Playlist deleted')); await loadPlaylists();
    if (view === pid) show('home', document.querySelector('[data-view=home]')); } catch (e) { toast(e.message, 'err'); }
}

// ---------- Kontekstni meni ----------
function menu(x, y, items) {
  const m = $('#menu');
  m.innerHTML = items.map((it, k) => it.h ? `<div class="mh">${esc(it.h)}</div>` : `<button data-k="${k}">${esc(it.t)}</button>`).join('');
  m.onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-k]'); if (!b) return; const it = items[b.dataset.k]; if (!it.keep) hideMenu(); it.f(); };
  m.classList.remove('hidden'); $('#toast').classList.remove('on'); // poruka ne smije prekriti izbornik
  m.style.left = Math.min(x, innerWidth - m.offsetWidth - 8) + 'px'; m.style.top = Math.min(y, innerHeight - m.offsetHeight - 8) + 'px';
}
const hideMenu = () => $('#menu').classList.add('hidden');
function trackMenu(i, x, y) {
  const t = tracks[i];
  const items = [
    { t: '▶  ' + T('Play'), f: () => playTrack(i) },
    { t: '⇥  ' + T('Add to queue'), f: () => addQ(spItem(t)) },
    { t: '＋  ' + T('Add to playlist') + ' ›', keep: true, f: () => menu(x, y, [{ h: T('Add to playlist') }, { t: '＋ ' + T('New playlist') + '…', f: () => newPlaylist([t.uri]) },
      ...pls.filter(p => mine(p.id)).map(p => ({ t: p.name, f: () => addTo(p.id, [t.uri]) })), ...mixMenuItems(spItem(t))]) },
  ];
  if (mine(view)) items.push({ t: '✕  ' + T('Remove from this playlist'), f: () => removeFrom(view, t.uri) });
  items.push({ t: liked.has(t.id) ? '♥  ' + T('Unlike') : '♡  ' + T('Like'), f: () => toggleLike(t.id) },
    { t: '🔗  ' + T('Copy link'), f: () => navigator.clipboard.writeText(trackUrl(t.id)).then(() => toast(T('Link copied'))) },
    ...t.artists.filter(a => a.id).slice(0, 3).map(a => ({ t: '👤  ' + T('Go to {0}', a.name), f: () => show('artist:' + a.id, null) })),
    ...(t.album?.id ? [{ t: '💿  ' + T('Go to album'), f: () => show('album:' + t.album.id, null) }] : []),
    { t: '🏷  ' + T('Tag…'), f: () => tagItem(spItem(t)) }, { t: '✦  ' + T('Similar songs'), f: () => similarMix(spItem(t)) },
    { t: 'ⓘ  Info', f: () => info(t.id) });
  menu(x, y, items);
}

// ---------- Info (Spotify + DistroKids) ----------
const cpSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="3"/><path d="M5 15a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 1"/></svg>';
const kv = rows => `<dl class="kv">${rows.filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
function chart(j) {
  const plots = (j?.spotifyStreams?.plots || []).slice(-28), vals = plots.map(p => p.evolution || 0); // value je ukupno, evolution je taj dan
  if (!plots.at(-1)?.value) return '';
  const max = Math.max(...vals, 1), w = 600 / vals.length, sum = vals.reduce((a, b) => a + b, 0), n = x => Math.round(x).toLocaleString(L), day = p => new Date(p.date).toLocaleDateString(L, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `<div class="inum"><b>${n(plots.at(-1).value)}</b><span><b>${sum > 0 ? '+' : ''}${n(sum)}</b>${T('in 28 days')}</span><span><b>${sum > 0 && sum < vals.length ? '&lt;1' : n(sum / vals.length)}</b>${T('a day')}</span></div>
  ${vals.some(v => v > 0) ? `<svg class="chart" viewBox="0 0 600 120" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--a2)"/><stop offset="1" style="stop-color:var(--a1)"/></linearGradient></defs>
  ${vals.map((v, i) => { const h = Math.max(v / max * 116, 2); return `<rect x="${i * w + 2}" y="${120 - h}" width="${Math.max(w - 4, 1)}" height="${h}" rx="3" fill="url(#g)"><title>${plots[i].date.slice(0, 10)}: ${v.toLocaleString(L)}</title></rect>`; }).join('')}</svg><div class="iax"><span>${day(plots[0])}</span><span>${day(plots.at(-1))}</span></div>` : ''}`;
}
$('#infoBody').onclick = e => { const b = e.target.closest('[data-copy]'); if (b) navigator.clipboard.writeText(b.dataset.copy).then(() => { const x = b.dataset.t ||= b.innerHTML; b.textContent = T('Copied ✓'); setTimeout(() => b.innerHTML = x, 1200); }, e => toast(e.message, 'err')); }; // toast bi bio iza prozora
$('#info').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close(); }; // dodir pokraj kartice zatvara
async function info(id) {
  info.id = id; const body = $('#infoBody'); body.innerHTML = `<p class="muted">${T('Loading…')}</p>`; $('#info').classList.add('song'); $('#info').open || $('#info').showModal();
  try {
    const t = await sp(`/tracks/${id}`), a = await sp(`/albums/${t.album.id}`).catch(() => t.album); if (info.id !== id) return;
    // Spotify ne daje uvijek ISRC, UPC i izdavača; kad stigne DistroKids, isti podaci se dopune
    const code = (n, v) => v ? `<div class="icode"><small>${n}</small><b>${esc(v)}</b><button class="cp" data-copy="${esc(v)}" aria-label="${T('Copy')} ${n}">${cpSvg}</button></div>` : '';
    const main = d => { const da = d?.album || {}, cs = a.copyrights?.length ? a.copyrights : da.copyrights || [], c = cs.find(x => x.type === 'C')?.text, p = cs.find(x => x.type === 'P')?.text, codes = code('ISRC', t.external_ids?.isrc || d?.external_ids?.isrc) + code('UPC', a.external_ids?.upc || da.external_ids?.upc);
      return (codes && `<div class="icodes">${codes}</div>`) + kv([['Album', a.name], [T('Released'), a.release_date && new Date(a.release_date).toLocaleDateString(L, { year: 'numeric', ...a.release_date.length > 4 && { month: 'long' }, ...a.release_date.length > 7 && { day: 'numeric' }, timeZone: 'UTC' })], ['Label', a.label || da.label],
        ...(c === p ? [['© ℗', c]] : [['©', c], ['℗', p]]), [T('Tracks on album'), a.total_tracks > 1 ? a.total_tracks : '']]); };
    const sec = (name, html, cls = '') => `<section class="itile ${cls}"><small>${name}</small>${html}</section>`, wait = '<i class="iwait"></i>', no = m => `<p class="muted s">${esc(m || T('No data.'))}</p>`;
    body.innerHTML = `<div class="ihead"><img src="${esc(a.images?.[0]?.url || '')}" alt=""><div><h3${t.name.length > 26 ? ' class="long"' : ''}>${esc(t.name)}</h3><div class="ia">${esc(t.artists.map(x => x.name).join(', '))}</div>
      <div class="ichips">${t.explicit ? `<span title="Explicit">E</span>` : ''}<span>${fmt(t.duration_ms)}</span>${a.release_date ? `<span>${esc(a.release_date.slice(0, 4))}</span>` : ''}</div></div></div>
      <div id="dkInfo">${sec(T('Distributor'), wait, 'idist')}${sec(T('Streams'), wait)}</div><div id="infoMain">${main()}</div><div id="infoCr"></div><button class="ghost ilink" data-copy="${trackUrl(id)}">${T('Copy link')}</button>`;
    const [lic, ti, cr, st] = await Promise.allSettled([licensor(id), dkGet('/api/v2/track/info', id, 7), dkGet('/api/track/credits', id, 30), dkGet('/api/track/stream-stats', id, .8, { number_of_days: 28 })]);
    if (info.id !== id) return; // u međuvremenu otvorena druga pjesma
    $('#infoMain').innerHTML = main(ti.value);
    const l = lic.value, up = l?.catalog_insertion_date?.seconds, av = ti.value?.geo?.label || ti.value?.availability, who = {};
    for (const c of cr.value?.data?.trackUnion?.creditsTrait?.contributors?.items || []) (who[c.name] ||= new Set()).add(c.role);
    const sub = [up && T('Uploaded') + ' ' + new Date(up * 1000).toLocaleDateString(L, { day: 'numeric', month: 'short', year: 'numeric' }), av && T(av === 'No' ? 'Not on Spotify anymore' : av)].filter(Boolean).join(' · ');
    const down = lic.reason && st.reason && lic.reason.message === st.reason.message; // ista greška (npr. potrošeni upiti) samo jednom
    $('#dkInfo').innerHTML = sec(T('Distributor'), l ? `<b class="idn">${esc(l.distributor?.name || T('Unknown'))}</b>${sub && `<span class="muted s">${esc(sub)}</span>`}` : no(lic.reason.message), 'idist') + (down ? '' : sec(T('Streams'), st.value ? chart(st.value) || no() : no(st.reason?.message)));
    if (Object.keys(who).length) $('#infoCr').innerHTML = sec(T('Credits'), kv(Object.entries(who).map(([k, v]) => [k, [...v].join(', ')])));
  } catch (e) { body.innerHTML = `<p class="muted">${esc(e.message)}</p>`; }
}

// ---------- Postavke ----------
function openSettings(msg) {
  $('#scOn').checked = cfg.sc !== false; $('#scGain').value = cfg.scGain ?? 60; $('#scGainV').textContent = (cfg.scGain ?? 60) + '%'; $('#vizOn').checked = cfg.viz !== false; $('#xfade').value = cfg.xfade ?? 5; $('#xfade').oninput(); $('#scUser').value = cfg.scUser || ''; $('#cid').value = cfg.clientId || ''; $('#dkey').value = cfg.dkKey || ''; $('#dcid').value = cfg.discordId || ''; $('#aikey').value = cfg.aiKey || ''; $('#aimodel').value = cfg.aiModel || ''; $('#aiSpent').textContent = T('AI today: {0} of {1} ¢', (aiSpent() * 100).toFixed(1), AI_CAP * 100); $('#redir').textContent = REDIRECT;
  $('#dkStatus').textContent = ''; if (typeof msg === 'string') toast(msg); $('#setKeys').open = !cfg.clientId; $('#settings').returnValue = ''; $('#settings').showModal(); $('.sbody').scrollTop = 0; // returnValue ostaje od prošlog spremanja
}
$('#settings').addEventListener('close', () => {
  if ($('#settings').returnValue !== 'save') return;
  const changed = cfg.clientId !== $('#cid').value.trim();
  const dkOld = cfg.dkKey; cfg.clientId = $('#cid').value.trim(); cfg.dkKey = $('#dkey').value.trim(); if (cfg.dkKey !== (dkOld || '')) { cfg.dkAt = Date.now(); linkDk(); cloudSoon(); }
  if (cfg.discordId && !$('#dcid').value.trim()) fetch('/discord', { method: 'POST', body: JSON.stringify({ client_id: cfg.discordId, clear: true }) }).catch(() => {});
  cfg.discordId = $('#dcid').value.trim(); lastPresence = ''; cfg.sc = $('#scOn').checked; cfg.scGain = +$('#scGain').value; cfg.viz = $('#vizOn').checked; cfg.xfade = +$('#xfade').value; scNav(); const su = $('#scUser').value.trim(); if (su !== (cfg.scUser || '')) { cfg.scUser = su; setTimeout(() => scSync(true), 300); }
  if (cfg.aiKey !== $('#aikey').value.trim() || cfg.aiModel !== $('#aimodel').value.trim()) { cfg.aiKey = $('#aikey').value.trim(); cfg.aiModel = $('#aimodel').value.trim(); lyr.id = null; if (npOpen()) openNp(); }
  localStorage.nw_cfg = JSON.stringify(cfg); toast(T('Saved ✓'));
  if (cfg.dkKey && cfg.dkKey !== dkOld) dkTest().then(m => toast(T('Saved ✓ DistroKids key works') + m), e => toast(T('Saved, but DistroKids: ') + e.message));
  lastNp = null; renderNow();
  if (changed) logout(); else if (tracks.length) renderList(tracks, $('#title').textContent, ctx);
});
// Tema: boje iz color pickera, spremaju se odmah
// Paleta = 4 boje (Main, Accent, Light, Dark). Vlastita boja: ostale tri po zlatnom rezu (HSB).
const hsb = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); }; return '#' + [f(5), f(3), f(1)].map(x => x.toString(16).padStart(2, '0')).join(''); };
const hueOf = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (!d) return 0; const h = mx === r ? (g - b) / d % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
const fromMain = hex => { const h = hueOf(hex); return { main: hsb(h, .8, .7), accent: hsb((h - 137.5 + 360) % 360, .8, .95), light: hsb(h, .31, .81), dark: hsb(h, .8, .27) }; };
const lum = hex => { const c = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const PALS = [
  ['Nightwave', { main: '#896ede', accent: '#4fd8ff', light: '#c4b5f0', dark: '#361968' }],
  ['Gaming', { main: '#723bfa', accent: '#b9f500', light: '#c4aefd', dark: '#18181c' }],
  ['Streetwear', { main: '#b3122a', accent: '#fecd00', light: '#ffefef', dark: '#430107' }],
  ['Sport', { main: '#0e7bc1', accent: '#c8ff3d', light: '#cfe6f5', dark: '#06324f' }],
  ['Premium', { main: '#dfe5eb', accent: '#ef233c', light: '#dfe5eb', dark: '#111217' }],
  ['Sweet', { main: '#bc164d', accent: '#ffe164', light: '#ffd0df', dark: '#4a0820' }],
  // vlasnik, 19.12.: tri palete iz videa (brown/pale gold/glowing gold, lime/black/hot pink, black/ice white/aurora green)
  ['Still Waters', { main: '#f1d9a8', accent: '#ffc34d', light: '#f1d9a8', dark: '#603e1e' }],
  ['Loudhouse', { main: '#c8ef35', accent: '#ff2e93', light: '#e4f7a0', dark: '#111111' }],
  ['Northern', { main: '#e8eef2', accent: '#2ef08a', light: '#e8eef2', dark: '#000412' }],
];
function setPal(p) {
  p = { ...p, 'on-accent': lum(p.accent) > .35 ? '#111' : '#fff' }; // tekst na akcentu: crn na svijetlom, bijel na tamnom (kontrast)
  Object.entries(p).forEach(([k, v]) => document.documentElement.style.setProperty('--' + k, v));
  localStorage.nw_pal = JSON.stringify(p); localStorage.removeItem('nw_theme'); paintPal();
}
function paintPal() {
  const cur = JSON.parse(localStorage.nw_pal || 'null')?.main || PALS[0][1].main;
  $('#pal').innerHTML = PALS.map(([n, p], i) => `<button type="button" data-i="${i}" class="${p.main === cur ? 'on' : ''}" aria-pressed="${p.main === cur}"><span>${['dark', 'main', 'light', 'accent'].map(k => `<i style="background:${p[k]}"></i>`).join('')}</span><small>${n}</small></button>`).join('');
  $('#palMain').value = cur;
}
$('#pal').onclick = e => { const b = e.target.closest('[data-i]'); if (b) setPal(PALS[b.dataset.i][1]); };
$('#palMain').oninput = e => setPal(fromMain(e.target.value));
localStorage.removeItem('nw_theme'); paintPal();
$('#testDk').onclick = async () => {
  const old = cfg.dkKey; cfg.dkKey = $('#dkey').value.trim(); $('#dkStatus').textContent = T('Checking…');
  try { $('#dkStatus').textContent = T('Key works ✓') + await dkTest(); }
  catch (e) { $('#dkStatus').textContent = T("Doesn't work: ") + e.message; }
  cfg.dkKey = old;
};

// ---------- Now playing + tekstovi (LRCLIB preko lokalnog servera) ----------
let lyr = { id: null, lines: [], cur: -1 };
// dok svira SoundCloud, Now playing prikazuje SC pjesmu (ne zadnju sa Spotifyja)
const scTrack = () => { const c = SCP.on && SCP.cur; if (!c) return null; const u = scArt(c.art);
  return { id: 'sc:' + c.url, sc: true, url: c.url, name: c.title, artists: [{ name: c.user }], album: { name: '', images: [{ url: u }, { url: u }, { url: u }] } }; };
const curTrack = () => scTrack() || state?.track_window?.current_track;
const curDur = () => SCP.on ? SCP.dur : state?.duration || 0, curPaused = () => SCP.on ? !SCP.playing : !state || state.paused;
const curPos = () => SCP.on ? SCP.pos : state ? Math.min(state.duration, state.position + (state.paused ? 0 : Date.now() - state.at)) : 0;
const npOpen = () => !$('#npv').classList.contains('hidden');
// Zamućena pozadina se nacrta jednom u malu sliku. CSS blur preko cijelog ekrana GPU je računao u svakom kadru.
function paintBg(t) {
  const u = t.album.images[1]?.url || t.album.images[0]?.url || ''; if (paintBg.u === u) return; paintBg.u = u; const flat = on => $('#npvBg').classList.toggle('flat', on); if (!u) return $('#npvBg').src = u;
  const i = new Image(); i.crossOrigin = 'anonymous'; const go = im => { if (paintBg.u !== u) return; const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.filter = 'blur(5px) saturate(1.6) brightness(.6)'; x.drawImage(im, -8, -8, 64, 64); try { $('#npvBg').src = c.toDataURL(); flat(true); } catch { $('#npvBg').src = u; flat(false); } };
  i.onload = () => go(i); i.onerror = () => { if (paintBg.u === u) paintBg.u = '', $('#npvBg').src = u, flat(false); }; i.src = u;
}
async function openNp(e) {
  if (e?.type && SH.stop && !SH.to) return sheetTo(1); // dodir dok se zatvara: vrati ga gore
  // mini player pokazuje zadnju pjesmu i kad Spotify još ništa ne svira: tap je pokrene umjesto poruke "Nothing playing"
  if (!curTrack() && lastTrack && !SCP.on) { await playLast(); for (let i = 0; i < 20 && !curTrack(); i++) await new Promise(r => setTimeout(r, 250)); }
  const t = curTrack(); if (!t) return toast(T('Nothing playing'));
  const fly = narrow() && $('#npv').classList.contains('hidden');
  $('#npv').classList.remove('hidden');
  $('#npvArt').src = t.album.images[0]?.url || ''; $('#npvTitle').textContent = t.name; $('#npvArtist').textContent = t.artists.map(a => a.name).join(', ');
  { const s = $('#npv').style, u = t.album.images[0]?.url; s.setProperty('--cov', u ? `url("${u.replace(/"/g, '%22')}")` : 'none'); const n = [...t.name].length || 1; s.setProperty('--n', n); $('#npvTitle').classList.toggle('long', n > 20); } // PC kartica s naslovom: pozadina i veličina slova
  $('#npvCap').textContent = `${t.artists.map(a => a.name).join(' x ')} · ${t.name}`.toUpperCase();
  paintBg(t); $('#isArt').src = t.album.images.at(-1)?.url || '';
  $('#isTitle').textContent = t.name; if (!lyr.busy) $('#isArtist').textContent = t.artists.map(a => a.name).join(', ');
  tint(t.album.images.at(-1)?.url); paintNp(); paintQ(); if (fly) sheetIn();
  return loadLyr(t);
}
// Tekst se učita i bez otvorenog Now playing (treba ga i fullscreen).
async function loadLyr(t) {
  if (lyr.id === t.id) { if (lyr.aiErr && !lyr.busy && !window.NWAndroid) aiPlan(t); return; }
  $('#npv').classList.add('nolyr'); // mobitel: kartica teksta postoji samo kad ima teksta
  aiBusy(false); lyr = { id: t.id, lines: [], cur: -1, lang: lyricLang(t.name) }; $('#wid').innerHTML = ''; $('#lyr').className = 'lyr'; $('#lyr').innerHTML = `<p>${T('Loading…')}</p>`;
  const q = { track_name: t.name, artist_name: t.artists[0]?.name, album_name: t.album.name, duration: Math.round(curDur() / 1000) };
  let j = await fetch('/lrc/api/get?' + new URLSearchParams(q)).then(r => r.ok ? r.json() : null).catch(() => null);
  if (lyr.id !== t.id) return;
  const draw = j => {
    lyr.lang = lyricLang(j?.syncedLyrics || j?.plainLyrics || t.name); $('#npv').classList.toggle('nolyr', !j?.syncedLyrics && !j?.plainLyrics); $('#npv').classList.toggle('plainlyr', !j?.syncedLyrics); $('#npv').classList.remove('lall'); $('#lyrAll').textContent = T('Show all'); paintQ(true);
    if (j?.syncedLyrics) {
      $('#lyr').className = 'lyr';
      lyr.lines = j.syncedLyrics.split('\n').map(l => l.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)/)).filter(Boolean).map(m => ({ ms: (+m[1] * 60 + +m[2]) * 1000, txt: m[3] || '♪' }));
      // Svaka riječ je span (karaoke punjenje); najzanimljivija riječ u stihu dobije naglasak.
      $('#lyr').innerHTML = lyr.lines.map(l => { let kw = keyword(l.txt); return `<p data-ms="${l.ms}">${l.txt.split(/\s+/).map(w => { const em = kw && w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '').replace(/^'+/, '') === kw; if (em) kw = ''; return `<span${em ? ' class="em"' : ''}>${esc(w)}</span>`; }).join(' ')}</p>`; }).join('');
    } else if (j?.plainLyrics) { lyr.plain = j.plainLyrics; $('#lyr').className = 'lyr plain'; $('#lyr').innerHTML = j.plainLyrics.split('\n').map(l => `<p>${esc(l) || '&nbsp;'}</p>`).join(''); }
    else $('#lyr').innerHTML = `<p>${T('No lyrics found for this song.')}</p>`;
  };
  if (j?.syncedLyrics || j?.plainLyrics) draw(j);
  // bez sinkanog teksta: potraži drugu objavu iste pjesme koja ga ima; trajanje mora odgovarati, inače bi stihovi bježali
  if (!j?.syncedLyrics) {
    const l = await fetch('/lrc/api/search?' + new URLSearchParams({ track_name: q.track_name, artist_name: q.artist_name })).then(r => r.ok ? r.json() : []).catch(() => []);
    if (lyr.id !== t.id) return;
    const s = l.find(x => x.syncedLyrics && (!q.duration || Math.abs(x.duration - q.duration) <= 3)), any = !j?.plainLyrics && l.find(x => x.plainLyrics);
    if (s) draw(s); else if (!j?.plainLyrics) draw(any ? { plainLyrics: any.plainLyrics } : null);
  }
  if (lyr.lines.length && !window.NWAndroid) aiPlan(t);
}
let npSeek = null; // 0–1 dok prst vuče traku trajanja na Now playing
function paintNp() {
  if (!npOpen() || !state && !SCP.on) return;
  const dur = curDur(), pos = npSeek == null ? curPos() : npSeek * dur, paused = curPaused();
  $('#npvPos').textContent = fmt(pos); $('#npvLeft').textContent = '-' + fmt(dur - pos); $('#npvTime').textContent = fmt(pos);
  $('#npvBar').style.width = (dur ? pos / dur * 100 : 0) + '%';
  $('#npvPlay').innerHTML = paused ? IC.play : IC.pause; $('#island').classList.toggle('paused', paused);
  $('#npvLike').textContent = liked.has(curId) ? '♥' : '♡'; $('#npvLike').classList.toggle('on', liked.has(curId));
}
// PC: novi raspored stoji odmah, a pokret crta samo transform (GPU). Prije se animirao font-size, pa se tekst usput prelamao, a scroll je ciljao stari raspored.
function lyrMove(ps, i, old) {
  const box = $('#lyr'), all = [...ps], near = Math.abs(i - old) > 6 || noMotion() ? [] : all.slice(Math.max(0, i - 6), i + 7), was = near.map(p => p.getBoundingClientRect());
  near.forEach(p => p.getAnimations().forEach(a => a.id === 'lyr' && a.cancel()));
  all.forEach((p, k) => { p.className = k === i ? 'on' : k < i ? 'past' : 'next'; p.style.setProperty('--d', Math.min(Math.abs(k - i), 4)); });
  const p = ps[Math.max(i, 0)]; box.scrollTo({ top: p.offsetTop - box.clientHeight * .5 + p.offsetHeight / 2, behavior: 'instant' });
  const now = near.map(p => p.getBoundingClientRect());
  near.forEach((p, k) => p.animate([{ transform: `translateY(${was[k].top - now[k].top}px) scale(${was[k].width / now[k].width})` }, { transform: 'none' }], { id: 'lyr', duration: 520, easing: 'cubic-bezier(.22,.8,.26,1)' }));
}
function syncLyrics(pos) {
  paintNp();
  if (!lyr.lines.length || lyr.id !== curId || !npOpen()) return;
  let i = lyr.lines.findIndex(l => l.ms > pos + 250) - 1; if (i === -2) i = lyr.lines.length - 1;
  const ps = $('#lyr').children;
  if (i === lyr.cur - 1 && lyr.lines[lyr.cur].ms - pos < 850) i = lyr.cur; // Spotify zna javiti mrvicu raniju poziciju; stih se zbog toga ne vraća
  if (i !== lyr.cur) {
    const old = lyr.cur; lyr.cur = i; lyr.n = 0;
    if (innerWidth > 760) lyrMove(ps, i, old); else {
    [...ps].forEach((p, k) => { p.className = k === i ? 'on' : k < i ? 'past' : 'next'; p.style.setProperty('--d', Math.min(Math.abs(k - i), 4)); });
    const p = ps[Math.max(i, 0)], box = $('#lyr'); // ručno, jer scrollIntoView pomiče i cijeli ekran
    if (p) box.scrollTo({ top: p.offsetTop - box.clientHeight * (innerWidth <= 760 ? .26 : .5) + p.offsetHeight / 2, behavior: 'smooth' }); // mobitel: aktivni stih u gornjoj trećini, bez praznine iznad
    }
    if (i >= 0) addWidget(lyr.lines[i].txt, i);
  }
  if (i < 0) return;
  // karaoke: riječi se "pune" proporcionalno vremenu do sljedećeg stiha (najviše 6 s po stihu)
  const a = lyr.lines[i].ms, b = Math.min(lyr.lines[i + 1]?.ms ?? a + 4000, a + 6000), ws = ps[i].children;
  let n = Math.ceil(Math.max(0, Math.min(1, (pos - a) / Math.max(b - a - 300, 400))) * ws.length);
  if (n === lyr.n - 1) n = lyr.n; lyr.n = n; // isto i za riječi: ne trepere kad pozicija malo skoči
  [...ws].forEach((w, k) => w.classList.toggle('sung', k < n));
}
setInterval(() => { if (npOpen() && !curPaused()) syncLyrics(curPos()); }, 120);

// ---------- Kartice dolje lijevo: stvaraju se same iz trenutnog stiha ----------
const STOP = new Set(("the a an and but or you he she it we they me my your his her our their to of in on at for is are was were be been am im i'm that this with so no not dont don't just like got get its it's ya yeah oh uh all can will what when who how why there then than from out up down if into as do did ain't i'll i'd you're we're they're gon' gonna wanna cause 'cause " +
  "i je da se u na ne sam si mi ti to a ali što sto kad za od me te ga je li bi bio bila sve kao ili pa jer još jos ovo ono tu sad bih bi sa s samo kako " +
  "في من على و أنا انت إنت ما لا يا هو هي مع عن كل").split(' '));
const keyword = l => (l.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, '').split(/\s+/).map(w => w.replace(/^'+/, '')).filter(w => w.length > 2 && !STOP.has(w) && !STOP.has(w.replace(/'$/, ''))).sort((a, b) => b.length - a.length)[0]) || '';
function lyricLang(text) {
  if (/[\u0600-\u06FF]/.test(text)) return 'ar';
  const w = text.toLowerCase().split(/[^\p{L}]+/u), hr = new Set('je da se sam si ne što sto kad mi ti me te ja on ona smo ste su bih bi ali i u na za od sve još jos nije znaš znas tvoj moj'.split(' ')), en = new Set('the you i and to me my it is in that your on we for be what love'.split(' '));
  return /[čćžšđ]/.test(text.toLowerCase()) || w.filter(x => hr.has(x)).length > w.filter(x => en.has(x)).length ? 'hr' : 'en';
}
const wcard = (icon, label, side, body, cls = '') => `<div class="glass wc ${cls}"${lyr.lang === 'ar' ? ' dir="rtl"' : ''}><div class="wh"><span>${icon} ${esc(label)}</span><span class="muted">${esc(side)}</span></div>${body}</div>`;
// Lokalne kartice (kad AI ne radi): samo iz onoga što stih stvarno kaže.
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10, twenty: 20, hundred: 100, thousand: 1000, million: 1000000, jedan: 1, dva: 2, tri: 3, četiri: 4, pet: 5, deset: 10, sto: 100, tisuću: 1000, milijun: 1000000 };
const EMOJI = [[/phone|call|ring|text|zov|telefon|poruk/, '📱'], [/love|heart|ljub|srce|volim/, '💖'], [/money|cash|rich|pare|novac|lova/, '💸'], [/crazy|insane|lud/, '🤪'], [/fire|burn|vatr|gori/, '🔥'],
  [/cry|tear|sad|plač|plak|suz|tuž/, '😢'], [/leav|exit|vrata|odlaz|odlaz/, '🚪'], [/night|moon|noć|noc|mjesec/, '🌙'], [/drink|drunk|bottle|pij|pijan/, '🍾'], [/car|drive|ride|auto|vozi/, '🏎️'], [/dead|die|kill|mrtv|umr/, '💀'],
  [/lock|never|stay|ostaj|nikad/, '🔒'], [/pray|moli/, '🙏'], [/eye|look|see|pogled|oči|vidi|gleda|ugled/, '👀'], [/smoke|high|dim/, '🌫️'], [/sleep|dream|san|spava/, '💤'], [/kiss|ljub|polju/, '💋'], [/speak|talk|say|govor|prič|kaž/, '🔇'], [/friend|prijatel/, '👥'], [/hurt|pain|boli|bol/, '💔']];
function localCards(line, i) {
  const low = line.toLowerCase(), words = low.replace(/[^\p{L}\p{N}' ]/gu, '').split(/\s+/).filter(Boolean), cap = w => w ? w[0].toUpperCase() + w.slice(1) : '';
  const n = words.findIndex(w => /^\d+$/.test(w) || NUMW[w]);
  if (n >= 0 && words[n + 1]) return [{ kind: 'count', title: cap(words[n + 1]), icon: '🔢', value: String(+words[n] || NUMW[words[n]]), unit: words[n + 1], sub: '', tag: '' }];
  const e = EMOJI.find(([re]) => re.test(low)); if (!e || i % 2) return null; // otprilike svaki drugi stih, da ne bude previše
  const w = words.find(x => e[0].test(x)) || keyword(line);
  return [{ kind: 'emoji', title: cap(w), icon: e[1], value: cap(line.split(/\s+/).slice(-3).join(' ').replace(/[,.!?]+$/, '')), sub: '', tag: '' }];
}
function addWidget(line, i) {
  // Kartica samo kad je AI za taj stih smislio poruke; inače ništa (bez izmišljenih statistika).
  // dok AI radi (zna trajati i 40 s), kartice idu lokalno
  const cs = lyr.ai && !lyr.busy ? lyr.ai.cards[i] : localCards(line, i); if (!cs?.length) return;
  $('#wid').innerHTML = cs.slice(0, 2).map(aiCard).join('');
  const n = cs.find(c => c.notify_text), is = cs.find(c => c.island);
  if (n) { $('#nbar').innerHTML = `<b>${esc(n.notify_title)}</b><span>${esc(n.notify_text)}</span>`; $('#nbar').classList.add('on'); clearTimeout(lyr.nt); lyr.nt = setTimeout(() => $('#nbar').classList.remove('on'), 4500); }
  if (is) { $('#isArtist').textContent = is.island; $('#island').classList.add('msg'); clearTimeout(lyr.it); lyr.it = setTimeout(() => { $('#island').classList.remove('msg'); if (!lyr.busy) $('#isArtist').textContent = curTrack()?.artists.map(a => a.name).join(', ') || ''; }, 4500); }
}

// ---------- AI analiza pjesme (Anthropic; ključ ide samo na api.anthropic.com) ----------
const AI_SYS = `You make the animated cards that pop up next to synced lyrics in a music player, exactly like viral TikTok lyric edits. The cards turn what the line says into a little phone-screen story.
Read the whole song first: who is singing, to whom, what happens. Then go through it in order and give almost every section a card or a pair of cards, so something new appears every 1-3 lines. Two cards on the same line show side by side.
Every card must come straight from the concrete content of its line. If the line has nothing concrete, skip it rather than invent.
Kinds:
- count: something the line counts or implies counting. value is the number, unit the counted thing, sub a short aside. Line "Blowing up his phone" -> title "Calls", icon "📱", value "47", unit "calls", sub "no answer", tag "outgoing". Line "I got a hundred reasons" -> title "Reasons", icon "💯", value "100", unit "reasons", sub "and counting".
- emoji: a big emoji plus a 1-3 word headline that sums up the line, and a short aside. Line "He don't want no other hoes 'cause that lil' shit too easy" -> title "Other girls", icon "🚫", value "Too easy", sub "not even looking". Line "Even if we ain't speakin'" -> title "Chat", icon "🔇", value "Not speaking", sub "still not leaving". Line "I ain't leavin'" -> title "Him", icon "🔒", value "Not leaving", sub "never ever".
- chat: someone texting in reaction to the line. title is who texts, bubbles are 2-4 very short messages ("i hate u", "jk", "ily ❤"), value, unit and sub empty.
- pulse: only for lines about nerves, panic, tweaking, racing heart or a fight. value is a heart rate 120-190, title "Pulse".
Optional extras on a card (empty string when unused): notify_title and notify_text make a phone notification slide in, like "Health" / "Heart rate: 150, calm down?" or "Him" / "You're trippin'". island is a 1-4 word status for the phone's top bar, like "📞 Calling… 47" or "🔒 Locked in". Use them on about one card in four.
tag is a 1-2 word label for the top right corner (outgoing, my opinion, now, live, never ever) or empty.
Never use percentages, scores or ratings. Never use generic titles like Warning, Status, Mood or Vibe: the title names the real thing from the line (Calls, Reasons, Other girls, Chat, Him).
Write every visible word in the language the lyrics are sung in: Croatian lyrics get Croatian cards (Pozivi, Razlozi, Poruke, On), Arabic lyrics get Arabic cards. Short, natural, the way people text. lang is the ISO 639-1 code of the lyrics.`;
const AI_SCHEMA = { type: 'object', additionalProperties: false, required: ['lang', 'cards'], properties: {
  lang: { type: 'string' },
  cards: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['line', 'kind', 'title', 'tag', 'icon', 'value', 'unit', 'sub', 'bubbles', 'notify_title', 'notify_text', 'island'], properties: {
    line: { type: 'integer' }, kind: { type: 'string', enum: ['count', 'emoji', 'chat', 'pulse'] }, title: { type: 'string' }, tag: { type: 'string' }, icon: { type: 'string' },
    value: { type: 'string' }, unit: { type: 'string' }, sub: { type: 'string' }, bubbles: { type: 'array', items: { type: 'string' } },
    notify_title: { type: 'string' }, notify_text: { type: 'string' }, island: { type: 'string' } } } } } };
// AI ide na službeni DeepSeek preko Nightwave.exe ili APK-a (/ai/openai), koji dodaju ugrađeni ključ. Ključ koji počinje sa sk-ant ide na Anthropic.
// Mobitel troši AI samo kad vlasnik sam traži playlistu ili mix (0.28.1), nikad za tekst pjesme.
// Dnevni limit je 5 centi ukupno: 4 za PC i 1 za mobitel, pa vrijedi i kad uređaji nisu povezani. Trošak se računa iz usage u odgovoru.
const AI_CAP = window.NWAndroid ? .01 : .04;
function aiSpent(add = 0) {
  let d; try { d = JSON.parse(localStorage.nw_aiday); } catch {}
  if (d?.d !== day()) d = { d: day(), usd: 0 };
  if (add) { d.usd += add; localStorage.nw_aiday = JSON.stringify(d); }
  return d.usd;
}
// $ po milijunu tokena (api-docs.deepseek.com/quick_start/pricing); radnim danom 1–4 i 6–10 UTC je duplo
function aiCost(u, now = new Date()) {
  const p = u?.prompt_tokens, hit = u?.prompt_tokens_details?.cached_tokens ?? u?.prompt_cache_hit_tokens ?? 0, h = now.getUTCHours(), wd = now.getUTCDay();
  if (!(p >= 0)) return .002; // bez podatka: prosječna pjesma
  return (hit * .003 + (p - hit) * .15 + (u.completion_tokens || 0) * .6) / 1e6 * (wd > 0 && wd < 6 && (h >= 1 && h < 4 || h >= 6 && h < 10) ? 2 : 1);
}
async function aiChat(system, user, name, schema) {
  const key = cfg.aiKey && !cfg.aiKey.startsWith('sk-ant') ? cfg.aiKey : '', model = cfg.aiModel || 'deepseek-flash'; let why;
  for (let k = 0; k < 2; k++) { // DeepSeek zna vratiti prazan JSON, drugi pokušaj obično prođe
    if (aiSpent() >= AI_CAP) throw new Error(T("today's limit is used up, back tomorrow"));
    let r, j; try {
      r = await fetch('/ai/openai/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', ...(key && { authorization: 'Bearer ' + key }) },
        body: JSON.stringify({ model, thinking: { type: 'disabled' }, max_tokens: 8000, response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: system + '\n\nAnswer only with one JSON object that follows this JSON Schema:\n' + JSON.stringify(schema) }, { role: 'user', content: user }] }) });
      j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error?.message || 'HTTP ' + r.status);
      aiSpent(aiCost(j.usage));
      const m = j.choices?.[0]?.message; if (!m?.content) throw new Error(j.choices?.[0]?.finish_reason || 'empty');
      return aiParse(m.content, schema);
    } catch (e) { why = e.message; if ([401, 402, 429].includes(r?.status)) throw e; } // ključ, kredit, ograničenje: ponavljanje ne pomaže
  }
  throw Object.assign(new Error(T('no answer right now, try again later')), { why });
}
// Odgovor zna doći u ```json ogradi ili s rečenicom oko njega.
function aiParse(text, schema) {
  const o = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  for (const k of schema.required) if (o[k] == null || schema.properties[k].type === 'array' && !Array.isArray(o[k])) throw new Error('AI: missing ' + k);
  return o;
}
async function aiAnalyze(t, lines) {
  if (window.NWAndroid) throw new Error('AI: PC only'); // tekst na mobitelu ne smije trošiti API
  const key = cfg.aiKey || '', user = `Song: ${t.name} by ${t.artists.map(a => a.name).join(', ')}\n\nLyrics (index: line):\n${lines.map((l, i) => `${i}: ${l.txt}`).join('\n')}`;
  let out;
  if (key.startsWith('sk-ant')) {
    const model = cfg.aiModel || 'claude-opus-5-5', fb = /^claude-(opus-5|sonnet-5-5|fable-5)/.test(model);
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21',
      'anthropic-dangerous-direct-browser-access': 'true', ...(fb && { 'anthropic-beta': 'server-side-fallback-2026-07-01' }) },
      body: JSON.stringify({ model, max_tokens: 16000, ...(fb && { fallbacks: 'default' }), output_config: { effort: 'low', format: { type: 'json_schema', schema: AI_SCHEMA } }, system: AI_SYS, messages: [{ role: 'user', content: user }] }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || 'HTTP ' + r.status);
    if (j.stop_reason !== 'end_turn') throw new Error(j.stop_reason);
    out = aiParse(j.content.find(c => c.type === 'text').text, AI_SCHEMA);
  } else out = await aiChat(AI_SYS, user, 'lyric_cards', AI_SCHEMA);
  const cards = {}; out.cards.filter(c => lines[c?.line] && !/%/.test(c.value) && (c.kind === 'chat' ? Array.isArray(c.bubbles) && c.bubbles.length : c.value)).forEach(c => (cards[c.line] ||= []).push(c)); // isti stih = kartice jedna do druge
  return { lang: out.lang, cards };
}
function aiBusy(on) {
  lyr.busy = on; $('#island').classList.toggle('ai', on); $('#island').classList.remove('msg'); $('#nbar').classList.remove('on');
  const t = curTrack(); $('#isArtist').textContent = on ? '✦ ' + T('AI is analyzing the song…') : t ? t.artists.map(a => a.name).join(', ') : '';
  if (on) $('#wid').innerHTML = `<div class="glass wc skel"><div class="wh"><span>✦ AI</span><span class="muted">${T('Analyzing lyrics')}</span></div></div>`;
}
// Jedna analiza po pjesmi, dijele je prefetch i ekran s tekstom; rezultat se sprema.
const aiJobs = {};
function aiJob(t, lines) {
  return aiJobs[t.id] ||= aiAnalyze(t, lines).then(ai => {
    try { localStorage['nw_ai3_' + t.id] = JSON.stringify(ai); } catch { Object.keys(localStorage).filter(k => k.startsWith('nw_ai')).forEach(k => localStorage.removeItem(k)); }
    return ai;
  }, e => { delete aiJobs[t.id]; throw e; });
}
async function aiPrefetch(t) {
  if (localStorage['nw_ai3_' + t.id] || aiJobs[t.id] || aiSpent() > AI_CAP / 2) return; // druga polovica limita čeka ono što vlasnik sam otvori
  const j = await fetch('/lrc/api/get?' + new URLSearchParams({ track_name: t.name, artist_name: t.artists[0]?.name, album_name: t.album.name, duration: Math.round((t.duration_ms || state?.duration || 0) / 1000) })).then(r => r.ok ? r.json() : null).catch(() => null);
  const lines = (j?.syncedLyrics || '').split('\n').map(l => l.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)/)).filter(Boolean).map(m => ({ txt: m[3] || '♪' }));
  if (lines.length && !aiJobs[t.id]) aiJob(t, lines).catch(() => {});
}
async function aiPlan(t) {
  const key = 'nw_ai3_' + t.id;
  try { lyr.ai = JSON.parse(localStorage[key]); if (lyr.ai) { $('#aiState').textContent = '· AI ✓'; return; } } catch {}
  $('#aiState').textContent = '';
  aiBusy(true);
  const [res] = await Promise.allSettled([aiJob(t, lyr.lines), new Promise(r => setTimeout(r, 2000))]); // najmanje 2 s loadera
  if (lyr.id !== t.id) return;
  aiBusy(false); $('#wid').innerHTML = ''; lyr.aiErr = '';
  if (res.status === 'fulfilled') {
    lyr.ai = res.value; if (lyr.ai.lang === 'ar') lyr.lang = 'ar';
    $('#aiState').textContent = '· AI ✓';
  } else { // greška se vidi na ekranu, a kartice rade lokalno
    lyr.aiErr = res.reason.why || res.reason.message; $('#aiState').textContent = '· AI: ' + res.reason.message.slice(0, 120); $('#aiState').title = lyr.aiErr;
  }
  lyr.cur = -2; // sljedeći tick ponovno nacrta trenutni stih i njegovu karticu
}
const ECG = '<svg class="ecg" viewBox="0 0 160 40"><path d="M0 22h30l6-12 6 22 6-30 6 34 6-14h26l6-10 6 18 6-24 6 26 6-8h24"/></svg>';
function aiCard(c) {
  const sub = c.sub ? `<div class="muted s">${esc(c.sub)}</div>` : '';
  if (c.kind === 'chat') return wcard('💬', c.title, c.tag, `<div class="bubbles">${(c.bubbles || []).slice(0, 4).map((b, k) => `<div class="bubble" style="animation-delay:${k * .6}s">${esc(b)}</div>`).join('')}</div>`, 'chat');
  if (c.kind === 'pulse') return wcard('♥', c.title, c.tag, `<div class="big red">${esc(c.value)}<small>bpm</small></div>${ECG}`);
  if (c.kind === 'count') return wcard('●', c.title, c.tag, `<div class="wb"><span class="emo">${esc(c.icon)}</span><div><div class="big">${esc(c.value)}<small>${esc(c.unit)}</small></div>${sub}</div></div>`);
  return wcard('●', c.title, c.tag, `<div class="wb"><span class="emo">${esc(c.icon)}</span><div><div class="big2">${esc(c.value)}</div>${sub}</div></div>`);
}

// Istaknute riječi u tekstu: dvije najjače boje naslovnice, posvijetljene da se čitaju. Siva naslovnica ostavlja bijele riječi.
function wordColors(d) {
  const H = Array(12).fill(0), st = $('#npv').style;
  for (let k = 0; k < d.length; k += 4) { const mx = Math.max(d[k], d[k + 1], d[k + 2]), c = mx - Math.min(d[k], d[k + 1], d[k + 2]); if (c < 24) continue;
    const [r, g, b] = [d[k], d[k + 1], d[k + 2]], h = mx === r ? ((g - b) / c + 6) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; H[Math.round(h * 2) % 12] += c; }
  const a = H.indexOf(Math.max(...H)); if (!H[a]) { st.setProperty('--w1', '#fff'); st.setProperty('--w2', '#ffffffb3'); return; }
  const far = H.map((v, k) => Math.min(Math.abs(k - a), 12 - Math.abs(k - a)) > 1 ? v : 0), b = Math.max(...far) > H[a] * .2 ? far.indexOf(Math.max(...far)) : a + 1; // druga boja samo ako je na slici stvarno ima
  st.setProperty('--w1', `hsl(${a * 30} 95% 78%)`); st.setProperty('--w2', `hsl(${b * 30} 95% 80%)`);
}
// Boja pozadine = prosječna boja naslovnice (slika ide preko /img zbog CORS-a)
function tint(url) {
  if (!url) return;
  const im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 8, 8);
    const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0; for (let k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; }
    const n = d.length / 4; $('#npv').style.setProperty('--npc', `rgb(${r / n | 0},${gg / n | 0},${b / n | 0})`); wordColors(d); } catch { ['--npc', '--w1', '--w2'].forEach(v => $('#npv').style.removeProperty(v)); } };
  im.src = '/img?u=' + encodeURIComponent(url);
}
$('#lyr').onclick = e => { const p = e.target.closest('[data-ms]'); if (p) player?.seek(+p.dataset.ms); };
// ---------- Pokreti na mobitelu (0.18.0) ----------
// Sve vodi jedan broj po pokretu (P otvorenost, x pomak covera) i jedna opruga koju prst smije uhvatiti usred leta.
function spring(x, v, to, step, done, k = 260, c = 27) {
  let t = performance.now(), raf = 0, over = false;
  const end = () => { if (over) return; stop(); step(to); done?.(); }, stop = () => { over = true; cancelAnimationFrame(raf); clearTimeout(guard); };
  const f = now => { if (over) return; const h = Math.max(0, Math.min(.034, (now - t) / 1000)) / 4; t = now;
    for (let i = 0; i < 4; i++) { v += (-k * (x - to) - c * v) * h; x += v * h; }
    if (Math.abs(x - to) < .0015 && Math.abs(v) < .03) return end(); step(x); raf = requestAnimationFrame(f); };
  const guard = setTimeout(end, 1500); raf = requestAnimationFrame(f); return stop; // guard: ekran se ugasio usred animacije
}
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// brzina prsta iz zadnjih 90 ms, u px/s
const speed = () => { let l = []; return { add(x, y) { const t = performance.now(); l.push([t, x, y]); l = l.filter(q => t - q[0] < 90); }, get() { const a = l[0], b = l.at(-1), d = performance.now() - (a?.[0] ?? 0); return !a || a === b || performance.now() - b[0] > 70 ? [0, 0] : [(b[1] - a[1]) / d * 1000, (b[2] - a[2]) / d * 1000]; } }; };

// Now playing i donji player su jedan komad: P = 0 donji player, 1 cijeli ekran. Cover putuje između njih.
const SH = { p: 0, to: 0, stop: null, m: null, drag: false };
function sheetBegin() {
  SH.stop?.(); SH.stop = null; if (SH.m) return;
  const n = $('#npv'), b = $('.bar').getBoundingClientRect(), a = $('#npArt').getBoundingClientRect(), A = $('#npvArt').getBoundingClientRect();
  SH.m = { top: b.top || innerHeight - 150, a, A }; document.body.classList.add('shmove');
  if (A.bottom > 0 && A.width && a.width && $('#npvArt').getAttribute('src')) { const h = SH.m.hero = document.createElement('img'); h.className = 'npfly'; h.src = $('#npvArt').src; h.style.cssText = `width:${A.width}px;height:${A.height}px;background-image:url("${$('#npArt').src.replace(/"/g, '%22')}")`; document.body.append(h); document.body.classList.add('shhero'); }
}
function sheetDraw(p) {
  SH.p = p; const m = SH.m, n = $('#npv'), q = clamp(p, 0, 1); if (!m) return;
  n.style.transform = `translate3d(0,${(1 - Math.min(p, 1)) * m.top}px,0) scale(${lerp(.95, 1, q)})`; n.style.opacity = clamp(q / .2, 0, 1);
  $('#npdim').style.opacity = q * .6;
  $('#npv .island').style.opacity = m.hero ? clamp((q - .8) * 5, 0, 1) : 1; // cover prelazi preko njega
  if (m.hero) { const s = lerp(m.a.width, m.A.width, q) / m.A.width; m.hero.style.transform = `translate3d(${lerp(m.a.left, m.A.left, q)}px,${lerp(m.a.top, m.A.top, q)}px,0) scale(${s})`; m.hero.style.borderRadius = lerp(m.a.width / 2, 22, q) / s + 'px'; }
}
function sheetEnd(to) {
  const n = $('#npv'); SH.stop = null; SH.p = to; if (!to) n.classList.add('hidden');
  SH.m?.hero?.remove(); SH.m = null; document.body.classList.remove('shmove', 'shhero'); n.style.transform = n.style.opacity = $('#npv .island').style.opacity = ''; $('#npdim').style.opacity = 0;
  if (!to) $('.bar').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
}
function sheetTo(to, v = 0) { SH.stop?.(); SH.to = to; SH.stop = spring(SH.p, v, to, sheetDraw, () => sheetEnd(to)); }
function sheetIn() { SH.p = 0; sheetBegin(); sheetDraw(0); if (!SH.drag) sheetTo(1); }
function closeNp() {
  const n = $('#npv'); if (!narrow()) return n.classList.add('hidden');
  if (!npOpen() || SH.stop && !SH.to) return; if (!SH.m) SH.p = 1; sheetBegin(); sheetTo(0);
}
function sheetDrop(from, vy, ok) { if (!SH.m) return; const v = clamp(-vy / SH.m.top, -7, 7), q = SH.p + v * .16; sheetTo(ok ? +(q > (from ? .8 : .07)) : from, v); }
$('#npvClose').onclick = closeNp; $('#npvShuf').onclick = () => $('#shuffle').click(); $('#npvRep').onclick = () => $('#repeat').click();

// Vrtuljak: prethodna, trenutna i sljedeća pjesma jedna do druge. x = 0 trenutna je u sredini, -1 sljedeća, 1 prethodna.
function carousel({ box, card, img, cls, tilt, text }) {
  const C = { x: 0, stop: null, el: null, go: 0, hot: false, live: () => !!C.stop && Math.abs(C.x + C.go) > .03 }; let step = 1, near = {};
  const draw = x => { const wide = tilt && !narrow(); C.x = x; for (const k of [-1, 0, 1]) { const e = near[k]; if (!e) continue; const o = k + x, a = Math.min(1, Math.abs(o));
      e.style.transform = tilt ? `perspective(1100px) translate3d(${o * step}px,0,${-a * (wide ? 260 : 90)}px) rotateY(${clamp(-o, -1, 1) * (wide ? 68 : 24)}deg)` : `translate3d(${o * step}px,0,0) scale(${1 - a * .08})`; e.style.opacity = wide ? 1 - a * a : tilt ? 1 - a * .35 : 1 - a * .55; if (wide) e.style.zIndex = a < .5 ? 1 : 0; }
    text?.(x + C.go); };
  const drop = () => { C.el?.remove(); C.el = null; near = {}; C.go = 0; C.x = 0; C.stop = null; document.body.classList.remove(cls); text?.(0); };
  const done = () => { const el = C.el, i = img(); C.stop = null; // pravi cover zamijeni karticu tek kad je dekodiran, da ne bljesne
    Promise.race([i.getAttribute('src') ? i.decode().catch(() => {}) : 0, new Promise(ok => setTimeout(ok, 500))]).then(() => { if (C.el === el && !C.stop && !C.held) drop(); }); };
  const now = () => { const t = curTrack() || lastTrack; return t && { art: t.album?.images?.at(-1)?.url || '', big: t.album?.images?.[0]?.url || '', title: t.name, user: (t.artists || []).map(a => a.name).join(', ') }; };
  return Object.assign(C, {
    begin() { // prst je uhvatio vrtuljak usred leta: nastavi od mjesta gdje je, ali s novom pjesmom u sredini
      C.stop?.(); C.stop = null; C.held = true; let x = C.x; if (C.el && C.go) { x += C.go; drop(); C.held = true; } if (C.el) return C.from = x;
      const b = box(); step = C.step = b.step; C.el = document.createElement('div'); C.el.className = 'crs ' + cls; b.host.append(C.el); if (b.css) C.el.style.cssText = b.css;
      const all = { '-1': prevUp(), 0: now(), 1: nextUp() || { art: '', title: '', user: '' } };
      for (const k of [-1, 0, 1]) if (all[k]) { near[k] = card(all[k]); C.el.append(near[k]); } document.body.classList.add(cls); draw(x); return C.from = x; },
    move: px => { const x = clamp(px, -1.15, 1.15), o = x > 0 && !near[-1] ? x * .25 : x; if (Math.abs(o) > .2 !== C.hot) { C.hot = !C.hot; if (C.hot) buzz(); } draw(o); },
    kick(d) { C.begin(); C.end(0, true, d); }, bump() { C.begin(); C.held = false; C.stop = spring(C.x, 2.6, 0, draw, done, 230, 20); },
    end(px, ok, force, done1) { // done1: pjesma je već promijenjena (PC)
      C.held = false; C.hot = false; const v = px / step, q = C.x - C.from + v * .14, d = force || (!ok ? 0 : q < -.2 ? 1 : q > (near[-1] ? .2 : .06) ? -1 : 0);
      if (d) { done1 || skip(d > 0 ? 'left' : 'right'); const e = near[d], t = now(); if (e) { C.go = d; if (t?.title) { const c = card(t); if (c.dataset.k !== e.dataset.k) { e.replaceWith(c); near[d] = c; } } } }
      C.stop = spring(C.x, clamp(v, -9, 9), -C.go, draw, done, 230, 26); } });
}
const cardImg = n => { const i = document.createElement('img'); i.alt = ''; i.src = n.big || n.art || 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; // bez covera: samo gradijent, ne ikona slomljene slike
  if (n.art) i.style.backgroundImage = `url("${n.art.replace(/"/g, '%22')}")`; return i; };
const cover3d = carousel({ cls: 'crsart', tilt: true, img: () => $('#npvArt'), box: () => { const h = $('.npv .artc'), w = h.offsetWidth; return { host: h, step: narrow() ? w + 16 : w * .8 }; },
  card: n => { const i = cardImg(n); i.dataset.k = n.title + n.user; return i; },
  text: t => { const e = $('.infoc .row>div'); e.style.transform = t ? `translate3d(${t * 90}px,0,0)` : ''; e.style.opacity = t ? 1 - Math.min(1, Math.abs(t) * 1.7) : ''; } });
const mini3 = carousel({ cls: 'crsbar', img: () => $('#npArt'), box: () => { const b = $('.bar'), n = $('.bar .now'), p = b.getBoundingClientRect(), q = n.getBoundingClientRect(); return { host: b, step: q.width + 10, css: `left:${q.left - p.left - b.clientLeft}px;top:0;width:${q.width}px;height:100%` }; },
  card: n => { const d = document.createElement('div'); d.className = 'mc'; d.dataset.k = n.title + n.user; d.innerHTML = `<div><div class="t">${esc(n.title)}</div><div class="s">${esc(n.user)}</div></div>`; d.prepend(cardImg(n)); return d; } });

// Now playing: dolje spušta ekran, lijevo/desno po coveru ili naslovu mijenja pjesmu
{ const n = $('#npv'); let g = null;
  n.addEventListener('touchstart', e => { if (!narrow() || g) return; const t = e.touches[0], v = speed(); v.add(t.clientX, t.clientY); g = { id: t.identifier, x: t.clientX, y: t.clientY, v, ax: null, top: n.scrollTop <= 0, onArt: !!e.target.closest('.artc,.infoc h2,#npvArtist') };
    if (SH.stop) { g.ax = 'y'; g.from = SH.to; g.tap = true; sheetBegin(); g.base = SH.p; }
    else if (cover3d.live() && g.onArt) { g.ax = 'x'; g.base = cover3d.begin(); } }, { passive: true });
  n.addEventListener('touchmove', e => { const t = g && [...e.touches].find(q => q.identifier === g.id); if (!t) return; const dx = t.clientX - g.x, dy = t.clientY - g.y; g.v.add(t.clientX, t.clientY);
    if (!g.ax && Math.hypot(dx, dy) > 7) { g.ax = Math.abs(dx) > Math.abs(dy) ? (g.onArt ? 'x' : 'no') : dy > 0 && g.top && e.cancelable ? 'y' : 'no'; g.x = t.clientX; g.y = t.clientY;
      if (g.ax === 'y') { SH.p = 1; g.from = 1; sheetBegin(); g.base = 1; } if (g.ax === 'x') g.base = cover3d.begin(); if (g.ax !== 'no') e.preventDefault(); return; }
    if (g.ax === 'y') { e.cancelable && e.preventDefault(); g.tap &&= Math.abs(dy) < 7; sheetDraw(clamp(g.base - dy / SH.m.top, 0, 1)); }
    else if (g.ax === 'x') { e.cancelable && e.preventDefault(); cover3d.move(g.base + dx / cover3d.step); } }, { passive: false });
  const end = e => { if (!g || [...e.touches].some(q => q.identifier === g.id)) return; const { ax, v, from, tap } = g, [vx, vy] = v.get(), ok = e.type === 'touchend'; g = null;
    if (ax === 'y') tap ? sheetTo(from) : sheetDrop(from, ok ? vy : 0, ok); if (ax === 'x') cover3d.end(ok ? vx : 0, ok); };
  n.addEventListener('touchend', end); n.addEventListener('touchcancel', end); }
document.querySelectorAll('.npopen').forEach(e => e.onclick = openNp);
// mobitel: vibracija na tap, swipe po mini playeru (gore = otvori, lijevo/desno = sljedeća/prethodna) i po coveru
const buzz = () => navigator.vibrate?.(12);
document.addEventListener('click', e => { if (narrow() && e.target.closest('.infoc button,.bar button,.tabs button,.mixchip,.primary,.sideopen')) buzz(); }, true);
const skip = d => { buzz(); const nx = d === 'left' && !SCP.on && !keepOn() && state?.track_window?.next_tracks?.[0];
  if (nx) { $('#npvTitle').textContent = $('#npTitle').textContent = nx.name; $('#npvArtist').textContent = $('#npArtist').textContent = nx.artists.map(a => a.name).join(', ');
    const u = nx.album?.images?.[0]?.url; if (u) { $('#npvArt').src = u; $('#npArt').src = nx.album.images.at(-1).url; } }
  d === 'left' ? $('#next').click() : goPrev(); }; // swipe na cover uvijek ide na pjesmu koja se vidi sa strane
// Donji player: lijevo/desno vrti pjesme, gore ga prst raširi u Now playing
{ const bar = $('.bar'); let g = null;
  bar.addEventListener('touchstart', e => { if (!narrow() || g) return; const t = e.touches[0], v = speed(); v.add(t.clientX, t.clientY); g = { id: t.identifier, x: t.clientX, y: t.clientY, v }; if (mini3.live()) { g.ax = 'x'; g.base = mini3.begin(); } }, { passive: true });
  bar.addEventListener('touchmove', e => { const t = g && [...e.touches].find(q => q.identifier === g.id); if (!t) return; const dx = t.clientX - g.x, dy = t.clientY - g.y; g.v.add(t.clientX, t.clientY);
    if (!g.ax && Math.hypot(dx, dy) > 7) { g.ax = Math.abs(dx) > Math.abs(dy) ? 'x' : dy < 0 ? 'y' : 'no'; g.x = t.clientX; g.y = t.clientY; if (g.ax === 'x') g.base = mini3.begin();
      if (g.ax === 'y') { g.base = npOpen() ? SH.p : 0; if (npOpen()) sheetBegin(); }
      if (g.ax === 'y' && curTrack() && !npOpen()) { SH.drag = true; openNp(); SH.drag = false; SH.to = 0; } return; }
    if (g.ax === 'x') mini3.move(g.base + dx / mini3.step); else if (g.ax === 'y' && SH.m) sheetDraw(clamp(g.base - dy / SH.m.top, 0, 1)); }, { passive: true });
  const end = e => { if (!g || [...e.touches].some(q => q.identifier === g.id)) return; const { ax, v } = g, [vx, vy] = v.get(), ok = e.type === 'touchend'; g = null;
    if (ax === 'x') mini3.end(ok ? vx : 0, ok); if (ax === 'y') SH.m ? sheetDrop(0, ok ? vy : 0, ok) : ok && openNp(); };
  bar.addEventListener('touchend', end); bar.addEventListener('touchcancel', end); }
// cijeli mini player otvara Now playing (osim gumba)
$('.bar').addEventListener('click', e => { if (narrow() && !e.composedPath().some(el => el.tagName === 'BUTTON' || el.tagName === 'INPUT' || el.classList?.contains('npopen'))) openNp(e); });
$('#lyrBtn').onclick = () => npOpen() ? $('#npv').classList.add('hidden') : openNp();
// Gumbi na mobitelu vrte iste covere kao swipe; Prev usred pjesme samo gurne cover i premota na početak
const nudge = (b, x) => b.querySelector('svg')?.animate([{ transform: 'none' }, { transform: `translateX(${x * 9}px) scale(.8,1.1)`, offset: .3 }, { transform: `translateX(${-x * 3}px)`, offset: .65 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
// PC: gumbi, tipke i medijske tipke vrte cover svugdje gdje se vidi (traka, Now playing, fullscreen)
const full3 = carousel({ cls: 'crsfull', tilt: true, img: () => $('#fsv .fsart'), box: () => { const e = $('#fsv .fsart'), h = $('#fsv .fsc'), w = e.offsetWidth; return { host: h, step: w * .8, css: `left:${e.offsetLeft}px;top:${e.offsetTop}px;width:${w}px;height:${e.offsetHeight}px` }; }, card: n => { const i = cardImg(n); i.dataset.k = n.title + n.user; return i; } });
function turn(d) {
  const go = d > 0 ? goNext : canBack() ? restart : goPrev, bump = d < 0 && (canBack() || !prevUp()), fs = $('#fsv')?.classList.contains('on');
  nudge($(d > 0 ? '#next' : '#prev'), d); if (narrow() || noMotion() || document.hidden || !curTrack() || d > 0 && !nextUp()) return go();
  const cs = fs ? [full3] : [mini3, ...npOpen() ? [cover3d] : []];
  if (bump) { cs.forEach(c => c.bump()); return go(); }
  cs.forEach(c => c.begin()); go(); cs.forEach(c => c.end(0, true, d, true));
}
$('#npvPrev').onclick = () => { nudge($('#npvPrev'), -1); if (!narrow()) return $('#prev').click(); if (canBack() || !prevUp()) { cover3d.bump(); restart(); } else cover3d.kick(-1); };
$('#npvNext').onclick = () => { nudge($('#npvNext'), 1); narrow() ? cover3d.kick(1) : $('#next').click(); }; $('#npvPlay').onclick = () => $('#play').click(); // isti put kao traka: radi i za SoundCloud
// mobitel: gore simetrično, strelica dolje | otok u sredini | ⋯ (naslov dobije cijelu širinu)
if (innerWidth <= 760) { $('#npv').insertBefore($('#npvMore'), $('.npv-l')); $('#npvClose').innerHTML = '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
$('#npvPrev').innerHTML = IC.prev; $('#npvNext').innerHTML = IC.next; // iste zaobljene ikone kao u donjoj traci
$('#npvLike').onclick = () => curId && toggleLike(curId).then(paintNp); $('#npvMore').onclick = e => { e.stopPropagation(); curId && (narrow() ? npMenu() : info(curId)); };
// vlasnik: na mobitelu lajk ide u ⋯ meni na Now playing
function npMenu() {
  const t = curTrack(); if (!t) return; const id = curId, idOf = u => (u || '').split(':')[2];
  if (t.sc) { const it = SCP.list.find(x => x.url === t.url) || { url: t.url, title: t.name, user: t.artists[0].name, art: t.album.images[0].url };
    return menu(0, 0, [{ h: t.name }, { t: '🖥  ' + T('Devices'), keep: true, f: () => $('#npvDev').click() }, { t: '⇥  ' + T('Add to queue'), f: () => addQ({ src: 'sc', ...it }) }, { t: '＋  ' + T('Add to playlist') + ' ›', keep: true, f: () => menu(0, 0, [{ h: T('Add to playlist') }, ...mixMenuItems({ src: 'sc', ...it })]) },
      { t: '🔗  ' + T('Copy link'), f: () => navigator.clipboard.writeText(t.url).then(() => toast(T('Link copied'))) }, { t: '✦  ' + T('Similar songs'), f: () => similarMix({ src: 'sc', ...it }) }]); }
  const go = v => () => { closeNp(); show(v, null); };
  const items = [
    { t: '🖥  ' + T('Devices'), keep: true, f: () => $('#npvDev').click() },
    { t: liked.has(id) ? '♥  ' + T('Unlike') : '♡  ' + T('Like'), f: () => toggleLike(id).then(paintNp) },
    { t: '＋  ' + T('Add to playlist') + ' ›', keep: true, f: () => menu(0, 0, [{ h: T('Add to playlist') }, { t: '＋ ' + T('New playlist') + '…', f: () => newPlaylist([t.uri]) },
      ...pls.filter(p => mine(p.id)).map(p => ({ t: p.name, f: () => addTo(p.id, [t.uri]) })), ...mixMenuItems({ ...spItem(t), id })]) },
    { t: '🔗  ' + T('Copy link'), f: () => navigator.clipboard.writeText(trackUrl(id)).then(() => toast(T('Link copied'))) },
    ...t.artists.filter(a => a.id || a.uri).slice(0, 3).map(a => ({ t: '👤  ' + T('Go to {0}', a.name), f: go('artist:' + (a.id || idOf(a.uri))) })),
    ...(t.album?.id || t.album?.uri ? [{ t: '💿  ' + T('Go to album'), f: go('album:' + (t.album.id || idOf(t.album.uri))) }] : []),
    { t: 'ⓘ  Info', f: () => info(id) }];
  menu(0, 0, items);
}

// ---------- Mini player (Document Picture-in-Picture, uvijek iznad drugih prozora) ----------
let mini = null;
async function openMini() {
  if (mini) return;
  if (!('documentPictureInPicture' in window)) return toast(T('Mini player needs a newer Chrome or Edge.'));
  mini = await documentPictureInPicture.requestWindow({ width: 360, height: 100 });
  for (const ss of document.styleSheets) try { const st = mini.document.createElement('style'); st.textContent = [...ss.cssRules].map(r => r.cssText).join('\n'); mini.document.head.append(st); } catch {}
  mini.document.documentElement.style.cssText = document.documentElement.style.cssText;
  mini.document.body.innerHTML = `<div class="mini"><img id="mArt" alt=""><div class="mi"><div id="mT" class="t"></div><div id="mA" class="muted s"></div></div>
    <div class="btns"><button class="ic" id="mPrev">${IC.prev}</button><button class="ic big" id="mPlay">${IC.play}</button><button class="ic" id="mNext">${IC.next}</button></div></div>`;
  const d = mini.document;
  for (const [m, b] of [['mPrev', '#prev'], ['mPlay', '#play'], ['mNext', '#next']]) d.getElementById(m).onclick = () => $(b).click(); // isti put kao traka: radi i za SoundCloud
  mini.addEventListener('pagehide', () => { mini = null; });
  paintMini();
}
function paintMini() {
  if (!mini) return;
  const t = curTrack(), d = mini.document;
  d.getElementById('mArt').src = t?.album.images.at(-1)?.url || ''; d.getElementById('mT').textContent = t?.name || T('Nothing playing');
  d.getElementById('mA').textContent = t?.artists.map(a => a.name).join(', ') || ''; d.getElementById('mPlay').innerHTML = state && !state.paused ? IC.pause : IC.play;
}
$('#miniBtn').onclick = openMini;

// ---------- Discord status (Nightwave.exe ga šalje Discordu preko lokalnog IPC-a) ----------
let lastPresence = '';
function presence() {
  if (!cfg.discordId) return;
  const t = curTrack(), playing = t && !state.paused;
  const start = playing ? Date.now() - (state.position + (Date.now() - state.at)) : 0;
  const key = playing ? `${t.id}:${Math.round(start / 3000)}` : 'off';
  if (key === lastPresence) return; lastPresence = key;
  fetch('/discord', { method: 'POST', body: JSON.stringify(playing ? { client_id: cfg.discordId, details: t.name, state: t.artists.map(a => a.name).join(', '),
    large_image: t.album.images[0]?.url, large_text: t.album.name, start, end: start + state.duration } : { client_id: cfg.discordId, clear: true }) }).catch(() => {});
}

Object.assign(HR, { 'Look': 'Izgled', 'Pick one, the app matches the rest.': 'Izaberi jednu, app složi ostale.', 'Visualizer': 'Vizualizator', 'Pulses to the beat': 'Pulsira u ritmu', 'Paste a link in Search and it plays here.': 'Zalijepi link u Pretragu i svira ovdje.', 'SoundCloud loudness': 'Glasnoća SoundClouda', 'SoundCloud profile': 'SoundCloud profil',
  'Your likes are added to "SoundCloud likes" every 30 minutes. They must be public.': 'Lajkovi se dodaju u "SoundCloud lajkovi" svakih 30 minuta. Moraju biti javni.', 'Sync likes now': 'Uskladi lajkove', 'Keys and connections': 'Ključevi i veze', 'Already set up. Change only if you use your own.': 'Već je podešeno. Mijenjaj samo ako imaš svoje.' });
// Statični HTML je na engleskom; za hrvatski prevedi tekst i atribute.
if (L === 'hr') {
  document.documentElement.lang = 'hr';
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { const k = n.nodeValue.trim(); if (HR[k]) n.nodeValue = n.nodeValue.replace(k, HR[k]); }
  document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(e => ['title', 'aria-label', 'placeholder'].forEach(at => { const v = e.getAttribute(at); if (HR[v]) e.setAttribute(at, HR[v]); }));
}
$('#lang').value = L;
$('#lang').onchange = e => { localStorage.nw_lang = e.target.value; location.reload(); };

// ---------- Eventi ----------
$('#openSettings').onclick = openSettings;
$('#logout').onclick = logout;
$('#loginBtn').onclick = login;
$('#q').oninput = e => { clearTimeout(qTimer); qTimer = setTimeout(() => search(e.target.value), 300); };
document.querySelector('.side').onclick = e => { const b = e.target.closest('[data-view],[data-pl]'); if (b) show(b.dataset.view || b.dataset.pl, b); };
$('#list').onclick = e => {
  lastXY = [e.clientX, e.clientY];
  if (e.target.closest('.dead') && !e.target.closest('button')) return deadToast();
  const c = e.target.closest('[data-act]'); if (c) return act(c.dataset.act);
  const l = e.target.closest('[data-like]'); if (l) return toggleLike(l.dataset.like);
  const m = e.target.closest('[data-more]'); if (m) { const b = m.getBoundingClientRect(); return trackMenu(+m.dataset.more, b.left - 180, b.bottom); }
  const r = e.target.closest('.tr'); if (r) playTrack(+r.dataset.i);
};
$('#list').addEventListener('input', e => { if (e.target.matches('.filt')) filterRows(e.target.value); });
$('#list').addEventListener('change', e => { if (e.target.matches('.sortsel')) sortBy(e.target.value); });
$('#list').oncontextmenu = e => { const p = e.target.closest('.card2[data-k]'); if (p) { e.preventDefault(); return plMenu(p.dataset.k, e.clientX, e.clientY); } const r = e.target.closest('.tr'); if (r) { e.preventDefault(); trackMenu(+r.dataset.i, e.clientX, e.clientY); } };
$('#playlists').oncontextmenu = e => { const b = e.target.closest('[data-pl]'); if (!b) return; e.preventDefault(); plMenu(b.dataset.pl, e.clientX, e.clientY); };
document.addEventListener('click', e => { if (!e.target.closest('#menu,[data-more]')) hideMenu(); });
// Mobitel: dodir pokraj otvorenog izbornika ili ladice samo ih zatvara, ono ispod ga ne smije dobiti. isTrusted: stavke izbornika same zovu .click() na gumbima izvan njega.
for (const k of ['touchstart', 'pointerdown', 'mousedown', 'click']) addEventListener(k, e => {
  if (!e.isTrusted || !narrow()) return;
  const m = !$('#menu').classList.contains('hidden'), o = m ? $('#menu') : $('#app').matches('.noside,.intro') ? null : document.querySelector('.side');
  if (!o || o.contains(e.target) || e.target.closest?.('dialog')) return;
  e.stopPropagation(); if (k === 'mousedown' || k === 'click') e.preventDefault(); if (k === 'click') m ? hideMenu() : setSide(false);
}, { capture: true, passive: k === 'touchstart' });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideMenu(); });
$('#newPl').onclick = e => { e.stopPropagation(); plAddMenu(e.clientX, e.clientY); };
$('#npLike').onclick = () => curId && toggleLike(curId);
$('#upnext').onclick = () => UQ.length || RET ? scStep(1) : MIX.active ? mixGo(MIX.id, MIX.i + 1) : SCP.on ? scStep(1) : player?.nextTrack();
$('#npInfo').onclick = () => curId && info(curId);
$('#play').onclick = () => SCP.on ? SCP.w.toggle() : !state?.track_window?.current_track && lastTrack ? playLast() : player?.togglePlay();
const goPrev = () => RET ? scStep(-1) : MIX.active ? mixGo(MIX.id, Math.max(0, MIX.i - 1), -1) : SCP.on ? scStep(-1) : player?.previousTrack();
// Kao Spotify: usred pjesme Prev vrati na početak, a tek drugi pritisak ide na prošlu
const canBack = () => curPos() > 3000;
const restart = () => { if (RET) RET.seen = false; if (SCP.on) { SCP.w.seekTo(0); SCP.pos = 0; } else player?.seek(0); };
const goNext = () => SCP.on || keepOn() ? scStep(1) : player?.nextTrack();
$('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1);
// shuffle/repeat: gumb se upali odmah, ne tek kad Spotify javi novo stanje
const setMode = m => {
  if (m.repeat_mode !== undefined && !LK.rem && !LK.away) { setRep(m.repeat_mode); paintModes(); if (SCP.on || !state) { repAt = 0; return; } } // Spotify ga dobije čim zasvira
  if (!state) return; if (player?.mode) return player.mode(m); state = { ...state, ...m }; renderNow();
  sp(m.shuffle !== undefined ? `/me/player/shuffle?state=${m.shuffle}&device_id=${deviceId}` : `/me/player/repeat?state=${['off', 'context', 'track'][m.repeat_mode]}&device_id=${deviceId}`, { method: 'PUT' }).catch(e => toast(e.message, 'err')); };
$('#shuffle').onclick = () => setMode({ shuffle: !state?.shuffle });
$('#repeat').onclick = () => setMode({ repeat_mode: (rep() + 1) % 3 });
$('#seek').oninput = () => { seeking = true; const D = SCP.on ? SCP.dur : state?.duration; if (D) $('#pos').textContent = fmt($('#seek').value / 1000 * D); };
$('#seek').onchange = () => { seeking = false; if (SCP.on) return SCP.w.seekTo(Math.round($('#seek').value / 1000 * SCP.dur)); state && player?.seek(Math.round($('#seek').value / 1000 * state.duration)); };
$('#vol').oninput = e => { putVol(+e.target.value); if (!LK.rem && !LK.away) localStorage.nw_vol = e.target.value; };
// stara vrijednost bila je linearna: prebaci je na krivulju tako da glasnoća ostane ista
if (!window.NWAndroid && !localStorage.nw_volc) { if (localStorage.nw_vol) localStorage.nw_vol = Math.round(Math.cbrt(localStorage.nw_vol / 100) * 100); localStorage.nw_volc = 1; }
$('#vol').value = localStorage.nw_vol ?? 60;
const setVol = v => { $('#vol').value = Math.max(0, Math.min(100, v)); $('#vol').oninput({ target: $('#vol') }); };
const seekBy = ms => SCP.on ? SCP.w.seekTo(Math.max(0, Math.min(SCP.dur, SCP.pos + ms))) : state && player?.seek(Math.max(0, Math.min(state.duration, state.position + (state.paused ? 0 : Date.now() - state.at) + ms)));
document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,select,dialog') || e.ctrlKey || e.metaKey || e.altKey) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); show('search', document.querySelector('[data-view=search]')); }
    return;
  }
  const k = { ' ': () => SCP.on ? SCP.w.toggle() : player?.togglePlay(), ArrowRight: () => e.shiftKey ? turn(1) : seekBy(10000), ArrowLeft: () => e.shiftKey ? turn(-1) : seekBy(-10000),
    ArrowUp: () => setVol(+$('#vol').value + 5), ArrowDown: () => setVol(+$('#vol').value - 5), l: () => curId && toggleLike(curId), s: () => $('#shuffle').click(), r: () => $('#repeat').click(),
    '/': () => show('search', document.querySelector('[data-view=search]')), n: () => $('#lyrBtn').click(), m: openMini,
    Escape: () => $('#npv').classList.add('hidden') }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (k) { e.preventDefault(); k(); }
});
if ('mediaSession' in navigator) [['play', () => SCP.on ? SCP.w?.play() : player?.resume()], ['pause', () => SCP.on ? SCP.w?.pause() : player?.pause()], ['previoustrack', () => $('#prev').click()], ['nexttrack', () => $('#next').click()], ['seekbackward', () => seekBy(-10000)], ['seekforward', () => seekBy(10000)], ['seekto', d => SCP.on ? SCP.w?.seekTo(d.seekTime * 1000) : player?.seek(d.seekTime * 1000)]].forEach(([a, f]) => navigator.mediaSession.setActionHandler(a, f));

// Nightwave.exe gasi svoj server kad prozor prestane javljati da je živ
fetch('/ping').then(r => r.text()).then(v => { if (/^nightwave \S/.test(v)) $('#ver').textContent = 'v' + v.split(' ')[1]; }).catch(() => {}); setInterval(() => fetch('/ping').catch(() => {}), 20000);

// ---------- Start ----------
(async () => {
  const code = new URLSearchParams(location.search).get('code');
  if (code) {
    history.replaceState(null, '', REDIRECT);
    try { await tokenReq({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT, code_verifier: localStorage.nw_pkce }); }
    catch (e) { toast(e.message, 'err'); }
  }
  if (!tok) { $('#login').classList.remove('hidden'); if (!cfg.clientId) openSettings(); return; }
  $('#content').classList.remove('hidden');
  loadSdk();
  await loadPlaylists().catch(e => toast(e.message, 'err'));
  show('home', document.querySelector('[data-view=home]'));
})();

// ---------- Galaksija u pozadini (v2.11) ----------
let fxHold = 0; // mobitel: zvijezde stoje dok se prst miče, da scroll bude gladak
addEventListener('touchmove', () => fxHold = Date.now() + 400, { passive: true }); addEventListener('scroll', () => fxHold = Date.now() + 400, { passive: true, capture: true });
// Mirni sloj (maglice u bojama teme + tisuće sitnih zvijezda gušćih uz dijagonalni pojas) crta se jednom, pa se samo kopira;
// iznad njega se miče nekoliko stotina treperavih zvijezda. ~30 fps, stane kad prozor nije vidljiv.
(() => {
  const c = $('#fx'), x = c.getContext('2d'), bg = document.createElement('canvas'), b = bg.getContext('2d');
  let W, H, D, P = [], cols = [], key = '', last = 0, n = 0, met = null;
  if (noMotion()) return;
  const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // približno normalna razdioba, -1..1
  const band = () => { const t = Math.random() * 1.4 - .2, o = g() * .22 * H; return [t * W, H * .85 - t * H * .7 + o]; }; // točka uz pojas od dolje lijevo prema gore desno
  const star = () => { const [px, py] = Math.random() < .6 ? band() : [Math.random() * W, Math.random() * H], a = Math.random() * 6.29, sp = (innerWidth <= 760 ? .08 : .02) + Math.random() * (innerWidth <= 760 ? .25 : .12);
    return { x: px, y: py, r: .4 + Math.random() ** 4 * 2.2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: Math.random() * 6.29, w: .02 + Math.random() * .06, t: 0, life: 400 + Math.random() * 900, k: Math.random() < .15 ? 2 : Math.random() < .55 ? 1 : 0 }; };
  const paintBg = () => {
    bg.width = W * D; bg.height = H * D; b.setTransform(D, 0, 0, D, 0, 0); b.clearRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) { // maglice duž pojasa
      const [px, py] = band(), r = (.12 + Math.random() * .22) * Math.max(W, H), gr = b.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, cols[i % 3 === 2 ? 2 : i % 2]); gr.addColorStop(1, 'transparent');
      b.globalAlpha = i % 3 === 2 ? .08 : .14; b.fillStyle = gr; b.fillRect(0, 0, W, H);
    }
    for (let i = 0, m = Math.round(W * H / 110); i < m; i++) { // sitna prašina
      const [px, py] = Math.random() < .7 ? band() : [Math.random() * W, Math.random() * H];
      b.globalAlpha = .25 + Math.random() ** 2 * .65; b.fillStyle = Math.random() < .7 ? '#fff' : cols[Math.random() < .5 ? 0 : 1];
      { const z = Math.random() < .85 ? 1 : 1.6; b.fillRect(px, py, z, z); }
    }
  };
  const read = () => { const s = getComputedStyle(document.documentElement); cols = ['--main', '--light', '--accent'].map(v => s.getPropertyValue(v).trim() || '#fff');
    const k = cols.join() + W + 'x' + H; if (k !== key) { key = k; paintBg(); } };
  const fit = () => { D = 1; W = innerWidth; /* 1x: manje piksela za animaciju na HiDPI ekranu */ H = innerHeight;
    if (W <= 760) { W = H = Math.ceil(Math.hypot(innerWidth, innerHeight)); document.documentElement.style.setProperty('--fxd', W + 'px'); } c.width = W * D; c.height = H * D; x.setTransform(D, 0, 0, D, 0, 0);
    P = Array.from({ length: Math.round(W * H / (innerWidth <= 760 ? 9000 : 4200)) }, () => { const p = star(); p.t = Math.random() * p.life; return p; }); read(); };
  addEventListener('resize', fit); fit();
  const tick = t => {
    requestAnimationFrame(tick);
    if (document.hidden || window.NWBG || t - last < (innerWidth <= 760 ? 66 : 45) || innerWidth <= 760 && (fxHold > Date.now() || npOpen() || view !== 'home')) return; last = t; if (++n % 60 === 0) read();
    x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.drawImage(bg, 0, 0, W, H);
    if (W > 0 && Math.random() < .012 && !met) met = { x: Math.random() * W, y: Math.random() * H * .6, a: .5 + Math.random() * .6, t: 0 };
    if (met) { const l = 90, p = met.t / 26; x.globalAlpha = Math.sin(p * Math.PI) * .9; const gx = met.x + Math.cos(met.a) * met.t * 18, gy = met.y + Math.sin(met.a) * met.t * 18;
      const gr = x.createLinearGradient(gx, gy, gx - Math.cos(met.a) * l, gy - Math.sin(met.a) * l); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'transparent');
      x.strokeStyle = gr; x.lineWidth = 1.6; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx - Math.cos(met.a) * l, gy - Math.sin(met.a) * l); x.stroke(); if (++met.t > 26) met = null; }
    for (let i = 0; i < P.length; i++) {
      let p = P[i]; if (++p.t > p.life) p = P[i] = star();
      p.s += p.w; p.x += p.vx; p.y += p.vy;
      const a = Math.min(1, p.t / 80, (p.life - p.t) / 80) * (.55 + .45 * Math.sin(p.s));
      x.fillStyle = p.r > 1.4 ? '#fff' : cols[p.k];
      if (p.r > 1.2) { x.globalAlpha = a * .18; x.fillStyle = cols[p.k]; x.beginPath(); x.arc(p.x, p.y, p.r * 2.5, 0, 6.29); x.fill(); x.fillStyle = '#fff'; }
      x.globalAlpha = Math.min(1, a * (1 + (window.BEAT || 0) * .9)); if (p.r < 1.1) x.fillRect(p.x, p.y, p.r * 1.6, p.r * 1.6); else { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.29); x.fill(); }
    }
  };
  requestAnimationFrame(tick);
})();

// ---------- Sklopivi sidebar (v2.13) ----------
// Iz bilješki: izbornik je staklena kartica koja klizne preko, a odabrana stavka ima pomičnu podlogu.
// Na startu se početna prvo pretopi centrirana, pa se sidebar otvori i sadržaj klizne udesno; zatim je otvoren.
function movePill() {
  const p = $('.navpill'), on = document.querySelector('.nav.on');
  p.style.opacity = on ? 1 : 0; if (on) { p.style.top = on.offsetTop + 'px'; p.style.height = on.offsetHeight + 'px'; }
}
function setSide(open) {
  const a = $('#app'); a.classList.toggle('noside', !open);
  if (open) { a.classList.add('opening'); setTimeout(() => a.classList.remove('opening'), 1100); requestAnimationFrame(movePill); }
}
$('#sideT').onclick = () => setSide(false); $('#sideOpen').onclick = () => setSide(true);
// Mobitel (uski ekran): sidebar je ladica preko sadržaja, a dolje je traka s karticama kao u mobilnim appovima.
const narrow = () => matchMedia('(max-width: 760px)').matches;
// Mobitel: otok je gore u sredini. PC: ime i cover već stoje na kartici lijevo, pa je otok samo status u retku "Lyrics", u istoj liniji s tekstom.
{ const put = () => (narrow() ? $('#npvClose') : $('#lyrAll')).before($('#island')); put(); matchMedia('(max-width:760px)').addEventListener('change', put); }
let swapPending = false;
new MutationObserver(() => {
  if (!swapPending || $('#list').textContent.trim() === T('Loading…') || $('#list > .lskel')) return;
  swapPending = false; const c = $('#content'); c.classList.remove('swap'); void c.offsetWidth; c.classList.add('vin');
}).observe(document.querySelector('#list'), { childList: true });
document.querySelector('#content').addEventListener('animationend', e => e.target.id === 'content' && e.target.classList.remove('vin'));
function glassTo(b) {
  const g = document.querySelector('.tglass'); if (!g) return; if (!b) return g.style.opacity = 0;
  if (g._b === b && g.style.opacity === '1') return; g._b = b;
  g.style.opacity = 1; g.style.width = b.offsetWidth + 'px'; g.classList.remove('wob'); void g.offsetWidth; g.classList.add('wob');
  g.style.transform = `translateX(${b.offsetLeft}px)`;
}
if (window.NWAndroid) document.body.classList.add('android');
setTimeout(() => { $('#app').classList.remove('intro'); setSide(!narrow()); }, 1300);
{
  const tabs = document.createElement('nav'); tabs.className = 'tabs';
  const svg = v => v === 'library' ? '<svg viewBox="0 0 24 24"><path d="M4 4h4v16H4zm6 0h4v16h-4zm7.2.3 3.8 1.3-5 15.1-3.8-1.3z"/></svg>' : document.querySelector(`.nav[data-view=${v}] svg`).outerHTML;
  tabs.innerHTML = [['home', 'Home'], ['search', 'Search'], ['library', 'Playlists'], ['liked', 'Liked']].map(([v, l]) => `<button data-tab="${v}">${svg(v)}<span>${T(l)}</span></button>`).join('')
    + `<button data-tab="menu">${$('#sideOpen').innerHTML}<span>${T('Menu')}</span></button>`;
  $('#app').append(tabs);
  // liquid glass: staklena pilula klizi do aktivnog taba, a prstom se može vući po traci
  const gl = document.createElement('i'); gl.className = 'tglass'; tabs.prepend(gl);
  const pick = x => [...tabs.querySelectorAll('button')].reduce((b, c) => Math.abs(c.getBoundingClientRect().left + c.offsetWidth / 2 - x) < Math.abs(b.getBoundingClientRect().left + b.offsetWidth / 2 - x) ? c : b);
  let drag = null;
  tabs.addEventListener('touchstart', e => { drag = { x: e.touches[0].clientX, moved: false }; }, { passive: true });
  tabs.addEventListener('touchmove', e => { if (!drag) return; const x = e.touches[0].clientX; if (Math.abs(x - drag.x) > 8) drag.moved = true;
    if (drag.moved) { const r = tabs.getBoundingClientRect(), w = gl.offsetWidth; gl.classList.add('drag'); gl.style.transform = `translateX(${Math.max(6, Math.min(r.width - w - 6, x - r.left - w / 2))}px) scale(1.12,1.06)`; } }, { passive: true });
  tabs.addEventListener('touchend', e => { if (drag?.moved) { gl.classList.remove('drag'); const b = pick(e.changedTouches[0].clientX); b.click(); gl._b = null; if (b.classList.contains('on') || b.dataset.tab === 'menu') glassTo(tabs.querySelector('button.on')); } drag = null; });
  addEventListener('resize', () => (gl._b = null, glassTo(tabs.querySelector('button.on')))); setTimeout(() => glassTo(tabs.querySelector('button.on')), 60);
  const wm = document.createElement('div'); wm.className = 'wmark'; wm.innerHTML = 'Night<i>wave</i>'; $('#app').append(wm); const bf = document.createElement('div'); bf.className = 'bfade'; $('#app').append(bf);
  if (narrow()) $('#sideOpen').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>';
  if (narrow()) tabs.querySelector('[data-tab=menu] svg').outerHTML = $('#sideOpen').innerHTML;
  // Traka trajanja: povlačenje i dodir idu istim putem, skok u pjesmi tek kad se prst digne. Test: test/seek_run.js
  const sk = $('.infoc .seek'); let sp = null;
  const skAt = e => { const r = sk.getBoundingClientRect(); npSeek = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); paintNp(); };
  const skEnd = (e, ok) => { if (sp?.id !== e.pointerId) return; const f = npSeek, { dur } = sp; sp = npSeek = null; sk.classList.remove('drag');
    if (ok && dur === curDur()) { const ms = Math.round(f * dur); if (SCP.on) { SCP.w?.seekTo(ms); SCP.pos = ms; } else player?.seek(ms); } paintNp(); }; // drugo trajanje: pjesma se promijenila usred povlačenja
  sk.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); // inače povlačenje pomiče cijeli ekran
  sk.onpointerdown = e => { if (sp || e.button || !curDur()) return; sp = { id: e.pointerId, dur: curDur() }; sk.setPointerCapture(e.pointerId); sk.classList.add('drag'); skAt(e); };
  sk.onpointermove = e => { if (sp?.id === e.pointerId) skAt(e); };
  sk.onpointerup = e => skEnd(e, true); sk.onpointercancel = e => skEnd(e, false);
  tabs.onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; const v = b.dataset.tab;
    v === 'menu' ? setSide(true) : (setSide(false), show(v, document.querySelector(`.nav[data-view=${v}]`) || null)); };
  document.querySelector('.side').addEventListener('click', e => { if (narrow() && e.target.closest('[data-view],[data-pl],#openSettings')) setSide(false); });
}
// Tipka Natrag na Androidu: zatvori ono što je otvoreno, inače idi na Početnu; false = app ide u pozadinu.
window.nwBack = () => {
  const d = document.querySelector('dialog[open]'); if (d) { d.close(); return true; }
  if (!$('#menu').classList.contains('hidden')) { hideMenu(); return true; }
  if (!$('#npv').classList.contains('hidden')) { $('#npvClose').click(); return true; }
  if (narrow() && !$('#app').classList.contains('noside')) { setSide(false); return true; }
  if (navHist.length) { const { v, y } = navHist.pop(); navBack = true; // natrag vraća i na isto mjesto u listi
    show(v, document.querySelector(`.nav[data-view="${v}"]`) || document.querySelector(`[data-pl="${v}"]`) || null).then(() => requestAnimationFrame(() => scroller().scrollTop = y)); return true; }
  if (view !== 'home') { navBack = true; show('home', document.querySelector('[data-view=home]')); return true; }
  return false;
};

// ---------- SoundCloud linkovi (v2.15) ----------
// Bez API ključa (SoundCloud ga daje samo uz Artist Pro): link iz Pretrage svira kroz njihov službeni Widget (skriveni iframe),
// a donja traka tada upravlja njime. Odsvirane pjesme se spremaju lokalno (nw_sc) u pogled "SoundCloud".
// Naš objekt se ne smije zvati SC: SoundCloudov api.js postavlja globalni SC, a const SC bi ga zasjenio pa widget nikad ne radi.
const SCP = { on: false, w: null, list: JSON.parse(localStorage.nw_sc || '[]'), cur: null, pos: 0, dur: 0 };
function scUrl(q) { const m = String(q).trim().match(/^https?:\/\/(?:www\.|m\.|on\.|api\.)?soundcloud\.com\/\S+/i); return m && m[0].replace('//m.', '//'); }
const scSave = () => localStorage.nw_sc = JSON.stringify(SCP.list.slice(0, 300));
const scNav = () => $('.scnav').classList.toggle('hidden', cfg.sc === false);
const scApi = () => window.SC_API || (window.SC_API = new Promise((ok, no) => { const t = document.createElement('script'); t.src = 'https://w.soundcloud.com/player/api.js'; t.onload = () => ok(window.SC); t.onerror = () => { window.SC_API = null; no(new Error(T("SoundCloud player didn't load."))); }; document.head.append(t); }));
const scArt = u => (u || '').replace('-large.', '-t500x500.');
function scPaint() {
  const c = SCP.cur; if (!c || !SCP.on) return; // kasni PAUSE/PROGRESS iz widgeta ne smije prebrisati Spotify
  if (paintNext.k !== c.url + MIX.i) { paintNext.k = c.url + MIX.i; paintNext(); }
  $('#npArt').src = scArt(c.art); $('#npTitle').textContent = c.title; $('#npArtist').textContent = c.user;
  if (npOpen()) lyr.id !== 'sc:' + c.url ? openNp() : paintNp();
  if ('mediaSession' in navigator && navigator.mediaSession.metadata?.title !== c.title) navigator.mediaSession.metadata = new MediaMetadata({ title: c.title, artist: c.user, artwork: c.art ? [{ src: scArt(c.art) }] : [] });
  $('#npLike').classList.add('hidden'); $('#npInfo').disabled = true; paintModes();
  $('#play').innerHTML = SCP.playing ? IC.pause : IC.play;
  $('#dur').textContent = fmt(SCP.dur); if (!seeking) { $('#pos').textContent = fmt(SCP.pos); $('#seek').value = SCP.dur ? SCP.pos / SCP.dur * 1000 : 0; $('.bar').style.setProperty('--p', $('#seek').value / 10 + '%'); }
}
async function scPlay(url, info, pos = 0) {
  if (LK.rem) return linkCmd('sc', { url, info: info || scAll().find(x => x.url === url), ord: SCP.ord });
  if (cfg.sc === false) return toast(T('SoundCloud links are off in Settings.'), 'err');
  if (state && !state.paused) player?.pause(); player?.quiet?.();
  SCP.on = true; SCP.playing = false; SCP.load = true; SCP.url = url; SCP.at = pos; SCP.pos = pos; SCP.dur = 0; lastNp = null; // povratak na Spotify opet osvježi Now playing
  // Traku odmah prebaci na SoundCloud pjesmu s podacima koje već imamo; widget ih poslije dopuni.
  const mi = MIX.active && mixGet(MIX.id)?.items[MIX.i], known = info || (mi?.src === 'sc' && mi.url === url ? mi : SCP.list.find(x => x.url === url) || scAll().find(x => x.url === url));
  SCP.cur = known ? { url, title: known.title, user: known.user, art: known.art } : { url, title: 'SoundCloud', user: '', art: '' }; lastNp = null; scPaint();
  let W; try { W = await scApi(); } catch (e) { SCP.on = false; renderNow(); return toast(e.message, 'err'); }
  scWidget(W, url, true);
  clearTimeout(SCP.wait); SCP.wait = setTimeout(() => { SCP.load = false; if (SCP.on && !SCP.playing) toast(T('Press Play to start SoundCloud.')); }, 6000);
}
function scWidget(W, url, auto) {
  if (!window.NWAndroid) auto = false; // widget svaku novu pjesmu krene na 100 % glasnoće (provjereno), pa na PC-u prvo stišaj, a tek onda pusti (scReady)
  if (!SCP.w) {
    const f = document.createElement('iframe'); f.id = 'scw'; f.allow = 'autoplay'; f.title = 'SoundCloud';
    f.src = 'https://w.soundcloud.com/player/?' + new URLSearchParams({ url, auto_play: String(auto), visual: 'false' }); document.body.append(f);
    SCP.w = W.Widget(f); const E = W.Widget.Events;
    SCP.w.bind(E.READY, scReady);
    SCP.w.bind(E.PLAY, () => { if (LK.rem) return SCP.w.pause(); if (SCP.at) { SCP.w.seekTo(SCP.at); SCP.at = 0; } SCP.w.setVolume(scVol()); SCP.playing = true; SCP.load = false; if (state && !state.paused) player?.pause(); SCP.on = true; scPaint(); });
    SCP.w.bind(E.PAUSE, () => { SCP.playing = false; scPaint(); });
    SCP.w.bind(E.PLAY_PROGRESS, e => { SCP.pos = e.currentPosition; const t = performance.now(); if (t - (SCP.pt || 0) > 250) { SCP.pt = t; scPaint(); } }); // widget javlja ~30x/s, traci treba 4x/s
    SCP.w.bind(E.FINISH, () => REP === 2 && !LK.rem ? scPlay(SCP.url, SCP.cur) : scStep(1)); // unutar Nightwave playliste scStep ide na iduću stavku playliste
  } else SCP.w.load(url, { auto_play: auto, visual: false, callback: scReady });
}
function scReady() {
  if (SCP.imp) { const f = SCP.imp; SCP.imp = null; return setTimeout(f, 400); }
  SCP.w.setVolume(scVol()); SCP.w.play();
  SCP.w.getCurrentSound(s => { if (!s) return;
    SCP.cur = { url: s.permalink_url || SCP.url, title: s.title, user: s.user?.username || '', art: s.artwork_url || s.user?.avatar_url || '', t: Date.now() }; SCP.dur = s.duration || 0; if (!SCP.at) SCP.pos = 0;
    SCP.list = [SCP.cur, ...SCP.list.filter(x => x.url !== SCP.cur.url)]; scSave(); linkSc(); statPlay('sc', SCP.cur.url, SCP.cur.title, SCP.cur.user);
    const mi = MIX.active && mixGet(MIX.id)?.items[MIX.i]; if (mi?.src === 'sc' && mi.url === SCP.url && !mi.user) { Object.assign(mi, { title: SCP.cur.title, user: SCP.cur.user, art: SCP.cur.art }); mixSave(); } scPaint(); if (view === 'sc') scView(); });
}
const scOrd = () => { const at = l => (l || []).findIndex(x => x.url === SCP.url || x.url === SCP.cur?.url), k = at(SCP.ord); return k >= 0 ? [SCP.ord, k] : [SCP.list, at(SCP.list)]; }; // redoslijed s ekrana, ne povijest slušanja
function scStep(d) { if (d > 0 && advance()) return; if (d < 0 && RET) { const f = RET.still ? RET.back : RET.prev; if (f) { RET = null; return f(); } }
  if (MIX.active) return mixGo(MIX.id, MIX.i + d, d); const [l, i] = scOrd(), n = i >= 0 && (l[i + d] || d > 0 && REP === 1 && l[0]); if (n) scPlay(n.url); else { SCP.playing = false; scPaint(); } }
// ---------- Red čekanja (0.12.0) ----------
// Red vodi Nightwave (UQ): Spotify ne može pustiti SoundCloud pjesmu niti maknuti pjesmu iz svog reda.
// RET = kamo se vratiti kad se UQ isprazni: { prev, next, list, cur, still: svira još pjesma od koje je krenulo, back: prava prethodna, first: početak liste kad se vrti u krug }.
let UQ = [], RET = null;
function keepOn() { return MIX.active || UQ.length > 0 || !!RET; } // Nightwave vodi redoslijed, pa mora raditi i u pozadini
const asTrack = x => ({ id: x.id || x.uri.split(':')[2], uri: x.uri, name: x.title, duration_ms: x.dur || 0, artists: [{ name: x.user || '' }], album: { name: '', images: x.art ? [{ url: x.art }] : [] } });
function addQ(x) {
  if (!x) return; if (isDead(x)) return deadToast(); toast(T('Added to queue') + ' ✓', 'ok', x);
  if (LK.rem) return linkCmd('add', { x });
  UQ.push({ ...x });
  if (UQ.length && !curTrack()) advance(); // ništa ne svira: kreni odmah
  paintNext(); paintQ(true);
}
function takeover() { return REP !== 2 && !!(UQ.length || RET); } // na kraju ove Spotify pjesme ide naš red, ne Spotifyjeva iduća
const nextT = () => player?.more?.() || state?.track_window?.next_tracks || [];
function retNow() {
  if (MIX.active) { const { id, i } = MIX, m = mixGet(id), its = m?.items || [], go = k => () => { if (id === 'queue') QMIX = m; mixGo(id, k); };
    return { prev: go(i), next: its[i + 1] && go(i + 1), list: its.slice(i + 1), cur: its[i], back: go(Math.max(0, i - 1)), first: m?.first || go(0) }; }
  if (SCP.on) { const [l, i] = scOrd(), u = SCP.url, rest = l.slice(i + 1).map(x => ({ src: 'sc', ...x }));
    return { prev: () => scPlay(u), next: rest[0] && (() => scPlay(rest[0].url)), list: rest, cur: { src: 'sc', ...SCP.cur, url: u }, back: () => l[i - 1] && scPlay(l[i - 1].url), first: l[0] && (() => scPlay(l[0].url)) }; }
  const w = state?.track_window, cur = w?.current_track, nx = nextT().filter(t => !isDead(t)), q = Q, c = player?.context?.() || q?.ctx, go = t => () => { if (q) keepQ(q); startIn(t, c, 0, q); };
  const have = new Set([cur, ...nx].map(t => t?.id)), more = !q ? [] : state?.shuffle ? q.items.filter(t => !have.has(t.id)).sort(() => Math.random() - .5) : q.items.slice(qIdx(nx.at(-1) || cur) + 1); // Spotify javlja samo idućih 20
  const top = cur && knownQ(cur) && q.items.find(t => !isDead(t)), cx = realCtx(c);
  return { first: top ? go(top) : cx && (() => playUris({ context_uri: cx })), prev: cur && go(cur), next: nx[0] && go(nx[0]), list: [...nx, ...more].filter(t => !isDead(t)).map(spItem), cur: cur && spItem(cur), back: () => player.previousTrack() };
}
// ostatak liste nakon što je iz njega nešto maknuto svira kao privremena Nightwave playlista
let QMIX = null;
function playRest(list, cur, first) { RET = null; QMIX = { id: 'queue', items: cur ? [cur, ...list] : list, first }; mixGo('queue', cur ? 1 : 0); }
function qDrop(k, x) {
  if (LK.rem) return linkCmd('qdrop', { q: k, x });
  if (k[0] === 'u') UQ = UQ.filter(z => z !== x);
  else { const R = RET || { ...retNow(), still: true }, id = z => z.uri || z.url, list = [...R.list]; let i = +k.slice(1); if (!list[i] || id(list[i]) !== id(x)) i = list.findIndex(z => id(z) === id(x));
    if (i < 0) return; list.splice(i, 1); MIX.active = false; RET = { ...R, own: true, list, next: list.length ? () => playRest(list, R.cur, R.first) : null }; }
  toast(T('Removed from queue') + ' ✓', 'ok', x); paintNext(); paintQ(true); syncHold();
}
function advance() {
  if (!UQ.length) { if (!RET) return false;
    if (!RET.next && REP === 1 && RET.first) { const f = RET.first; RET = null; f(); return true; }
    if (!RET.next) { if (SCP.on) { SCP.playing = false; scPaint(); } else if (state && !state.paused && curPos() > curDur() - 15000) player?.pause(); return true; } // kraj reda: ne puštaj dalje ono što je maknuto
    const f = RET.next; RET = null; f(); return true; }
  if (!RET) RET = retNow();
  if (RET.still) RET.still = false;
  const x = UQ.shift(); RET.seen = false;
  if (x.src === 'sc') scPlay(x.url, x);
  else { if (SCP.on) scStop(); player?.one ? player.one(asTrack(x)) : sendPlay({ uris: [x.uri] }).catch(e => toast(e.message, 'err')); }
  paintQ(true); return true;
}
document.documentElement.style.setProperty('--na', JSON.stringify(T('Unavailable')));
let hold = '';
// Android sam prati točan kraj ove pjesme i odmah pauzira Spotify. Zove se i na svaku promjenu pjesme, da ne pauzira onu koju je vlasnik upravo odabrao.
function syncHold() { const h = spApp && !SCP.on && takeover() && curTrack()?.name || ''; if (h !== hold) { hold = h; window.NWAndroid?.hold?.(h); } }
window.nwEnd = name => { if (!SCP.on && takeover() && curTrack()?.name === name) advance(); };
// Spotify nam ne javi kraj pjesme, pa kad je na zadnjih 0,7 s (ili je već stao) prebacimo na ono što je u našem redu
setInterval(() => {
  syncHold();
  if (SCP.on || !state) return; const pos = curPos();
  // zadnja pjesma komada koji Spotify ima: iduću (ili prvu, kad se playlista vrti u krug) pušta Nightwave
  if (MIX.active && MIX.run && REP !== 2 && !takeover() && !LK.rem && !LK.away && !state.paused && !state.shuffle && state.duration > 0 && pos >= state.duration - 700 && MIX.i === MIX.start + MIX.run.length - 1
    && state.track_window?.current_track?.uri === MIX.run.at(-1) && (REP === 1 || mixGet(MIX.id)?.items[MIX.i + 1])) return mixGo(MIX.id, MIX.i + 1);
  if (!takeover()) return;
  if (pos > 3000 && RET) RET.seen = true;
  if (!state.paused && state.duration > 0 && pos >= state.duration - 700 || state.paused && state.position === 0 && RET?.seen) advance();
}, 300);
// Sve što slijedi: {x: pjesma, k: gdje je} (u = dodano u naš red, r = lista poslije njega, m = playlista, s = SoundCloud, t = Spotify)
function upcoming() {
  if (LK.rem) return LK.snap?.q || [];
  const own = UQ.map((x, i) => ({ x, k: 'u' + i }));
  const base = RET ? RET.list.map((x, i) => ({ x, k: 'r' + i })) : MIX.active ? (mixGet(MIX.id)?.items || []).slice(MIX.i + 1).map((x, i) => ({ x, k: 'm' + i }))
    : SCP.on ? (([l, i]) => i < 0 ? [] : l.slice(i + 1).map((x, j) => ({ x: { src: 'sc', ...x }, k: 's' + j })))(scOrd()) : nextT().map((t, i) => ({ x: spItem(t), k: 't' + i }));
  return [...own, ...base].slice(0, 30);
}
function qPlay(k) {
  const i = +k.slice(1), it = upcoming().find(q => q.k === k); if (!it) return;
  if (LK.rem) return linkCmd('qplay', { q: k, x: it.x });
  if (k[0] === 'u') { UQ.splice(0, i); return advance(); }
  if (k[0] === 'm') return mixGo(MIX.id, MIX.i + 1 + i);
  if (k[0] === 's') return scPlay(it.x.url);
  if (k[0] === 'r') { UQ = []; if (RET.own && i) return playRest(RET.list.slice(i), RET.cur, RET.first); if (i === 0 || it.x.src === 'sc' && !it.x.uri) { const f = i === 0 ? RET.next : () => scPlay(it.x.url); RET = null; return f(); } RET = null; return startIn(asTrack(it.x), Q?.ctx, 0); }
  const t = nextT()[i]; if (qIdx(t) >= 0 || !player?.nextTrack) return startIn(t, Q?.ctx, 0);
  for (let j = 0; j <= i; j++) player.nextTrack(); // pjesma iz Spotifyjevog reda: preskoči do nje, ostatak ostaje
}
const qSeen = new WeakMap();
function paintQ(force) {
  const els = [...document.querySelectorAll('.qlist')].filter(e => force || e.offsetParent); if (!els.length) return;
  const l = upcoming(), sig = l.map(q => q.k + (q.x.uri || q.x.url) + q.x.title).join('|') + T('Queue');
  els.forEach(e => { if (qSeen.get(e) === sig || e.querySelector('.swiping')) return; qSeen.set(e, sig); e.parentElement.classList.toggle('empty', !l.length);
    e.innerHTML = l.map(({ x, k }) => `<div class="lrow2${isDead(x) ? ' dead' : ''}" data-act="qplay:${k}"><img src="${esc((x.src === 'sc' ? scArt(x.art) : x.art) || '')}" alt="" loading="lazy"><div><div class="ct">${esc(x.title)}</div><div class="muted s cs1">${esc(x.user)}</div></div>${x.src === 'sc' ? '<span class="src sc">SC</span>' : ''}<button class="ib qx" data-act="qdrop:${k}" title="${T('Remove')}" aria-label="${T('Remove')}">✕</button></div>`).join('') || `<p class="muted">${T('Nothing here.')}</p>`; });
}
setInterval(paintQ, 500);
document.querySelector('#npv .npq').onclick = e => { const r = e.target.closest('[data-act]'); if (r) r.matches('.dead') ? deadToast() : act(r.dataset.act); };
// Swipe po pjesmi u bilo koju stranu, na svakom popisu: dodaj u red. U samom redu: makni iz njega.
{ let g = null; const lab = document.createElement('i'); lab.className = 'swq'; lab.innerHTML = '<span></span>';
  const item = r => { if (r.closest('.qlist')) { const k = r.dataset.act.slice(6), q = upcoming().find(z => z.k === k); return q && { x: q.x, k }; }
    if (r.matches('.tr')) { const t = tracks[r.dataset.i]; return t && { x: spItem(t) }; }
    const act = r.dataset.act || '', m = act.match(/^mixplay:(.+):(\d+)$/); if (m) return { x: mixGet(m[1])?.items[+m[2]] };
    const id = act.replace(/^(sc|play):/, ''), sc = act.startsWith('sc:'), known = sc && scAll().find(z => z.url === id); if (known) return { x: { src: 'sc', ...known } };
    if (!sc && !id.startsWith('spotify:track:')) return null;
    const n = r.querySelector('.t'); return { x: { src: sc ? 'sc' : 'sp', ...sc ? { url: id } : { uri: id }, title: n?.firstChild?.textContent.trim() || '', user: n?.querySelector('.muted')?.textContent.replace(/^[ ·]+/, '') || '', art: '' } }; };
  const end = () => { if (!g) return; const { r, go, on, it, w, t0 } = g; g = null; if (!go) return; lab.remove(); r.classList.remove('swiping'); const ok = on || w > 20 && w / (Date.now() - t0) > .2;
    if (ok && it.k) return qDrop(it.k, it.x);
    r.style.transition = 'transform .28s cubic-bezier(.2,.9,.3,1)'; r.style.transform = ''; setTimeout(() => r.style.transition = '', 300);
    if (ok) addQ(it.x); }; // dovoljno daleko ili brz trzaj prstom
  document.addEventListener('touchstart', e => { const r = narrow() && e.touches.length === 1 && e.target.closest('#list .tr, #list .lrow2, #list .strow[data-act], #npv .qlist .lrow2'); g = r ? { r, x: e.touches[0].clientX, y: e.touches[0].clientY, t0: Date.now(), w: 0 } : null; }, { passive: true });
  document.addEventListener('touchmove', e => { if (!g) return; const dx = e.touches[0].clientX - g.x, dy = Math.abs(e.touches[0].clientY - g.y);
    if (!g.go) { const ax = Math.abs(dx); if (dy > 24 && dy > ax) return g = null; if (ax < 8 || ax < dy) return; // palac ide u luku: čekaj dok smjer ne bude jasan
      g.it = item(g.r); if (!g.it?.x) return g = null;
      g.go = true; g.d = Math.sign(dx); g.r.style.transition = 'none'; g.b = g.r.getBoundingClientRect(); g.r.classList.add('swiping'); lab.className = 'swq' + (g.it.k ? ' rm' : ''); lab.firstChild.textContent = T(g.it.k ? 'Remove' : 'Queue'); (g.r.closest('#npv') || $('#app')).append(lab); }
    const w = g.w = Math.min(130, Math.max(0, dx * g.d)), on = w > 44; g.r.style.transform = `translateX(${w * g.d}px)`; if (on !== !!g.on) { g.on = on; lab.classList.toggle('on', on); if (on) buzz(); }
    lab.style.cssText = `top:${g.b.top + 4}px;height:${g.b.height - 8}px;left:${g.d < 0 ? g.b.right - w + 6 : g.b.left}px;width:${Math.max(0, w - 6)}px`; }, { passive: true });
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end); // Android zna prekinuti dodir usred poteza
}
$('#lyrAll').onclick = () => $('#lyrAll').textContent = T($('#npv').classList.toggle('lall') ? 'Show less' : 'Show all');
Object.assign(HR, { 'Show all': 'Prikaži sve', 'Show less': 'Prikaži manje', 'Removed from queue': 'Maknuto iz reda', "Spotify can't play this song.": 'Spotify ne može pustiti ovu pjesmu.', 'Unavailable': 'Nedostupno', 'Remove': 'Makni', 'Copy to Nightwave': 'Kopiraj u Nightwave', '{0} copied to Nightwave': '{0} kopirana u Nightwave', 'Not enough space on this device.': 'Nema dovoljno mjesta na uređaju.', 'Up next': 'Slijedi' });
function scStop() { SCP.w?.pause(); SCP.on = false; SCP.playing = false; lastNp = null; renderNow(); }
function scView() {
  $('#title').textContent = 'SoundCloud'; $('#over').textContent = '';
  const all = scAll(), sets = mixes.filter(m => m.items.some(x => x.src === 'sc'));
  // 2026-12: SoundCloudov player za profil/likes vraća samo tvoje uploade, ne lajkove (provjereno), pa lajkove ne možemo vući; playliste (linkovi na sets) rade
  $('#list').innerHTML = `<div class="scbox"><button class="primary" data-act="scask">＋ ${T('Import SoundCloud playlist')}</button>
      <p class="muted s">${T("Paste the link of any SoundCloud playlist (Share → Copy link). SoundCloud no longer gives your likes to other apps, so likes can't be imported.")}</p></div>
    ${sets.length ? `<div class="sh">${T('Playlists')}</div><div class="qchips">${sets.map(m => `<button data-act="pl:mix:${esc(m.id)}">${esc(m.name)} <span class="muted s">${m.items.length}</span></button>`).join('')}</div>` : ''}
    <div class="sh">${T('All SoundCloud songs')} <span class="muted s">${all.length}</span></div>` +
    (all.length ? all.map(x => `<div class="lrow2" data-act="sc:${esc(x.url)}"><img src="${esc(scArt(x.art))}" alt="" loading="lazy"><div><div class="ct">${esc(x.title)}</div><div class="muted s cs1">${esc(x.user)}</div></div><button class="ib" data-more data-act="scadd:${esc(x.url)}" title="${T('More')}" aria-label="${T('More')}">⋯</button></div>`).join('')
      : `<p class="muted">${T('Type your profile and tap Import my likes, or import a playlist link.')}</p>`);
}
Object.assign(HR, { "Paste the link of any SoundCloud playlist (Share → Copy link). SoundCloud no longer gives your likes to other apps, so likes can't be imported.": 'Zalijepi link bilo koje SoundCloud playliste (Podijeli → Kopiraj link). SoundCloud više ne daje lajkove drugim appovima, pa se lajkovi ne mogu uvesti.', 'your profile': 'tvoj profil', 'Import my likes': 'Uvezi moje lajkove', 'All SoundCloud songs': 'Sve SoundCloud pjesme', 'Type your SoundCloud profile first.': 'Prvo upiši svoj SoundCloud profil.',
  'Type your profile and tap Import my likes, or import a playlist link.': 'Upiši profil i tapni Uvezi moje lajkove, ili uvezi link playliste.' });
scNav();

// ---------- Nightwave playliste (v2.16) ----------
// Spremaju se u appu (nw_mix) jer Spotify playlista ne može imati SoundCloud pjesme. Sviraju redom:
// uzastopne Spotify pjesme idu kao jedan niz u Spotify player, SoundCloud stavke kroz widget; na kraju niza kreće iduća stavka.
let mixes = JSON.parse(localStorage.nw_mix || '[]'), lastXY = [200, 200];
const MIX = { active: false, id: null, i: 0, start: 0, run: null, started: false };
const mixGet = id => id === 'queue' ? QMIX : mixes.find(m => m.id === id);
const mixSave = () => { linkStamp(); try { localStorage.nw_mix = JSON.stringify(mixes); } catch (e) { toast(T('Not enough space on this device.'), 'err'); throw e; } drawPls(); plChanged(); };
// Vrijeme nastanka je u id-u (Date.now, base36 ili iza ai/imp). Automatski mixevi (smart, tagovi...) ga nemaju pa idu na kraj.
const mixAt = m => +/^(?:ai|imp)(\d{13})$/.exec(m.id)?.[1] || (/^[a-z\d]{8}$/.test(m.id) ? parseInt(m.id, 36) : 0);
const mixList = () => [...mixes].sort((a, b) => mixAt(b) - mixAt(a));
const spItem = t => ({ src: 'sp', uri: t.uri, id: t.id, title: t.name, user: (t.artists || []).map(a => a.name).join(', '), art: t.album?.images?.at(-1)?.url || '', dur: t.duration_ms });
function mixMenuItems(item) {
  return [{ h: T('Nightwave playlists') }, { t: '＋ ' + T('New Nightwave playlist') + '…', f: () => newMix(item) },
    ...mixList().map(m => ({ t: m.name, f: () => { m.items.push(item); mixSave(); toast(T('Added to {0}', m.name) + ' ✓'); if (view === 'mix:' + m.id) mixView(m.id); } }))];
}
// ⋯ na stavci Nightwave playliste: sve radnje na jednom mjestu (vlasnik ne želi X u redu)
function mixItemMenu(id, i) {
  const m = mixGet(id), x = m?.items[i]; if (!x) return; const sp1 = x.src !== 'sc';
  const move = d => () => { const j = i + d; if (j < 0 || j >= m.items.length) return; [m.items[i], m.items[j]] = [m.items[j], m.items[i]]; mixSave(); mixView(id); };
  const items = [{ h: x.title },
    { t: '▶  ' + T('Play'), f: () => mixGo(id, i) },
    { t: '⇥  ' + T('Add to queue'), f: () => addQ(x) },
    { t: '＋  ' + T('Add to playlist') + ' ›', keep: true, f: () => menu(lastXY[0], lastXY[1], [{ h: T('Add to playlist') },
      ...sp1 && x.uri ? [{ t: '＋ ' + T('New playlist') + '…', f: () => newPlaylist([x.uri]) }, ...pls.filter(p => mine(p.id)).map(p => ({ t: p.name, f: () => addTo(p.id, [x.uri]) }))] : [],
      ...mixMenuItems({ ...x })]) },
    ...sp1 && x.id ? [{ t: liked.has(x.id) ? '♥  ' + T('Unlike') : '♡  ' + T('Like'), f: () => toggleLike(x.id) }] : [],
    ...i > 0 ? [{ t: '↑  ' + T('Move up'), f: move(-1) }] : [], ...i < m.items.length - 1 ? [{ t: '↓  ' + T('Move down'), f: move(1) }] : [],
    { t: '🔗  ' + T('Copy link'), f: () => navigator.clipboard.writeText(sp1 ? trackUrl(x.id) : x.url).then(() => toast(T('Link copied'))) },
    { t: '🏷  ' + T('Tag…'), f: () => tagItem(x) }, { t: '✦  ' + T('Similar songs'), f: () => similarMix(x) },
    ...sp1 && x.id ? [{ t: 'ⓘ  Info', f: () => info(x.id) }] : [],
    { t: '✕  ' + T('Remove from this playlist'), f: () => { m.items.splice(i, 1); mixSave(); mixView(id); } }];
  menu(lastXY[0], lastXY[1], items);
}
async function newMix(item) {
  const name = await ask(T('New Nightwave playlist'), T('My mix')); if (!name) return;
  const m = { id: Date.now().toString(36), name, items: item ? [item] : [] }; mixes.push(m); mixSave();
  toast(T('Created playlist "{0}"', name) + ' ✓');
}
async function mixRename(id) { const m = mixGet(id), n = await ask(T('Rename playlist'), m.name); if (n) { m.name = n; mixSave(); if (view === 'mix:' + id) mixView(id); } }
function mixDelete(id) { const m = mixGet(id); if (!confirm(T('Delete "{0}" from your library?', m.name))) return; mixes = mixes.filter(x => x !== m); mixSave(); if (view === 'mix:' + id) show('home', document.querySelector('[data-view=home]')); }
function mixView(id) {
  const m = mixGet(id); if (!m) return; checkDead(m.items.slice(0, 50)); tracks = []; ctx = null;
  const srcs = [...new Set(m.items.map(x => x.src === 'sc' ? 'SoundCloud' : 'Spotify'))].join(' + ');
  $('#title').innerHTML = ''; $('#over').textContent = '';
  $('#list').innerHTML = `<div class="phead">${cover(spArt(mixCov(m), 'b273'))}<div style="min-width:0"><div class="kind">${T('Nightwave playlist')}</div><h1>${italic(m.name)}</h1>
    <div class="muted sub">${T('{0} songs', m.items.length)}${srcs ? ' · ' + srcs : ''}</div>
    <div class="row">${m.items.length ? `<button class="primary" data-act="mixplay:${esc(id)}:0">▶ ${T('Play')}</button>` : ''}</div></div></div>` +
    (m.items.length ? m.items.map((x, i) => `<div class="lrow2 mixrow${MIX.active && MIX.id === id && MIX.i === i ? ' cur' : ''}${isDead(x) ? ' dead' : ''}" data-id="${esc(tid(x) || '')}" data-act="mixplay:${esc(id)}:${i}"><img src="${esc(x.src === 'sc' ? scArt(x.art) : x.art)}" alt="" loading="lazy"><div><div class="ct">${esc(x.title)} <span class="src ${x.src}">${x.src === 'sc' ? 'SoundCloud' : 'Spotify'}</span></div><div class="muted s cs1">${esc(x.user)}</div></div><button class="ib" data-more data-act="mixmore:${esc(id)}:${i}" title="${T('More')}" aria-label="${T('More')}">⋯</button></div>`).join('')
      : `<p class="muted">${T('Add songs with right click → Add to playlist.')}</p>`);
}
function mixGo(id, i, d = 1, pos = 0) {
  if (LK.rem) { const m = mixGet(id); return m && linkCmd('mix', { m, i, d }); }
  const m = mixGet(id); while (isDead(m?.items[i])) i += d; // preskoči ono što Spotify ne može
  if (i < 0) return; const it = m?.items[i];
  if (!it) { if (d > 0 && REP === 1 && m?.items.some(x => !isDead(x))) return m.first ? (MIX.active = false, m.first()) : mixGo(id, 0); MIX.active = false; return; }
  checkDead(m.items.slice(i, i + 40));
  Object.assign(MIX, { active: true, id, i, start: i, run: null, started: false });
  if (it.src === 'sc') scPlay(it.url, null, pos);
  else {
    if (SCP.on) scStop();
    let j = i; while (m.items[j]?.src === 'sp' && !isDead(m.items[j]) && j - i < 100) j++;
    MIX.run = m.items.slice(i, j).map(x => x.uri);
    const tk = m.items.slice(i, i + 4).filter((x, k) => i + k < j).map(x => ({ id: x.id || x.uri.split(':')[2], uri: x.uri, name: x.title, duration_ms: x.dur || 0, artists: [{ name: x.user || '' }], album: { name: '', images: x.art ? [{ url: x.art }] : [] } }));
    player?.show?.(tk[0], tk.slice(1), pos); playUris({ uris: MIX.run, ...pos > 0 && { position_ms: Math.round(pos) } }); MIX.active = true;
  }
  if (view === 'mix:' + id) mixView(id);
}
function mixWatch(s) {
  if (!MIX.active || !MIX.run || SCP.on || !s) return;
  const u = s.track_window?.current_track?.uri, at = MIX.i - MIX.start, last = MIX.run.length - 1; let k = MIX.run.indexOf(u, at); if (k < 0) k = MIX.run.indexOf(u);
  if (REP === 1 && last > 0 && at === last && k === 0 && !s.guess && !s.paused && !s.shuffle) return mixGo(MIX.id, MIX.i + 1); // Spotify je sam krenuo u krug po komadu playliste
  if (k >= 0 && MIX.i !== MIX.start + k) { MIX.i = MIX.start + k; paintNext(); if (view === 'mix:' + MIX.id) mixView(MIX.id); }
  if (!s.paused) MIX.started = true;
  // kraj niza: Spotify stane na zadnjoj pjesmi s pozicijom 0
  else if (MIX.started && s.position === 0 && u === MIX.run.at(-1)) mixGo(MIX.id, MIX.start + MIX.run.length);
}

// Pjesmama bez naslova podatke dohvaća drugi skriveni widget: load(api.soundcloud.com/tracks/<id>) bez sviranja, ~0,3 s po pjesmi.
async function scFill(W, items) {
  const todo = items.filter(x => !x.user); if (!todo.length) return;
  const f = document.createElement('iframe'); f.className = 'scw'; f.title = 'SoundCloud';
  f.src = 'https://w.soundcloud.com/player/?' + new URLSearchParams({ url: todo[0].url, auto_play: 'false', visual: 'false' }); document.body.append(f);
  const w = W.Widget(f), wait = (p, ms) => Promise.race([p, new Promise(ok => setTimeout(ok, ms))]);
  await wait(new Promise(ok => w.bind(W.Widget.Events.READY, ok)), 8000);
  for (let i = 0; i < todo.length; i++) {
    if (i) await wait(new Promise(ok => w.load(todo[i].url, { auto_play: false, visual: false, callback: ok })), 5000);
    const s = await wait(new Promise(ok => w.getCurrentSound(ok)), 3000);
    if (s?.title) Object.assign(todo[i], { url: s.permalink_url || todo[i].url, title: s.title, user: s.user?.username || '', art: s.artwork_url || s.user?.avatar_url || '' });
    if (i % 10 === 9) toast(T('Importing…') + ` ${i + 1}/${todo.length}`);
  }
  f.remove();
}
// Uvoz SoundCloud playliste (sets) preko widgeta: getSounds daje sve pjesme; neke dođu samo s id-em,
// pa ih spremamo kao api.soundcloud.com/tracks/<id> (widget ih zna pustiti) i naslov se upiše kad zasviraju.
async function scImport(url) {
  if (cfg.sc === false) return toast(T('SoundCloud links are off in Settings.'), 'err');
  let W; try { W = await scApi(); } catch (e) { return toast(e.message, 'err'); }
  toast(T('Importing…'));
  if (SCP.on) { SCP.w?.pause(); SCP.on = false; SCP.playing = false; }
  SCP.imp = () => SCP.w.getSounds(async list => {
    const items = (list || []).filter(x => x && x.id).map(x => x.permalink_url
      ? { src: 'sc', url: x.permalink_url, title: x.title, user: x.user?.username || '', art: x.artwork_url || x.user?.avatar_url || '' }
      : { src: 'sc', url: 'https://api.soundcloud.com/tracks/' + x.id, title: 'SoundCloud #' + x.id, user: '', art: '' });
    if (!items.length) return toast(T('Nothing to import from this link.'), 'err');
    await scFill(W, items);
    const slug = /\/likes/.test(url) ? T('SoundCloud likes') : (url.match(/\/sets\/([^/?#]+)/) || [])[1] || 'SoundCloud';
    const name = await ask(T('New Nightwave playlist'), decodeURIComponent(slug).replace(/[-_]+/g, ' ')); if (!name) return;
    const m = { id: Date.now().toString(36), name, items }; mixes.push(m); mixSave();
    toast(T('Imported {0} songs ✓', items.length)); show('mix:' + m.id, document.querySelector(`[data-pl="mix:${m.id}"]`));
  });
  scWidget(W, url, false);
}

// ---------- 0.7.0: SoundCloud u pretrazi, sinkronizacija SC lajkova, pametni mix, statistika ----------
const scAll = () => { const seen = new Set(), out = []; [...mixes.flatMap(m => m.items), ...SCP.list].forEach(x => { if (x?.url && /soundcloud/.test(x.url) && x.title && !seen.has(x.url)) { seen.add(x.url); out.push(x); } }); return out; };
function scHits(q) {
  if (cfg.sc === false) return '';
  const w = q.toLowerCase().split(/\s+/).filter(Boolean), hits = scAll().filter(x => { const s = (x.title + ' ' + x.user).toLowerCase(); return w.every(k => s.includes(k)); }).slice(0, 8);
  return hits.length ? `<div class="sh">${T('From SoundCloud')}</div><div class="schits">${hits.map(x => `<div class="lrow2" data-act="sc:${esc(x.url)}"><img src="${esc(scArt(x.art))}" alt="" loading="lazy"><div><div class="ct">${esc(x.title)} <span class="src sc">SoundCloud</span></div><div class="muted s cs1">${esc(x.user)}</div></div><span></span></div>`).join('')}</div>` : '';
}

// Lajkovi: SoundCloudov widget za profil/likes daje ~25 najnovijih s podacima; to je dovoljno da se novi lajkovi dodaju na vrh.
async function scSync(manual) {
  const u = (cfg.scUser || '').trim().replace(/^https?:\/\/(www\.|m\.)?soundcloud\.com\//, '').split('/')[0];
  if (!u || cfg.sc === false) return manual && toast(T('Type your SoundCloud profile first.'), 'err');
  let W; try { W = await scApi(); } catch (e) { return manual && toast(e.message, 'err'); }
  const f = document.createElement('iframe'); f.className = 'scw'; f.title = 'SoundCloud';
  f.src = 'https://w.soundcloud.com/player/?' + new URLSearchParams({ url: `https://soundcloud.com/${u}/likes`, auto_play: 'false', visual: 'false' }); document.body.append(f);
  const w = W.Widget(f), wait = ms => new Promise(ok => setTimeout(ok, ms));
  const ready = await Promise.race([new Promise(ok => w.bind(W.Widget.Events.READY, () => ok(1))), wait(25000)]);
  let list = []; if (ready) { await wait(1500); list = await Promise.race([new Promise(ok => w.getSounds(ok)), wait(5000)]) || []; }
  f.remove();
  const got = list.filter(s => s?.permalink_url && s.title && s.user?.permalink?.toLowerCase() !== u.toLowerCase()) // widget uz lajkove vraća i tvoje vlastite uploade
    .map(s => ({ src: 'sc', url: s.permalink_url, title: s.title, user: s.user?.username || '', art: s.artwork_url || s.user?.avatar_url || '' }));
  if (manual) { const ids = list.filter(s => s?.id && !s.permalink_url).map(s => ({ src: 'sc', url: 'https://api.soundcloud.com/tracks/' + s.id, title: '', user: '', art: '' }));
    if (ids.length) { toast(T('Importing…') + ` 0/${ids.length}`); await scFill(W, ids); got.push(...ids.filter(x => x.title && x.user)); } }
  if (!got.length) return manual && toast(T("Couldn't read your SoundCloud likes. Are they public?") + ` (${ready ? 'ok' : 'no reply'}, ${list.length})`, 'err');
  let m = mixGet('sclikes'); if (!m) { m = { id: 'sclikes', name: T('SoundCloud likes'), items: [] }; mixes.push(m); }
  const have = new Set(m.items.map(x => x.url)), fresh = got.filter(x => !have.has(x.url));
  if (fresh.length) { m.items.unshift(...fresh); mixSave(); if (view === 'mix:sclikes') mixView('sclikes'); }
  cfg.scSynced = Date.now(); localStorage.nw_cfg = JSON.stringify(cfg);
  if (fresh.length || manual) toast(fresh.length ? T('{0} new SoundCloud likes ✓', fresh.length) : T('SoundCloud likes are up to date ✓'));
}
// lajkovi više ne dolaze kroz widget (vraća samo uploade), pa automatska sinkronizacija samo troši bateriju
if (!window.NWAndroid) { setTimeout(() => scSync(), 9000); setInterval(() => scSync(), 30 * 60000); }

// Pametni mix: tvoje top Spotify pjesme (zadnjih ~4 tjedna) izmiješane sa SC lajkovima, 2 Spotify : 1 SoundCloud.
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
async function smartMix() {
  toast(T('Making your mix…'));
  const top = (await sp('/me/top/tracks?limit=50&time_range=short_term').catch(() => null))?.items || [];
  const sp1 = shuffle(top.filter(Boolean).map(spItem)).slice(0, 30), sc1 = shuffle((mixGet('sclikes')?.items || scAll()).filter(x => x.src === 'sc')).slice(0, 15), items = [];
  while (sp1.length || sc1.length) { items.push(...sp1.splice(0, 2)); if (sc1.length) items.push(sc1.shift()); }
  if (!items.length) return toast(T('Nothing to mix yet.'), 'err');
  let m = mixGet('smart'); if (!m) { m = { id: 'smart', name: T('Smart mix'), items: [] }; mixes.unshift(m); }
  m.items = items; mixSave(); show('mix:smart', document.querySelector('[data-pl="mix:smart"]'));
}

// Statistika: bilježi se lokalno (nw_stats). Svira li išta, svakih 10 s dodaje vrijeme danu; svaka nova pjesma je jedno slušanje.
const ST = JSON.parse(localStorage.nw_stats || '{"days":{},"plays":[]}');
const stSave = () => { ST.plays = ST.plays.slice(-6000); localStorage.nw_stats = JSON.stringify(ST); };
const day = (d = new Date()) => d.toLocaleDateString('sv-SE'); // YYYY-MM-DD po lokalnom vremenu
function statPlay(src, id, title, artist) { if (LK.rem) return; const p = ST.plays.at(-1); if (p && p.id === id && Date.now() - p.t < 60000) return; ST.plays.push({ t: Date.now(), src, id, title, artist }); stSave(); }
setInterval(() => { if (LK.rem || document.hidden && !(SCP.on ? SCP.playing : state && !state.paused)) return; if (SCP.on ? SCP.playing : state && !state.paused) { const k = day(); ST.days[k] = (ST.days[k] || 0) + 10; ST.src = ST.src || {}; const s = SCP.on ? 'sc' : 'sp'; ST.src[s] = (ST.src[s] || 0) + 10; stSave(); } }, 10000);
function statsView() {
  $('#title').innerHTML = ''; $('#over').textContent = '';
  const since = Date.now() - 7 * 864e5, wk = ST.plays.filter(p => p.t >= since), days = [...Array(7)].map((_, i) => { const d = new Date(Date.now() - (6 - i) * 864e5); return [d, ST.days[day(d)] || 0]; });
  const mins = Math.round(days.reduce((a, [, s]) => a + s, 0) / 60), max = Math.max(60, ...days.map(([, s]) => s));
  const count = (arr, key) => Object.entries(arr.reduce((o, p) => (o[key(p)] = (o[key(p)] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1]);
  const arts = count(wk, p => p.artist || '—').slice(0, 8), songs = count(wk, p => p.src + '|' + p.id).slice(0, 10).map(([k, n]) => [wk.findLast(p => p.src + '|' + p.id === k), n]);
  const scN = wk.filter(p => p.src === 'sc').length, wd = d => d.toLocaleDateString(L === 'hr' ? 'hr-HR' : 'en-GB', { weekday: 'short' });
  const hm = m => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
  $('#list').innerHTML = `<div class="stv"><div class="kind">${T('Your listening')}</div><h1>${italic(T('This week'))}</h1>
    <div class="stats wk"><div class="stat"><span class="kind">${T('Listening time')}</span><b>${hm(mins)}</b></div><div class="stat"><span class="kind">${T('Songs played')}</span><b>${wk.length}</b></div><div class="stat"><span class="kind">${T('From SoundCloud')}</span><b>${scN}</b></div><div class="stat"><span class="kind">${T('Artists')}</span><b>${new Set(wk.map(p => p.artist)).size}</b></div></div>
    <div class="stbars">${days.map(([d, s]) => `<div class="stb" title="${hm(Math.round(s / 60))}"><i style="height:${Math.max(2, s / max * 100)}%"></i><span>${wd(d)}</span><b>${s >= 60 ? Math.round(s / 60) : ''}</b></div>`).join('')}</div>
    <div class="cols"><div><div class="sh">${T('Top artists')}</div>${arts.length ? arts.map(([a, n], i) => `<div class="strow"><span class="n">${i + 1}</span><span class="t">${esc(a)}</span><span class="muted s">${T('{0} plays', n)}</span></div>`).join('') : `<p class="muted">${T('Play some music and your stats show up here.')}</p>`}</div>
    <div><div class="sh">${T('Top songs')}</div>${songs.map(([p, n], i) => `<div class="strow" data-act="${p.src === 'sc' ? 'sc:' + esc(p.id) : 'play:spotify:track:' + esc(p.id)}"><span class="n">${i + 1}</span><span class="t">${esc(p.title)} <span class="src ${p.src}">${p.src === 'sc' ? 'SoundCloud' : 'Spotify'}</span><span class="muted s"> · ${esc(p.artist)}</span></span><span class="muted s">${T('{0} plays', n)}</span></div>`).join('')}</div></div>
    <p class="muted s">${T('Counted on this computer since you installed this version. Spotify and SoundCloud together.')}</p></div>`;
}
Object.assign(HR, { 'From SoundCloud': 'Sa SoundClouda', 'Add your SoundCloud profile in Settings.': 'Dodaj svoj SoundCloud profil u Postavkama.', "Couldn't read your SoundCloud likes. Are they public?": 'Ne mogu pročitati tvoje SoundCloud lajkove. Jesu li javni?', '{0} new SoundCloud likes ✓': '{0} novih SoundCloud lajkova ✓', 'SoundCloud likes are up to date ✓': 'SoundCloud lajkovi su ažurni ✓', 'Making your mix…': 'Radim tvoj mix…', 'Nothing to mix yet.': 'Još nema što miješati.', 'Smart mix': 'Pametni mix', 'Your listening': 'Tvoje slušanje', 'This week': 'Ovaj tjedan', 'Listening time': 'Vrijeme slušanja', 'Songs played': 'Odslušano pjesama', 'Artists': 'Izvođači', 'Top artists': 'Top izvođači', 'Top songs': 'Top pjesme', '{0} plays': '{0}×', 'Play some music and your stats show up here.': 'Pusti malo glazbe i ovdje će se pojaviti statistika.', 'Counted on this computer since you installed this version. Spotify and SoundCloud together.': 'Broji se na ovom računalu od ove verzije. Spotify i SoundCloud zajedno.', 'Stats': 'Statistika', 'SoundCloud profile': 'SoundCloud profil', 'Sync likes now': 'Sinkroniziraj lajkove', 'Your likes are added to "SoundCloud likes" every 30 minutes. They must be public.': 'Lajkovi se dodaju u „SoundCloud lajkovi” svakih 30 minuta. Moraju biti javni.', 'Mix my music': 'Izmiješaj moju glazbu' });
$('#scSyncBtn').onclick = () => { cfg.scUser = $('#scUser').value.trim(); localStorage.nw_cfg = JSON.stringify(cfg); scSync(true); };

// ---------- 0.8.0: fullscreen, SC glasnoća, vizualizator, slično, tagovi, dijeljenje, wrapped, sleep timer ----------
// Trenutna pjesma, bez obzira na izvor.
function nowItem() {
  if (SCP.on && SCP.cur) return { src: 'sc', key: SCP.cur.url, url: SCP.cur.url, title: SCP.cur.title, artist: SCP.cur.user, art: scArt(SCP.cur.art), pos: SCP.pos, dur: SCP.dur, playing: SCP.playing };
  const t = curTrack(); if (!t) return null;
  const pos = state.paused ? state.position : state.position + Date.now() - state.at;
  return { src: 'sp', key: t.id, t, title: t.name, artist: t.artists.map(a => a.name).join(', '), art: t.album.images[0]?.url || '', pos: Math.min(pos, state.duration), dur: state.duration, playing: !state.paused };
}
const asItem = n => n.src === 'sc' ? { src: 'sc', url: n.url, title: n.title, user: n.artist, art: n.art } : spItem(n.t);
const proxied = u => !u ? '' : /scdn\.co|spotifycdn|sndcdn/.test(u) ? '/img?u=' + encodeURIComponent(u) : u;

// SoundCloud je obično glasniji od Spotifyja (Spotify normalizira na ~-14 LUFS), pa ga stišamo za zadani omjer.
// Uho glasnoću ne čuje linearno: bez krivulje je klizač na 10 % još jako glasan, a sva tišina stane u zadnja 2-3 %. Mobitel ima svoje tipke pa ostaje linearno.
// .25 (-12 dB): SDK ne izjednačava glasnoću kao Spotify app, pa je vlasniku i trećina klizača bila preglasna. Glasnije od toga ide preko Windows glasnoće.
function volGain(v) { return window.NWAndroid ? v / 100 : .25 * (v / 100) ** 3; }
function scVol(v = +$('#vol').value) { return volGain(v) * fadeG * (cfg.scGain ?? 60); }
// ---- Crossfade (0.25.0): kraj pjesme se stiša, početak iduće pojača. Dvije Spotify pjesme odjednom SDK ne može, a ni Spotifyjeva pravila ne daju, pa preklapanja nema.
// Radi samo za zvuk koji daje Nightwave; kad svira Spotify app, vrijedi njezin Crossfade.
let fadeG = 1, fadeIn = false;
function fadeAt(pos, dur, n) {
  if (!n || dur && dur < n * 4) { fadeIn = false; return 1; }
  const left = dur - 700 - pos; // na zadnjih 0,7 s već ide iduća (advance)
  if (dur && left < n) { fadeIn = true; return Math.sin(Math.PI / 2 * Math.max(0, left / n)); }
  if (fadeIn && pos < n / 2) return Math.sin(Math.PI * pos / n); // samo ako se prethodna stišala: klik na pjesmu kreće odmah punom glasnoćom
  fadeIn = false; return 1;
}
setInterval(() => {
  if (LK.rem || LK.away || spApp && !SCP.on) return;
  const g = fadeAt(!SCP.on && state?.guess && curPos() < 3000 ? 0 : curPos(), curDur() || 0, (cfg.xfade ?? 5) * 1000); // guess: pjesma je na ekranu, a zvuk još nije krenuo
  if (g !== fadeG) { fadeG = g; putVol(putVol.v ?? +$('#vol').value); }
}, 200);
function putVol(v) { if (LK.rem) { LK.snap && (LK.snap.vol = v); clearTimeout(putVol.t); putVol.t = setTimeout(() => linkCmd('vol', { v }), 60); return; } putVol.v = v; if (LK.away) player.setVolume(v / 100); else player?.setVolume(volGain(v) * fadeG); SCP.w?.setVolume(scVol(v)); clearTimeout(putVol.t);
  putVol.t = setTimeout(async () => { try { localStorage.nw_voldiag = JSON.stringify({ v, treba: volGain(v) * fadeG, sdk: await player?.getVolume?.() }); } catch {} }, 800); } // je li Spotify stvarno primio glasnoću


// ---- Vizualizator: Spotify ne daje zvuk, pa tempo pjesme procijeni AI (jednom po pjesmi, spremi se); puls ide po poziciji pjesme.
const BPM = JSON.parse(localStorage.nw_bpm || '{}'), bpmAsk = new Set();
async function bpmFor(n) {
  if (BPM[n.key] || bpmAsk.has(n.key)) return BPM[n.key]; bpmAsk.add(n.key);
  try { const j = await aiChat('You know songs. Give the tempo in BPM of the song. If unsure, estimate from the genre and artist.', `${n.title} — ${n.artist}`, 'tempo',
      { type: 'object', additionalProperties: false, properties: { bpm: { type: 'number' } }, required: ['bpm'] });
    let b = +j.bpm || 0; while (b && b < 70) b *= 2; while (b > 180) b /= 2; if (b) { BPM[n.key] = Math.round(b); localStorage.nw_bpm = JSON.stringify(BPM); } } catch {}
  return BPM[n.key];
}
// samo na elementima koji pulsiraju; na :root bi preglednik u svakom kadru računao stil cijele stranice
const setBeat = () => narrow() || document.querySelectorAll('.np .cover,#bar .art,#fsv').forEach(e => e.style.setProperty('--beat', window.BEAT.toFixed(3)));
window.NWAndroid || (function beat() {
  requestAnimationFrame(beat);
  if (cfg.viz === false || document.hidden) { window.BEAT = 0; return; }
  const n = nowItem(); if (!n?.playing) { window.BEAT = (window.BEAT || 0) * .9; setBeat(); return; }
  const b = BPM[n.key] || (!window.NWAndroid && bpmFor(n), 0); if (!b) return;
  const ph = (n.pos / 60000 * b) % 1; window.BEAT = Math.pow(1 - ph, 3); // kratki udarac na početku svakog takta
  setBeat();
})();

// ---- Fullscreen način: veliki cover, naslov, trenutni stih i galaksija, preko cijelog ekrana.
function fsOpen() {
  if (!nowItem()) return toast(T('Nothing playing'));
  let v = $('#fsv'); if (!v) { v = document.createElement('div'); v.id = 'fsv'; document.body.append(v);
    v.innerHTML = `<button class="ic fsx" aria-label="Close">✕</button><div class="fsc"><img class="fsart" alt=""><div class="fsi"><div class="kind fssrc"></div><h1 class="fst"></h1><div class="fsa"></div>
      <div class="fsp"><span class="fspos">0:00</span><div class="fsbar"><i></i></div><span class="fsdur">0:00</span></div>
      <div class="fsb"><button class="ic" data-fs="prev">${IC.prev || '⏮'}</button><button class="ic big pa" data-fs="play"></button><button class="ic" data-fs="next">${IC.next || '⏭'}</button></div></div><div class="fsk"></div></div>`;
    v.onclick = e => { const b = e.target.closest('[data-fs]'); if (b) return $('#' + b.dataset.fs).click(); if (e.target.closest('.fsx')) fsClose(); };
  }
  v.classList.add('on'); document.documentElement.requestFullscreen?.().catch(() => {}); fsPaint(); clearInterval(fsOpen.t); fsOpen.t = setInterval(fsPaint, 100);
}
function fsClose() { $('#fsv')?.classList.remove('on'); clearInterval(fsOpen.t); if (document.fullscreenElement) document.exitFullscreen?.(); }
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && $('#fsv')?.classList.contains('on')) fsClose(); });
function fsPaint() {
  const n = nowItem(), v = $('#fsv'); if (!n || !v) return;
  if (v.dataset.k !== n.key) { v.dataset.k = n.key; v.querySelector('.fsart').src = n.art; v.querySelector('.fst').innerHTML = italic(n.title); v.querySelector('.fsa').textContent = n.artist; v.querySelector('.fssrc').textContent = n.src === 'sc' ? 'SoundCloud' : 'Spotify'; }
  if (n.src === 'sp' && lyr.id !== n.key) loadLyr(n.t);
  fsLyr(v, n);
  v.querySelector('.fsbar i').style.width = (n.dur ? n.pos / n.dur * 100 : 0) + '%'; v.querySelector('.fspos').textContent = fmt(n.pos); v.querySelector('.fsdur').textContent = fmt(n.dur);
  v.querySelector('[data-fs=play]').innerHTML = n.playing ? IC.pause : IC.play;
}
// Karaoke: cijeli tekst se pomiče, trenutni stih se puni s lijeva na desno, prošli blijede.
function fsLyr(v, n) {
  const box = v.querySelector('.fsk'), mine = n.src === 'sp' && lyr.id === n.key, L = mine ? lyr.lines : [], key = n.key + '|' + L.length + '|' + (mine && lyr.plain ? 1 : 0);
  if (box.dataset.k !== key) {
    box.dataset.k = key; box.scrollTop = 0;
    box.innerHTML = L.length ? L.map((l, i) => `<p data-i="${i}"><span>${esc(l.txt)}</span></p>`).join('') : mine && lyr.plain ? lyr.plain.split('\n').map(l => `<p class="pl">${esc(l) || '&nbsp;'}</p>`).join('') : '';
    v.classList.toggle('kar', !!box.innerHTML); v.classList.toggle('kplain', !L.length && !!box.innerHTML); box.cur = -2;
  }
  if (!L.length) return;
  let i = -1; while (i + 1 < L.length && L[i + 1].ms <= n.pos) i++;
  if (box.cur !== i) {
    box.querySelectorAll('p.on,p.past').forEach(p => p.className = ''); box.querySelectorAll('p').forEach((p, k) => k < i && (p.className = 'past'));
    const p = box.children[i]; if (p) { p.className = 'on'; box.scrollTo({ top: p.offsetTop - box.clientHeight * .38, behavior: box.cur === -2 ? 'auto' : 'smooth' }); }
    box.cur = i;
  }
  const p = box.children[i]; if (p) { const a = L[i].ms, b = L[i + 1]?.ms ?? n.dur; p.firstChild.style.setProperty('--p', Math.min(100, Math.max(0, (n.pos - a) / Math.max(1, b - a - 300) * 100)) + '%'); }
}
$('#fsBtn').onclick = () => $('#fsv')?.classList.contains('on') ? fsClose() : fsOpen();
addEventListener('keydown', e => { if (e.target.closest('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'f' || e.key === 'F') { e.preventDefault(); $('#fsBtn').click(); } else if (e.key === 'Escape') fsClose(); });

// ---- Tagovi: svaki tag je Nightwave playlista "#tag" koja se sama puni.
async function tagItem(item) {
  const v = await ask(T('Tags (comma separated)'), ''); if (!v) return;
  const tags = v.split(',').map(x => x.trim().replace(/^#/, '')).filter(Boolean);
  for (const tg of tags) { const id = 'tag:' + tg.toLowerCase(); let m = mixGet(id); if (!m) { m = { id, name: '#' + tg, items: [] }; mixes.push(m); }
    const k = item.src === 'sc' ? item.url : item.uri; if (!m.items.some(x => (x.src === 'sc' ? x.url : x.uri) === k)) m.items.push(item); }
  mixSave(); toast(T('Tagged: {0}', tags.map(x => '#' + x).join(' ')) + ' ✓');
}

// ---- Slično ovome: AI predloži pjesme; Spotify ih traži, a iz tvojih SC lajkova uzme one koje odgovaraju.
const nrm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
const songKey = (title, artist) => nrm(title.replace(/\s*[([].*|\s-\s.*/, '') || title) + '|' + nrm(artist);
// AI zna pogoditi izvođača, a izmisliti naslov: tada uzmi drugu pjesmu istog izvođača. Ista pjesma (i s drugog izdanja) ne ulazi dvaput.
async function findSimilar(title, artist, used) {
  const pick = async (q, limit) => { const r = await sp('/search?' + new URLSearchParams({ q, type: 'track', limit }));
    const t = (r?.tracks?.items || []).find(t => t && t.artists.some(a => nrm(a.name) === nrm(artist)) && !used.has(songKey(t.name, t.artists[0].name)));
    if (t) used.add(songKey(t.name, t.artists[0].name)); return t; };
  return await pick(`track:${title} artist:${artist}`, 5) || await pick(`artist:"${artist}"`, 10);
}
async function similarMix(item) {
  toast(T('Finding similar songs…'));
  const sc = scAll().filter(x => x.url !== item.url).slice(0, 200), list = sc.map((x, i) => `${i}: ${x.title} — ${x.user}`).join('\n');
  let j; try { j = await aiChat('You are a music curator. In scene, name the subgenre, scene and language of the given song in a few words. Then in spotify list 25 songs, each as one string "Artist | Title", by at least 15 different artists that fans of this song also play: same subgenre, scene, era, energy and language. Most must be by other artists, at most 2 by the same artist. Never list the given song itself. If you do not know the song, go by its artist and scene. Only real songs that exist on Spotify, with the exact title and main artist. From the numbered SoundCloud list pick up to 8 that fit (can be none).',
      `Song: ${item.title} — ${item.user}\n\nSoundCloud list:\n${list || '(empty)'}`, 'similar',
      { type: 'object', additionalProperties: false, properties: { scene: { type: 'string' }, spotify: { type: 'array', minItems: 25, items: { type: 'string' } }, soundcloud: { type: 'array', items: { type: 'integer' } } }, required: ['scene', 'spotify', 'soundcloud'] });
  } catch (e) { return toast('AI: ' + e.message, 'err'); }
  const used = new Set([songKey(item.title, item.user.split(', ')[0])]), sps = []; let err;
  const want = j.spotify.map(s => String(s).split('|').map(x => x.trim())).filter(([a, t]) => a && t).slice(0, 25);
  for (let i = 0; i < want.length; i += 5) sps.push(...(await Promise.all(want.slice(i, i + 5).map(([a, t]) => findSimilar(t, a, used).catch(e => { err = e; })))).filter(Boolean).map(spItem));
  const scs = [...new Set(j.soundcloud)].map(i => sc[i]).filter(Boolean).slice(0, 8), items = [item];
  if (!sps.length && !scs.length) return toast(err?.message || T('No songs found.'), 'err'); // stari popis ostaje
  while (sps.length || scs.length) { items.push(...sps.splice(0, 2)); if (scs.length) items.push(scs.shift()); }
  let m = mixGet('similar'); if (!m) { m = { id: 'similar', name: '', items: [] }; mixes.unshift(m); }
  m.name = T('Like {0}', item.title); m.items = items; mixSave(); show('mix:similar', document.querySelector('[data-pl="mix:similar"]'));
}

// ---- Dijeljenje: slika 1080x1350 s coverom, naslovom i trenutnim stihom.
const loadImg = src => new Promise(ok => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function wrap(g, text, x, y, maxW, lh, maxLines) { const w = text.split(' '); let line = '', n = 0; for (const word of w) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y + n * lh); line = word; if (++n >= maxLines - 1) { line = w.slice(w.indexOf(word)).join(' '); break; } } else line = t; } let L = line; while (g.measureText(L).width > maxW && L.length > 3) L = L.slice(0, -2); g.fillText(L === line ? L : L + '…', x, y + n * lh); return n + 1; }
const pal = () => { const s = getComputedStyle(document.documentElement); return ['--main', '--accent', '--light', '--dark'].map(v => s.getPropertyValue(v).trim()); };
async function shareCard() {
  const n = nowItem(); if (!n) return toast(T('Nothing playing'));
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), [main, accent, light, dark] = pal(), im = await loadImg(proxied(n.art));
  g.fillStyle = dark; g.fillRect(0, 0, 1080, 1350);
  if (im) { g.filter = 'blur(60px) saturate(1.3)'; g.globalAlpha = .55; g.drawImage(im, -200, -200, 1480, 1480); g.filter = 'none'; g.globalAlpha = 1; }
  const gr = g.createLinearGradient(0, 0, 0, 1350); gr.addColorStop(0, 'rgba(0,0,0,.1)'); gr.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 60; g.shadowOffsetY = 20; rr(g, 190, 120, 700, 700, 36); g.fillStyle = main; g.fill(); g.restore();
  if (im) { g.save(); rr(g, 190, 120, 700, 700, 36); g.clip(); g.drawImage(im, 190, 120, 700, 700); g.restore(); }
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '500 64px "Iowan Old Style","Palatino Linotype",Georgia,serif'; const tl = wrap(g, n.title, 540, 930, 900, 72, 2);
  g.font = '500 34px Inter,system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(n.artist, 540, 930 + tl * 72 + 6);
  const line = n.src === 'sp' && lyr?.id === n.key ? [...(lyr.lines || [])].reverse().find(l => l.ms <= n.pos)?.txt : '';
  if (line && line !== '♪') { g.font = 'italic 40px "Iowan Old Style",Georgia,serif'; g.fillStyle = light || '#fff'; wrap(g, '“' + line + '”', 540, 1110, 880, 50, 2); }
  g.font = '700 22px Inter,system-ui,sans-serif'; g.fillStyle = accent; g.fillText('● N I G H T W A V E', 540, 1290);
  showImage(c, `nightwave-${n.title.replace(/[^\w-]+/g, '-').slice(0, 40)}.png`);
}
function showImage(c, name) {
  const url = c.toDataURL('image/png'); let d = $('#imgv'); if (!d) { d = document.createElement('div'); d.id = 'imgv'; document.body.append(d); d.onclick = e => { if (e.target === d || e.target.closest('.ix')) d.classList.remove('on'); }; }
  d.innerHTML = `<div class="ibox"><img src="${url}" alt=""><div class="row"><a class="primary" download="${esc(name)}" href="${url}">⬇ ${T('Save image')}</a><button class="ghost icp">${T('Copy')}</button><button class="ghost ix">${T('Close')}</button></div></div>`;
  d.querySelector('.icp').onclick = () => c.toBlob(b => navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(() => toast(T('Copied ✓')), e => toast(e.message, 'err')));
  d.classList.add('on');
}

// ---- Wrapped: kartica za story (1080x1920) iz lokalne statistike za mjesec.
function wrappedCard(back = 0) {
  const d = new Date(), m0 = new Date(d.getFullYear(), d.getMonth() - back, 1), m1 = new Date(d.getFullYear(), d.getMonth() - back + 1, 1);
  const ps = ST.plays.filter(p => p.t >= +m0 && p.t < +m1), secs = Object.entries(ST.days).filter(([k]) => k >= day(m0) && k < day(m1)).reduce((a, [, s]) => a + s, 0);
  if (!ps.length) return toast(T('No listening saved for that month yet.'), 'err');
  const cnt = (arr, key) => Object.entries(arr.reduce((o, p) => (o[key(p)] = (o[key(p)] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1]);
  const arts = cnt(ps, p => p.artist || '—'), songs = cnt(ps, p => p.src + '|' + p.id).slice(0, 5).map(([k, n]) => [ps.findLast(p => p.src + '|' + p.id === k), n]), scTop = cnt(ps.filter(p => p.src === 'sc'), p => p.id)[0];
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d'), [main, accent, light, dark] = pal();
  g.fillStyle = dark; g.fillRect(0, 0, 1080, 1920);
  for (let i = 0; i < 5; i++) { const x = Math.random() * 1080, y = Math.random() * 1920, r = 300 + Math.random() * 500, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, i % 2 ? main : accent); gr.addColorStop(1, 'transparent'); g.globalAlpha = .22; g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920); }
  g.globalAlpha = 1; for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .7})`; const z = Math.random() < .9 ? 2 : 4; g.fillRect(Math.random() * 1080, Math.random() * 1920, z, z); }
  const mon = m0.toLocaleDateString(L === 'hr' ? 'hr-HR' : 'en-GB', { month: 'long', year: 'numeric' });
  g.fillStyle = accent; g.font = '700 30px Inter,system-ui,sans-serif'; g.fillText('N I G H T W A V E   W R A P P E D', 80, 150);
  g.fillStyle = '#fff'; g.font = '500 92px "Iowan Old Style","Palatino Linotype",Georgia,serif'; g.fillText(mon.charAt(0).toUpperCase() + mon.slice(1), 80, 270);
  g.font = '800 230px Inter,system-ui,sans-serif'; g.fillStyle = light || '#fff'; const h = secs / 3600; g.fillText(h >= 1 ? h.toFixed(h < 10 ? 1 : 0) : Math.round(secs / 60), 80, 540);
  g.font = '500 44px Inter,system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(h >= 1 ? T('hours of music') : T('minutes of music'), 86, 610);
  g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '600 30px Inter,system-ui,sans-serif'; g.fillText(T('TOP ARTIST').toUpperCase(), 80, 760);
  g.fillStyle = '#fff'; g.font = '500 96px "Iowan Old Style",Georgia,serif'; wrap(g, arts[0][0], 80, 870, 920, 100, 2);
  g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '600 30px Inter,system-ui,sans-serif'; g.fillText(T('TOP SONGS').toUpperCase(), 80, 1110);
  songs.forEach(([p, n], i) => { const y = 1190 + i * 92; g.fillStyle = accent; g.font = '800 48px Inter,system-ui,sans-serif'; g.fillText(i + 1, 80, y); g.fillStyle = '#fff'; g.font = '600 42px Inter,system-ui,sans-serif'; wrap(g, p.title, 150, y, 760, 46, 1); g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '500 30px Inter,system-ui,sans-serif'; g.fillText(`${n}×`, 940, y); });
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '500 34px Inter,system-ui,sans-serif';
  g.fillText(`${ps.length} ${T('songs')} · ${new Set(ps.map(p => p.artist)).size} ${T('artists')} · ${ps.filter(p => p.src === 'sc').length} ${T('from SoundCloud')}`, 80, 1720);
  if (scTop) { const p = ps.findLast(x => x.id === scTop[0]); g.fillStyle = '#ff7a1a'; g.fillText('☁ ' + T('Top SoundCloud') + ': ', 80, 1790); g.fillStyle = '#fff'; wrap(g, p.title, 80 + g.measureText('☁ ' + T('Top SoundCloud') + ': ').width, 1790, 600, 40, 1); }
  showImage(c, `nightwave-wrapped-${day(m0).slice(0, 7)}.png`);
}
// Prvi put u novom mjesecu sam ponudi prošlomjesečni Wrapped.
setTimeout(() => { const k = day().slice(0, 7), prev = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1); if (cfg.wrappedSeen !== k && ST.plays.some(p => p.t >= +prev && p.t < +new Date(prev.getFullYear(), prev.getMonth() + 1, 1))) { cfg.wrappedSeen = k; localStorage.nw_cfg = JSON.stringify(cfg); wrappedCard(1); } }, 6000);

// ---- Sleep timer: na kraju se glasnoća 20 s polako spusti, pa pauza i vrati glasnoću.
let sleepT = null, sleepEnd = 0;
function sleepSet(min) {
  clearTimeout(sleepT); sleepT = null; sleepEnd = 0; if (min === 0) return toast(T('Sleep timer off'));
  const ms = min === 'end' ? Math.max(1000, (nowItem()?.dur || 0) - (nowItem()?.pos || 0) - 20000) : min * 60000;
  sleepEnd = Date.now() + ms + 20000; sleepT = setTimeout(sleepFade, ms); toast(min === 'end' ? T('Stopping after this song ☾') : T('Stopping in {0} min ☾', min));
}
function sleepFade() {
  const v0 = +$('#vol').value; let k = 0;
  const iv = setInterval(() => { const v = v0 * (1 - ++k / 40); putVol(v);
    if (k >= 40) { clearInterval(iv); player?.pause(); SCP.w?.pause(); setTimeout(() => putVol(v0), 800); sleepT = null; sleepEnd = 0; } }, 500);
}

// ---- "⋯" izbornik u traci
$('#moreBtn').onclick = e => {
  e.stopPropagation(); const n = nowItem(), r = e.currentTarget.getBoundingClientRect(), left = sleepEnd ? Math.max(1, Math.round((sleepEnd - Date.now()) / 60000)) : 0;
  menu(r.left - 200, r.top - 290, [
    ...(n ? [{ t: '✦  ' + T('Similar songs'), f: () => similarMix(asItem(n)) }, { t: '🏷  ' + T('Tag…'), f: () => tagItem(asItem(n)) }, { t: '⤴  ' + T('Share as image'), f: shareCard }] : []),
    { t: '⛶  ' + T('Fullscreen') + '  (F)', f: fsOpen },
    { t: '☾  ' + T('Sleep timer') + (left ? ` · ${left} min` : '') + ' ›', keep: true, f: () => menu(r.left - 200, r.top - 300, [{ h: T('Sleep timer') }, ...[15, 30, 45, 60].map(m => ({ t: `${m} min`, f: () => sleepSet(m) })), { t: T('End of this song'), f: () => sleepSet('end') }, ...(left ? [{ t: T('Turn off'), f: () => sleepSet(0) }] : [])]) },
    { t: '🎁  ' + T('My Wrapped (this month)'), f: () => wrappedCard(0) }]);
};
Object.assign(HR, { 'Tag…': 'Označi…', 'Tags (comma separated)': 'Tagovi (odvoji zarezom)', 'Tagged: {0}': 'Označeno: {0}', 'Similar songs': 'Slične pjesme', 'Finding similar songs…': 'Tražim slične pjesme…', 'Like {0}': 'Kao {0}', 'Share as image': 'Podijeli kao sliku', 'Save image': 'Spremi sliku', 'Copy': 'Kopiraj', 'Close': 'Zatvori', 'Copied ✓': 'Kopirano ✓', 'Fullscreen': 'Preko cijelog ekrana', 'Sleep timer': 'Sleep timer', 'End of this song': 'Na kraju ove pjesme', 'Turn off': 'Isključi', 'Sleep timer off': 'Sleep timer isključen', 'Stopping after this song ☾': 'Staje nakon ove pjesme ☾', 'Stopping in {0} min ☾': 'Staje za {0} min ☾', 'My Wrapped (this month)': 'Moj Wrapped (ovaj mjesec)', 'No listening saved for that month yet.': 'Za taj mjesec još nema spremljenog slušanja.', 'hours of music': 'sati glazbe', 'minutes of music': 'minuta glazbe', 'TOP ARTIST': 'TOP IZVOĐAČ', 'TOP SONGS': 'TOP PJESME', 'songs': 'pjesama', 'artists': 'izvođača', 'from SoundCloud': 'sa SoundClouda', 'Top SoundCloud': 'Top SoundCloud', 'Visualizer (pulses to the beat)': 'Vizualizator (puls u ritmu)', 'SoundCloud loudness': 'Glasnoća SoundClouda', 'Wrapped': 'Wrapped' });

$('#xfade').oninput = () => { const n = $('#xfade').value; $('#xfadeV').textContent = +n ? n + ' s' : T('Off'); };
$('#scGain').oninput = e => { $('#scGainV').textContent = e.target.value + '%'; cfg.scGain = +e.target.value; SCP.w?.setVolume(scVol()); };

// ---------- 0.9.0: nova izdanja, playlista iz popisa/screenshota, mix po dobu dana ----------
// ---- Nova izdanja izvođača koje pratiš: provjera svakih 6 h, obavijest u Windowsima za svako novo.
const REL = JSON.parse(localStorage.nw_rel || '{"last":0,"seen":[],"items":[]}');
const relSave = () => localStorage.nw_rel = JSON.stringify(REL);
async function relCheck(manual) {
  if (!manual && Date.now() - REL.last < 6 * 36e5) return;
  REL.last = Date.now(); relSave();
  const get = manual ? sp : spBg, arts = []; let url = '/me/following?type=artist&limit=50';
  while (url && arts.length < 300) { const j = (await get(url).catch(() => null))?.artists; if (!j) break; arts.push(...j.items); url = j.next && j.next.replace('https://api.spotify.com/v1', ''); }
  // shortcut: samo izvođači koje pratiš + tvoji top izvođači (max ~120 zahtjeva); ako ih pratiš 300+, uzme prvih 300.
  const top = (await sp('/me/top/artists?limit=50&time_range=medium_term').catch(() => null))?.items || [];
  const ids = [...new Set([...arts, ...top].map(a => a.id))], since = day(new Date(Date.now() - 21 * 864e5)), firstRun = !REL.seen.length, fresh = [];
  for (let i = 0; i < ids.length; i += 4) {
    const rs = await Promise.all(ids.slice(i, i + 4).map(id => get(`/artists/${id}/albums?include_groups=album,single&limit=5`).then(r => r.items, () => [])));
    for (const a of rs.flat()) if (a && a.release_date >= since && !REL.seen.includes(a.id) && !fresh.some(x => x.id === a.id)) fresh.push(a);
  }
  for (const a of fresh) { REL.seen.push(a.id); REL.items.unshift({ id: a.id, name: a.name, artist: a.artists.map(x => x.name).join(', '), img: a.images?.[0]?.url || '', date: a.release_date, type: a.album_type, fresh: true }); }
  REL.items.sort((a, b) => b.date.localeCompare(a.date)); REL.items = REL.items.slice(0, 60); REL.seen = REL.seen.slice(-2000); relSave();
  if (fresh.length && !firstRun) relNotify(fresh);
  if (manual || fresh.length) { if (view === 'home') show('home', null); if (view === 'new') newView(); }
  if (manual) toast(fresh.length ? T('{0} new releases', fresh.length) : T('Nothing new yet.'));
}
async function relNotify(list) {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') await Notification.requestPermission();
  if (Notification.permission !== 'granted') return toast('🆕 ' + list.slice(0, 2).map(a => a.artists[0].name + ' – ' + a.name).join(', '));
  for (const a of list.slice(0, 5)) {
    const n = new Notification(a.artists.map(x => x.name).join(', '), { body: (a.album_type === 'single' ? T('New single') : T('New album')) + ': ' + a.name, icon: a.images?.[1]?.url || a.images?.[0]?.url || '/icon-192.png', tag: a.id });
    n.onclick = () => { focus(); show('album:' + a.id, null); n.close(); };
  }
  if (list.length > 5) new Notification('Nightwave', { body: T('{0} new releases', list.length), icon: '/icon-192.png' });
}
function newView() {
  $('#title').innerHTML = ''; $('#over').textContent = '';
  const grp = (t, l) => l.length ? `<div class="sh">${t} <span class="muted s">${l.length}</span></div><div class="dgrid">${l.map(r => card(r.img, r.name, `${r.artist} · ${r.date}`, 'album:' + r.id)).join('')}</div>` : '';
  $('#list').innerHTML = `<div class="disco nrel"><div class="kind">${T('From artists you follow')}</div><h1>${italic(T('New releases'))}</h1>
    <p class="muted s">${T('Checked every 6 hours. You get a Windows notification for each new release.')} <button class="ghost small" id="relBtn">${T('Check now')}</button></p>
    ${REL.items.length ? grp(T('Albums'), REL.items.filter(r => r.type === 'album')) + grp(T('Singles & EPs'), REL.items.filter(r => r.type !== 'album')) : `<p class="muted">${T('Nothing yet. Checking…')}</p>`}</div>`;
  $('#relBtn').onclick = () => { toast(T('Checking…')); relCheck(true); };
  if (REL.items.some(r => r.fresh)) { REL.items.forEach(r => r.fresh = false); relSave(); }
}
setTimeout(() => relCheck(), 15000); setInterval(() => relCheck(), 30 * 6e4);

// ---- Playlista iz bilo čega: zalijepljen popis, tekst s TikToka ili screenshot (Ctrl+V slike).
let impImg = null;
function impView() {
  $('#title').innerHTML = ''; $('#over').textContent = ''; impImg = null;
  $('#list').innerHTML = `<div class="stv impv"><div class="kind">AI</div><h1>${italic(T('Playlist from a list'))}</h1>
    <p class="muted">${T('Paste a list of songs, a TikTok caption, a tracklist… or paste/drop a screenshot (Ctrl+V). AI finds the songs on Spotify and in your SoundCloud likes.')}</p>
    <textarea id="impTxt" rows="9" placeholder="1. Frank Ocean – Pink + White&#10;2. …"></textarea>
    <div id="impPrev" class="hidden"><img alt=""><button class="ghost small" id="impX">✕</button></div>
    <div class="row"><input id="impName" placeholder="${esc(T('Name (optional)'))}"><button class="primary" id="impGo">✦ ${T('Make playlist')}</button></div></div>`;
  const setImg = f => { if (!f?.type?.startsWith('image/')) return false; const r = new FileReader(); r.onload = () => { impImg = r.result; $('#impPrev img').src = impImg; $('#impPrev').classList.remove('hidden'); }; r.readAsDataURL(f); return true; };
  $('#impTxt').onpaste = e => { const f = [...e.clipboardData.items].find(i => i.type.startsWith('image/'))?.getAsFile(); if (f) { e.preventDefault(); setImg(f); } };
  $('#list .impv').ondragover = e => e.preventDefault(); $('#list .impv').ondrop = e => { e.preventDefault(); setImg(e.dataTransfer.files[0]); };
  $('#impX').onclick = () => { impImg = null; $('#impPrev').classList.add('hidden'); };
  $('#impGo').onclick = () => impMake($('#impTxt').value.trim(), $('#impName').value.trim());
}
async function impMake(text, name) {
  if (!text && !impImg) return toast(T('Paste a list or a screenshot first.'), 'err');
  const b = $('#impGo'); b.disabled = true; b.textContent = T('Reading…');
  const sc = scAll().slice(0, 300), user = [{ type: 'text', text: (text || '(see image)') + `\n\nSoundCloud likes (numbered):\n${sc.map((x, i) => `${i}: ${x.title} — ${x.user}`).join('\n') || '(none)'}` }, ...(impImg ? [{ type: 'image_url', image_url: { url: impImg } }] : [])];
  let j; try { j = await aiChat('Extract every song mentioned in the text or image (tracklists, captions, screenshots of playlists or charts), in order. Fix obvious typos. Do not invent songs that are not there. If a song is in the numbered SoundCloud list, also give its number, else -1. Suggest a short playlist name.', user, 'songs',
      { type: 'object', additionalProperties: false, properties: { name: { type: 'string' }, songs: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { title: { type: 'string' }, artist: { type: 'string' }, sc: { type: 'integer' } }, required: ['title', 'artist', 'sc'] } } }, required: ['name', 'songs'] });
  } catch (e) { b.disabled = false; b.textContent = '✦ ' + T('Make playlist'); return toast('AI: ' + e.message, 'err'); }
  b.textContent = T('Finding {0} songs…', j.songs.length);
  const items = [], miss = [];
  for (let i = 0; i < j.songs.length; i += 5) {
    const got = await Promise.all(j.songs.slice(i, i + 5).map(async s => sc[s.sc] || (await sp('/search?' + new URLSearchParams({ q: `track:${s.title} artist:${s.artist}`, type: 'track', limit: 1 })).then(r => r.tracks?.items?.[0], () => null)
      || await sp('/search?' + new URLSearchParams({ q: `${s.title} ${s.artist}`, type: 'track', limit: 1 })).then(r => r.tracks?.items?.[0], () => null))));
    got.forEach((t, k) => t ? items.push(t.src ? t : spItem(t)) : miss.push(j.songs[i + k].title + ' — ' + j.songs[i + k].artist));
  }
  if (!items.length) { b.disabled = false; b.textContent = '✦ ' + T('Make playlist'); return toast(T('No songs found.'), 'err'); }
  const id = 'imp' + Date.now(); mixes.unshift({ id, name: name || j.name || T('Imported'), items }); mixSave();
  toast(T('{0} songs added', items.length) + (miss.length ? ' · ' + T('{0} not found', miss.length) : ' ✓')); if (miss.length) console.info('Not found:', miss);
  show('mix:' + id, document.querySelector(`[data-pl="mix:${id}"]`));
}

// ---- AI playlista po opisu (vlasnik): kažeš kakve pjesme i od kojih izvođača, biraš izvor; Spotify je glavni
function aiMixView() {
  $('#title').innerHTML = ''; $('#over').textContent = '';
  const src = localStorage.nw_aisrc || 'sp';
  $('#list').innerHTML = `<div class="stv aimv"><div class="kind">AI</div><h1>${italic(T('AI playlist'))}</h1>
    <p class="muted">${T('Describe the playlist: mood, artists, tempo, era. AI picks songs that fit your taste.')}</p>
    <textarea id="aimTxt" rows="5" placeholder="${esc(T('e.g. dark slowed phonk for night drives, like Kordhell and DVRST, no remixes'))}"></textarea>
    <div class="seg" id="aimSrc">${[['sp', 'Spotify'], ['both', 'Spotify + SoundCloud'], ['sc', 'SoundCloud']].map(([v, l]) => `<button data-v="${v}" class="${v === src ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="seg" id="aimN">${[15, 30, 50].map(n => `<button data-v="${n}" class="${n === 30 ? 'on' : ''}">${n}</button>`).join('')}</div>
    <button class="primary" id="aimGo">✦ ${T('Make playlist')}</button></div>`;
  for (const id of ['#aimSrc', '#aimN']) $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); if (id === '#aimSrc') localStorage.nw_aisrc = b.dataset.v; };
  $('#aimGo').onclick = () => aiMixMake($('#aimTxt').value.trim(), $('#aimSrc .on').dataset.v, +$('#aimN .on').dataset.v);
}
async function aiMixMake(want, src, n) {
  if (!want) return toast(T('Describe the playlist first.'), 'err');
  const b = $('#aimGo'), reset = () => { b.disabled = false; b.textContent = '✦ ' + T('Make playlist'); };
  b.disabled = true; b.textContent = T('AI is thinking… (up to a minute)');
  const sc = src === 'sp' ? [] : scAll().slice(0, 400);
  const [ta, tt] = await Promise.all([sp('/me/top/artists?limit=30&time_range=medium_term').catch(() => null), sp('/me/top/tracks?limit=30&time_range=short_term').catch(() => null)]);
  const taste = `Artists I listen to most: ${(ta?.items || []).map(a => a.name).join(', ') || '?'}\nSongs I play a lot now: ${(tt?.items || []).map(t => t.name + ' — ' + t.artists[0]?.name).join('; ') || '?'}`;
  const scText = sc.length ? `\n\nMy SoundCloud songs (numbered):\n${sc.map((x, i) => `${i}: ${x.title} — ${x.user}`).join('\n')}` : '';
  const rule = src === 'sc' ? `Pick only from my numbered SoundCloud list (give its number in sc).` : src === 'both' ? `Mostly real Spotify songs; also include fitting songs from my numbered SoundCloud list (give the number in sc, else -1).` : `Only real songs that exist on Spotify; sc is always -1.`;
  let j; try { j = await aiChat(`You build music playlists for one listener. Make a playlist of about ${n} songs that matches the request exactly (mood, artists, tempo, era). Use the listener's taste below to choose the scene and sound; follow it closely. Only real, existing songs with the exact title and main artist. No AI-generated music, no patriotic or Croatian music unless asked, no generic filler. Don't repeat songs. ${rule} Give the playlist a short name in the request's language.`,
      `Request: ${want}\n\n${taste}${scText}`, 'ai_playlist',
      { type: 'object', additionalProperties: false, properties: { name: { type: 'string' }, songs: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { title: { type: 'string' }, artist: { type: 'string' }, sc: { type: 'integer' } }, required: ['title', 'artist', 'sc'] } } }, required: ['name', 'songs'] });
  } catch (e) { reset(); return toast('AI: ' + e.message, 'err'); }
  const songs = j.songs.slice(0, n + 5); b.textContent = T('Finding {0} songs…', songs.length);
  const items = [], seen = new Set();
  for (let i = 0; i < songs.length; i += 5) {
    const got = await Promise.all(songs.slice(i, i + 5).map(async s => sc[s.sc] || (src === 'sc' ? null : await sp('/search?' + new URLSearchParams({ q: `track:${s.title} artist:${s.artist}`, type: 'track', limit: 1 })).then(r => r.tracks?.items?.[0], () => null)
      || await sp('/search?' + new URLSearchParams({ q: `${s.title} ${s.artist}`, type: 'track', limit: 1 })).then(r => r.tracks?.items?.[0], () => null))));
    got.forEach(t => { if (!t) return; const it = t.src ? t : spItem(t), k = it.url || it.id; if (!seen.has(k)) { seen.add(k); items.push(it); } });
  }
  reset();
  if (!items.length) return toast(T('No songs found.'), 'err');
  const id = 'ai' + Date.now(); mixes.unshift({ id, name: j.name || T('AI playlist'), items }); mixSave();
  toast(T('{0} songs added', items.length) + ' ✓'); show('mix:' + id, document.querySelector(`[data-pl="mix:${id}"]`));
}
Object.assign(HR, { 'Spotify is busy, try again in {0} s.': 'Spotify je zauzet, probaj opet za {0} s.', 'Try again': 'Pokušaj opet', 'AI playlist': 'AI playlista', 'Describe the playlist: mood, artists, tempo, era. AI picks songs that fit your taste.': 'Opiši playlistu: raspoloženje, izvođače, tempo, razdoblje. AI bira pjesme po tvom ukusu.',
  'e.g. dark slowed phonk for night drives, like Kordhell and DVRST, no remixes': 'npr. mračni slowed phonk za noćnu vožnju, kao Kordhell i DVRST, bez remixa', 'Describe the playlist first.': 'Prvo opiši playlistu.',
  'AI is thinking… (up to a minute)': 'AI razmišlja… (do minute)', 'Your genres': 'Tvoji žanrovi' });

// ---- Mix po dobu dana iz tvojih lajkova (Spotify + SC). AI jednom ocijeni energiju pjesme 1–5, spremi se (nw_energy).
const EN = JSON.parse(localStorage.nw_energy || '{}');
function dayPart(h = new Date().getHours()) {
  return h >= 5 && h < 11 ? { ic: '☀', name: 'Morning mix', lo: 1, hi: 3 } : h >= 11 && h < 17 ? { ic: '🌤', name: 'Day mix', lo: 2, hi: 4 } : h >= 17 && h < 22 ? { ic: '🌆', name: 'Evening mix', lo: 3, hi: 5 } : { ic: '🌙', name: 'Night mix', lo: 1, hi: 2 };
}
async function likedLite() {
  if (likedMem) return likedMem.map(spItem);
  const c = JSON.parse(localStorage.nw_likedlite || 'null'); if (c && Date.now() - c.t < 864e5) return c.items;
  const first = await sp('/me/tracks?limit=50'), all = await allPages('/me/tracks', 50, first);
  const items = all.map(x => x.track).filter(t => t?.id).map(spItem); localStorage.nw_likedlite = JSON.stringify({ t: Date.now(), items }); return items;
}
const enKey = x => x.src === 'sc' ? x.url : x.id;
async function enRate(list) {
  const todo = list.filter(x => !EN[enKey(x)]);
  const batches = []; for (let i = 0; i < todo.length; i += 200) batches.push(todo.slice(i, i + 200));
  let done = 0;
  for (let i = 0; i < batches.length; i += 3) await Promise.all(batches.slice(i, i + 3).map(async bt => {
    try { const j = await aiChat('Rate the energy of each song from 1 (calm, sleepy, acoustic, sad) to 5 (very high energy, hype, club, loud). Use what you know about the song, else guess from artist and genre. Return one integer per line, same order, same count.',
        bt.map((x, k) => `${k}: ${x.title} — ${x.user}`).join('\n'), 'energy', { type: 'object', additionalProperties: false, properties: { e: { type: 'array', items: { type: 'integer' } } }, required: ['e'] });
      bt.forEach((x, k) => { const v = j.e[k]; if (v >= 1 && v <= 5) EN[enKey(x)] = v; }); } catch {}
    done += bt.length; localStorage.nw_energy = JSON.stringify(EN); if (todo.length > 200) toast(T('Getting to know your songs… {0}/{1}', Math.min(done, todo.length), todo.length));
  }));
}
async function dayMix() {
  const p = dayPart(); toast(T('Making your mix…'));
  let sp1 = []; try { sp1 = await likedLite(); } catch (e) { return toast(e.message, 'err'); }
  const sc1 = (mixGet('sclikes')?.items || scAll()).filter(x => x.src === 'sc');
  await enRate([...sp1, ...sc1]);
  const fit = x => { const e = EN[enKey(x)]; return e >= p.lo && e <= p.hi; };
  const a = shuffle(sp1.filter(fit)).slice(0, 34), c = shuffle(sc1.filter(fit)).slice(0, 16), items = [];
  while (a.length || c.length) { items.push(...a.splice(0, 2)); if (c.length) items.push(c.shift()); }
  if (!items.length) return toast(T('Nothing to mix yet.'), 'err');
  let m = mixGet('daymix'); if (!m) { m = { id: 'daymix', name: '', items: [] }; mixes.unshift(m); }
  m.name = p.ic + ' ' + T(p.name); m.items = items; mixSave(); show('mix:daymix', document.querySelector('[data-pl="mix:daymix"]'));
}
Object.assign(HR, { 'New releases': 'Nova izdanja', 'From artists you follow': 'Od izvođača koje pratiš', 'Checked every 6 hours. You get a Windows notification for each new release.': 'Provjerava se svakih 6 sati. Za svako novo izdanje dobiješ obavijest u Windowsima.', 'Check now': 'Provjeri sad', 'Nothing yet. Checking…': 'Još ništa. Provjeravam…', 'Checking…': 'Provjeravam…', '{0} new releases': '{0} novih izdanja', 'Nothing new yet.': 'Još nema ništa novo.', 'New single': 'Novi singl', 'New album': 'Novi album',
  'Playlist from a list': 'Playlista iz popisa', 'Paste a list of songs, a TikTok caption, a tracklist… or paste/drop a screenshot (Ctrl+V). AI finds the songs on Spotify and in your SoundCloud likes.': 'Zalijepi popis pjesama, opis s TikToka, tracklistu… ili zalijepi/povuci screenshot (Ctrl+V). AI nađe pjesme na Spotifyju i u tvojim SoundCloud lajkovima.', 'Name (optional)': 'Ime (nije obavezno)', 'Make playlist': 'Napravi playlistu', 'Reading…': 'Čitam…', 'Finding {0} songs…': 'Tražim {0} pjesama…', 'Paste a list or a screenshot first.': 'Prvo zalijepi popis ili screenshot.', 'No songs found.': 'Nisam našao nijednu pjesmu.', '{0} songs added': 'Dodano {0} pjesama', '{0} not found': '{0} nije nađeno', 'Imported': 'Uvezeno',
  'Morning mix': 'Jutarnji mix', 'Day mix': 'Dnevni mix', 'Evening mix': 'Večernji mix', 'Night mix': 'Noćni mix', 'Getting to know your songs… {0}/{1}': 'Upoznajem tvoje pjesme… {0}/{1}' });
Object.assign(HR, { 'Move up': 'Pomakni gore', 'Move down': 'Pomakni dolje', 'More': 'Više' });

// ---------- Android: SoundCloud u pozadini, zaključani ekran i widget (0.11.0) ----------
// Servis (PlayerService) treba naslov, cover i poziciju; šaljemo samo kad se nešto promijeni ili pozicija skoči.
function nwPush() {
  const A = window.NWAndroid; if (!A?.media) return;
  const t = (LK.rem || SCP.on || keepOn() || !spApp && !LK.away) && curTrack();
  if (!t) { if (nwPush.k !== 'off') { nwPush.k = 'off'; A.mediaOff(); } return; }
  // učitavanje iduće pjesme se računa kao sviranje, inače bi Android usred prijelaza uspavao mobitel
  const play = SCP.on ? SCP.playing || !!SCP.load : !curPaused(), pos = curPos(), now = Date.now();
  const sh = SCP.on || !state ? -1 : +!!state.shuffle, rp = rep(); // -1: SoundCloud nema shuffle ni repeat, pa se gumbi ne pokazuju
  const k = [t.id, t.name, play, Math.round(curDur() / 1000), sh, rp].join('|'), want = (nwPush.pos || 0) + (play ? now - nwPush.at : 0);
  if (k === nwPush.k && Math.abs(pos - want) < 2500) return;
  Object.assign(nwPush, { k, pos, at: now });
  A.media(t.name || '', t.artists.map(a => a.name).join(', '), t.album?.images?.[0]?.url || '', play, pos, curDur(), sh, rp);
}
setInterval(nwPush, 500);
// tipke sa zaključanog ekrana, slušalica i widgeta
window.nwCmd = (a, v) => {
  if (a === 'noisy') { if (LK.rem) return; a = 'pause'; } // iskopčane slušalice na mobitelu ne smiju zaustaviti PC
  if (['next', 'prev', 'shuffle', 'repeat'].includes(a)) return $('#' + a).click();
  if (!curTrack()) return $('#play').click();
  if (a === 'seek') return SCP.on ? SCP.w?.seekTo(v) : player?.seek(v);
  if (a === 'toggle') a = curPaused() ? 'play' : 'pause';
  SCP.on ? SCP.w?.[a]() : a === 'play' ? player?.resume() : player?.pause();
};
window.nwFg = on => { window.NWBG = !on; if (on) { player?.poll?.(); LK.said = false; CL.wake(); } else if (CL.t) cloudSync(); linkTick(); };

paintModes(); showLast(null); // donji player odmah pokaže zadnju pjesmu, bez čekanja Spotifyja

// ---------- PC ↔ mobitel (0.20.0) ----------
// Kao Spotify Connect, ali i za SoundCloud, Nightwave playliste i red. Nightwave.exe i APK drže izravnu vezu preko kućnog Wi-Fi-ja
// (desktop/link.go, Link.java), a ovdje se njome šalju poruke {k: vrsta}. Zvuk je uvijek na jednom uređaju (own). On šalje stanje (snap),
// a drugi (rem) ga prikazuje kroz isti `state` i umjesto playera ima linkP, koji naredbe šalje njemu.
// Bez te veze (mobitel izvan kuće ili app zatvoren) Spotify se i dalje vodi preko Spotifyjevog Web API-ja (LK.away, LK.far).
let linkLine = Promise.resolve();
function linkSend(k, d) {
  const m = JSON.stringify({ ...d, k });
  if (window.NWAndroid) return NWAndroid.linkSend?.(m);
  linkLine = linkLine.then(() => fetch('/link/send', { method: 'POST', body: m })).catch(() => {}); // jedna po jedna, da se redoslijed ne promijeni
}
function linkCmd(a, d) { LK.n++; LK.nAt = Date.now(); linkSend('cmd', { ...d, a, n: LK.n }); }
const linkHere = () => !LK.rem && (SCP.on ? !!(SCP.playing || SCP.load) : player === LK.local && !LK.away && !!state && !state.paused); // svira li baš ovaj uređaj
const linkIdle = () => window.NWBG && !LK.rem && !SCP.on && !keepOn() && (spApp || !state); // mobitel u pozadini, a Nightwave ne vodi sviranje: Android ga uspava
const linkVol = () => window.NWAndroid ? NWAndroid.vol?.() ?? 50 : +$('#vol').value;
const linkHi = re => linkSend('hi', { re, uid: me.id, name: LK.name, pc: !window.NWAndroid, sp: deviceId, own: LK.own || linkHere(), on: linkHere() });

// Nightwave na PC-u i preko Spotifyja mora ići istom krivuljom kao volGain, inače bi 100 % s mobitela bilo četiri puta glasnije od njegova klizača
const awayGain = x => LK.away?.name === 'Nightwave' ? .25 * x ** 3 : x;
const awayVol = () => { const p = LK.away?.volume_percent ?? 50; return LK.avol?.pct === p ? LK.avol.v : LK.away?.name === 'Nightwave' ? Math.min(100, Math.cbrt(p / 25) * 100) : p; };
function goLocal() { if (LK.rem || player === LK.local) return; LK.away = null; player = LK.local; state = null; lastNp = null; $('#vol').value = localStorage.nw_vol ?? 60; renderNow(); paintDev(); player.sync(); }
function goFar(dev) { LK.away = dev; if (spApp) return player.sync(); if (!LK.far) loadRemote(); player = LK.far; lastNp = null; $('#vol').value = awayVol(); paintDev(); player.sync(); }

// Zvuk je krenuo na drugom uređaju: utišaj se i postani daljinski
function linkEnter(sc) {
  if (LK.rem) return; const was = linkHere() && !SCP.on;
  UQ = []; RET = null; MIX.active = false; LK.shut = Date.now() + 3000;
  if (SCP.on) { SCP.w?.pause(); SCP.on = SCP.playing = SCP.load = false; }
  if (was) spApp ? sc && deviceId && sp('/me/player/pause?device_id=' + deviceId, { method: 'PUT' }).catch(() => {}) : LK.local.pause(); // ako tamo svira Spotify, ovaj je već sam stao
  Object.assign(LK, { rem: true, own: false, away: null, snap: null }); player = linkP; state = null; lastNp = null; syncHold(); paintDev();
}
function linkLeave() {
  if (!LK.rem) return; LK.rem = false; LK.snap = null; player = LK.local; state = null; lastNp = null; $('#vol').value = localStorage.nw_vol ?? 60;
  renderNow(); paintQ(true); paintDev(); player?.sync?.();
}

// ---- stanje onoga koji svira
const anyTrack = t => ({ ...slimT(t), sc: t.sc, url: t.url });
function linkPush() {
  const t = curTrack(); if (!t || !LK.ok) return; const q = upcoming(), pos = curPos(), paused = SCP.on ? !SCP.playing && !SCP.load : curPaused(), now = Date.now(); if (!linkPush.v || now - linkPush.vt > 900) { linkPush.v = linkVol(); linkPush.vt = now; }
  const s = { t: anyTrack(t), paused, dur: curDur() || t.duration_ms || 0, sh: !SCP.on && !!state?.shuffle, rp: rep(), q, nx: nextUp() || null, pv: prevUp() || null, vol: linkPush.v, n: LK.got };
  const sig = JSON.stringify(s), want = linkPush.p + (paused ? 0 : now - linkPush.t);
  if (sig === LK.sig && Math.abs(pos - want) < 1200 && now - linkPush.t < 10000) return;
  LK.sig = sig; linkPush.p = pos; linkPush.t = now; linkSend('snap', { ...s, pos });
}
function linkShow(s) {
  if (s.n < LK.n && Date.now() - LK.nAt < 3000) return; // stanje od prije naše zadnje naredbe
  LK.snap = s; state = { paused: s.paused, position: s.pos, duration: s.dur, shuffle: s.sh, repeat_mode: s.rp, context: { uri: '' }, at: Date.now(), track_window: { current_track: s.t, next_tracks: s.q.map(q => ({ ...asTrackAny(q.x) })) } };
  $('#vol').value = s.vol; if ($('#dvol')) $('#dvol').value = s.vol;
  renderNow(); paintNext(); paintQ(); paintDev();
}
const asTrackAny = x => x.src === 'sc' ? { id: 'sc:' + x.url, sc: true, url: x.url, name: x.title, duration_ms: x.dur || 0, artists: [{ name: x.user || '' }], album: { name: '', images: [{ url: scArt(x.art) }] } } : asTrack(x);

// ---- player koji samo šalje naredbe; ekran se mijenja odmah, ne čeka odgovor
const linkEmit = fix => { if (!state) return; state = { ...state, position: curPos(), at: Date.now(), ...fix }; renderNow(); };
const linkP = {
  pause() { linkEmit({ paused: true }); linkCmd('pause'); }, resume() { linkEmit({ paused: false }); linkCmd('play'); }, togglePlay() { state && !state.paused ? this.pause() : this.resume(); },
  seek(v) { linkEmit({ position: v }); linkCmd('seek', { v }); }, mode(m) { linkEmit(m); linkCmd('mode', { m }); },
  nextTrack() { const [t, ...l] = state?.track_window.next_tracks || []; if (t) linkEmit({ paused: false, position: 0, duration: t.duration_ms, track_window: { current_track: t, next_tracks: l } }); linkCmd('next'); },
  previousTrack() { linkCmd('prev'); }, peekPrev: () => null, context: () => null, more: () => state?.track_window.next_tracks || [],
  play(t, c, pos = 0) { linkEmit({ paused: false, position: pos, duration: t.duration_ms, track_window: { current_track: t, next_tracks: [] } }); linkCmd('track', { t: anyTrack(t), c, v: pos, q: cutQ(Q) }); },
  setVolume() {}, addListener() {}, disconnect() {},
};
// ---- naredbe s drugog uređaja
function linkMix(m, i, d, pos) { const own = mixGet(m.id), id = x => x?.uri || x?.url, same = own && own !== QMIX && own.items.length === m.items.length && id(own.items[i]) === id(m.items[i]);
  RET = null; if (!same) QMIX = { id: 'queue', items: m.items }; mixGo(same ? m.id : 'queue', i, d, pos); }
async function linkDo(m) {
  const at = f => { const q = upcoming().find(z => z.k === m.q), id = x => x.uri || x.url; if (q && id(q.x) === id(m.x)) f(q); }; // red se u međuvremenu mogao pomaknuti
  switch (m.a) {
    case 'next': return turn(1);
    case 'prev': return goPrev();
    case 'play': case 'pause': nwCmd(m.a); if (!SCP.on && state && m.a === (state.paused ? 'play' : 'pause')) { state = { ...state, position: curPos(), paused: !state.paused, at: Date.now() }; renderNow(); } return; // SDK javi tek za koju desetinku, a mobitel bi dotad treptao
    case 'seek': return nwCmd('seek', m.v);
    case 'vol': linkPush.v = m.v; linkPush.vt = Date.now(); return window.NWAndroid ? NWAndroid.setVol?.(Math.round(m.v)) : setVol(m.v);
    case 'mode': return setMode(m.m);
    case 'add': return addQ(m.x);
    case 'qplay': return at(() => qPlay(m.q));
    case 'qdrop': return at(q => qDrop(m.q, q.x));
    case 'uris': MIX.active = false; RET = null; return playUris(m.b);
    case 'mix': return linkMix(m.m, m.i, m.d);
    case 'sc': MIX.active = false; RET = null; SCP.ord = m.ord; return scPlay(m.url, m.info);
    case 'track': { MIX.active = false; RET = null; if (!await needDev()) return; if (SCP.on) scStop(); const old = Q; if (m.q) keepQ(m.q); startIn(m.t, m.c, m.v, old); }
  }
}

// ---- prebacivanje sviranja: cijela sesija (pjesma, mjesto, lista, red) ide na drugi uređaj
function linkSess() {
  const t = curTrack(); if (!t) return null;
  const s = { t: anyTrack(t), pos: curPos(), uq: UQ, q: cutQ(Q), c: Q?.ctx || player?.context?.() || null };
  if (RET) s.mix = { m: { items: [qItem(t), ...RET.list] }, i: 0 };
  else if (MIX.active) s.mix = { m: mixGet(MIX.id), i: MIX.i };
  else if (SCP.on) s.ord = scOrd()[0];
  return s;
}
const linkSay = t => linkSend('say', { t }); // poruka onome tko drži drugi uređaj
function linkGive() { const s = linkSess(); if (!s) return false; linkSend('sess', { s }); if (s.mix || SCP.on) nwCmd('pause'); return true; } // čisti Spotify prelazi sam, bez prekida
async function linkTake(s) {
  linkLeave(); goLocal(); RET = null; MIX.active = false; UQ = [];
  const sc = s.t.sc, dev = sc || (spApp ? await LK.local.ensure() : (await sdkUp, deviceId)); if (!dev) { linkSay(window.NWAndroid ? 'Spotify is not running on that phone.' : 'The player on your PC is not connected to Spotify yet. Try again in a few seconds.'); return window.NWAndroid || toast(T('Player is still connecting, try again in a second.')); }
  LK.away = null;
  if (s.mix) linkMix(s.mix.m, s.mix.i, 1, s.pos);
  else if (sc) { SCP.ord = s.ord; scPlay(s.t.url, { title: s.t.name, user: s.t.artists[0].name, art: s.t.album.images[0]?.url }, s.pos); }
  else {
    if (SCP.on) scStop(); keepQ(s.q);
    await sp('/me/player', { method: 'PUT', body: JSON.stringify({ device_ids: [dev], play: true }) }).catch(() => startIn(s.t, s.c, s.pos));
    [300, 900, 2000].forEach(ms => setTimeout(() => player.poll?.(), ms));
  }
  UQ = s.uq || []; paintNext(); paintQ(true); paintDev();
}

// ---- Nightwave playliste i SoundCloud pjesme: novija verzija svake playliste vrijedi na oba uređaja
const mixSig = m => JSON.stringify([m.name, m.items]), linkBase = new Map(mixes.map(m => [m.id, mixSig(m)]));
let linkDel = {}; try { linkDel = JSON.parse(localStorage.nw_del || '{}'); } catch {}
function linkStamp() {
  if (!linkBase) return; const ids = new Set(mixes.map(m => m.id)); let ch = false;
  for (const m of mixes) { const j = mixSig(m); if (linkBase.get(m.id) !== j) { m.u = Date.now(); linkBase.set(m.id, j); delete linkDel[m.id]; ch = true; } }
  for (const id of linkBase.keys()) if (!ids.has(id)) { linkDel[id] = Date.now(); linkBase.delete(id); ch = true; }
  if (!ch) return; cloudSoon(); localStorage.nw_del = JSON.stringify(linkDel); clearTimeout(linkStamp.t); linkStamp.t = setTimeout(linkLib, 1500);
}
const linkLib = () => LK.ok && linkSend('lib', { mixes, del: linkDel, sc: SCP.list });
const linkSc = () => LK.ok && linkSend('lib', { mixes: [], del: linkDel, sc: SCP.list });
function linkMerge(l) {
  const key = x => x?.uri || x?.url, act = MIX.active && mixes.find(m => m.id === MIX.id), cur = act ? key(act.items[MIX.i]) : null; let ch = false;
  for (const m of l.mixes) { if (linkDel[m.id] >= (m.u || 0)) continue; const o = mixes.find(x => x.id === m.id);
    if (!o) mixes.push(m); else if ((m.u || 0) > (o.u || 0) || !m.u && !o.u && m.items.length > o.items.length) Object.assign(o, m); else continue;
    linkBase.set(m.id, mixSig(m)); ch = true; }
  for (const [id, at] of Object.entries(l.del)) { const o = mixes.find(x => x.id === id); if (o && (o.u || 0) > at) continue; linkDel[id] = Math.max(at, linkDel[id] || 0); if (o) { mixes = mixes.filter(x => x !== o); linkBase.delete(id); ch = true; } }
  // SoundCloud: zadnje slušano prvo, a obrisano ostaje obrisano dok se ne pusti ponovno
  const by = new Map(); for (const x of [...SCP.list, ...l.sc]) if (x?.url && !(linkDel[x.url] >= (x.t || 0)) && !((by.get(x.url)?.t || 0) >= (x.t || 0) && by.has(x.url))) by.set(x.url, x);
  const list = [...by.values()].sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, 300), sc = list.map(x => x.url).join() !== SCP.list.map(x => x.url).join();
  try { if (sc) { SCP.list = list; scSave(); localStorage.nw_del = JSON.stringify(linkDel); } if (ch) { localStorage.nw_del = JSON.stringify(linkDel); mixSave(); } } catch { toast(T('Not enough space on this device.'), 'err'); }
  if (cur && act && key(act.items[MIX.i]) !== cur) { const k = act.items.findIndex(x => key(x) === cur); if (k >= 0) { MIX.start += k - MIX.i; MIX.i = k; } }
  if (ch && view.startsWith('mix:')) mixGet(view.slice(4)) ? mixView(view.slice(4)) : show('home', document.querySelector('[data-view=home]')); if (sc && view === 'sc') scView();
}

// ---- DistroKids: ključ, provjereni distributeri i spremljeni odgovori, da se ista pjesma ne provjerava dvaput (100 upita dnevno)
// Uređaj kaže što ima (dkl), drugi traži što mu fali po 50 odjednom (dkq), pa odgovori stižu u dkv.
let dkWant = [];
const linkDk = async () => { const have = await dkAll(); if (LK.ok) linkSend('dkl', { dist: distCache, have, en: EN, key: cfg.dkKey || '', at: cfg.dkAt || 0 }); };
const dkAsk = () => { const ks = dkWant.splice(0, 50); if (ks.length) linkSend('dkq', { ks }); };
async function linkDkRx(m) {
  if (m.k === 'dkq') { const l = await Promise.all(m.ks.filter(k => k.startsWith('dk/')).map(async k => ({ k, v: await disk.get(k) }))); return linkSend('dkv', { l: l.filter(x => x.v) }); }
  if (m.k === 'dkv') { const mine = await dkAll(); for (const { k, v } of m.l) if (k.startsWith('dk/') && v?.t > (mine[k] || 0)) await dkPut(k, v);
    const lic = m.l.filter(x => x.k.startsWith('dk/api/track/licensor-metadata/')); if (lic.length) distSet(Object.fromEntries(lic.map(({ k, v }) => [k.split('/').pop(), { n: distName(v.j), t: v.t }])));
    return dkAsk(); }
  dkMerge(m); dkWant = dkMiss(m.have, await dkAll()); dkAsk();
}
function dkMerge(m) {
  distSet(m.dist); for (const k in m.en) EN[k] ||= m.en[k]; try { localStorage.nw_energy = JSON.stringify(EN); } catch {}
  if (m.at > (cfg.dkAt || 0) || !m.at && !cfg.dkAt && !cfg.dkKey && m.key) { cfg.dkKey = m.key; cfg.dkAt = m.at; localStorage.nw_cfg = JSON.stringify(cfg); }
}
// ključevi odgovora koji su u a noviji nego u b i još vrijede
const dkMiss = (a, b) => Object.keys(a).filter(k => a[k] > (b[k] || 0) && Date.now() - a[k] < (k.includes('stream-stats') ? .8 : 30) * 864e5);

// ---- isto to preko clouda (0.28.0), kad drugi uređaj nije upaljen ili nije na istom Wi-Fiju
// Lokalni server (exe, APK) prosljeđuje /cloud na Netlify i doda token; server je u cloud/. U cloudu je jedan zajednički zapis (lib) i odgovori DistroKidsa posebno.
// Uređaj prvo preuzme i spoji, a šalje samo ako je on nešto promijenio. etag čuva da jedan uređaj ne prebriše drugoga.
const CL = { busy: false, off: false, t: 0, at: 0 };
const cloudSort = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
const cloudLib = have => cloudSort({ mixes: [...mixes].sort((a, b) => a.id < b.id ? -1 : 1), del: linkDel, sc: SCP.list.slice(0, 300), dist: distCache, en: EN, key: cfg.dkKey || '', at: cfg.dkAt || 0, have });
const cloudSig = async s => String(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
function cloudSoon(ms = 2000) { clearTimeout(CL.t); CL.t = setTimeout(cloudSync, ms); }
async function cloudPost(b) {
  const r = await fetch('/cloud', { method: 'POST', body: JSON.stringify({ uid: me.id, ...b }) });
  if (r.status === 404 || r.status === 405) CL.off = true; // web verzija nema lokalni server
  if (r.status !== 409 && !r.ok) throw new Error('cloud ' + r.status); return r.status === 409 ? null : r.json();
}
async function cloudSync() {
  clearTimeout(CL.t); CL.t = 0; if (CL.off || !me) return; if (CL.busy) return cloudSoon(); CL.busy = true; CL.at = Date.now();
  try {
    let st = JSON.parse(localStorage.nw_cloud || '{}'); if (st.uid !== me.id) st = { uid: me.id };
    for (let i = 0; i < 4; i++) {
      const was = cloudLib(), dirty = await cloudSig(was) !== st.sig, mine = await dkAll(), r = await cloudPost({ etag: dirty ? '' : st.etag });
      if (!r || cloudLib() !== was) continue; // nešto se promijenilo dok smo čekali
      const lib = r.lib; if (lib) { linkMerge(lib); dkMerge(lib); }
      const now = cloudLib(), had = lib?.have || {};
      if (lib) for (let ks = dkMiss(had, mine); ks.length;) await linkDkRx({ k: 'dkv', ...await cloudPost({ ks: ks.splice(0, 50) }) });
      if (dirty) {
        const add = dkMiss(mine, had), have = Object.fromEntries(Object.entries({ ...had, ...Object.fromEntries(add.map(k => [k, mine[k]])) }).filter(([, t]) => Date.now() - t < 30 * 864e5));
        for (let j = 0; j < add.length; j += 50) await cloudPost({ put: (await Promise.all(add.slice(j, j + 50).map(async k => ({ k, v: await disk.get(k) })))).filter(x => x.v) });
        const up = { ...JSON.parse(now), have };
        if (!lib || cloudSort(up) !== cloudSort(lib)) { const w = await cloudPost({ lib: up, etag: r.etag || '' }); if (!w) continue; r.etag = w.etag; }
      }
      localStorage.nw_cloud = JSON.stringify({ uid: me.id, etag: r.etag, sig: await cloudSig(now) }); break;
    }
  } catch (e) { console.info('cloud:', e.message); } // bez interneta: pokuša opet za 5 min ili kad se app otvori
  CL.busy = false;
}
{ const wake = () => !document.hidden && !window.NWBG && Date.now() - CL.at > 30000 && cloudSync();
  setInterval(wake, 3e5); addEventListener('focus', wake); document.addEventListener('visibilitychange', wake); CL.wake = wake;
  const first = setInterval(() => { if (me) { clearInterval(first); cloudSync(); } }, 1000); }

// ---- poruke
window.nwLinkUp = on => { LK.sock = on; LK.said = false; LK.other = ''; if (!on) { LK.ok = false; linkLeave(); } paintDev(); linkTick(); };
window.nwLinkRx = async m => {
  if (m.k === 'hi') { if (!me) return; LK.other = m.uid === me.id ? '' : m.name; if (LK.other) return; // drugi Spotify račun u istoj mreži nije naš uređaj, ali izbornik to mora reći
    LK.peer = { name: m.name, pc: m.pc, sp: m.sp }; const was = LK.ok; LK.ok = true; LK.sig = ''; if (!m.re) linkHi(true);
    if (m.own && !((LK.own || linkHere()) && (linkHere() || !m.on))) linkEnter(); else if (!m.own) linkLeave();
    if (!was || !m.re) { linkLib(); linkDk(); } paintDev(); return linkTick(); }
  if (!LK.ok) return;
  if (m.k === 'bg') { LK.ok = false; linkLeave(); return paintDev(); }
  if (m.k === 'take') return linkEnter(m.sc);
  if (m.k === 'free') return linkLeave();
  if (m.k === 'snap') { if (!LK.rem && !LK.own && !linkHere()) linkEnter(); return LK.rem && linkShow(m); }
  if (m.k === 'cmd' && !LK.rem) { try { await linkDo(m); } finally { LK.got = m.n; linkTick(); } return; }
  if (m.k === 'give') return linkGive() || linkSay('Nothing is playing. Start a song first.');
  if (m.k === 'say') { clearTimeout(pickDev.t); return toast(T(m.t), 'err'); }
  if (m.k === 'sess') return linkTake(m.s);
  if (m.k === 'lib') return linkMerge(m);
  if (/^dk[lqv]$/.test(m.k)) return linkDkRx(m);
};
function linkTick() {
  if (LK.sock && !LK.ok && LK.said && Date.now() - LK.saidAt > 5000) LK.said = false; // javljanje se zna izgubiti dok se druga stranica još učitava
  if (LK.sock && me && !LK.said && !linkIdle()) { LK.said = true; LK.saidAt = Date.now(); LK.sp = deviceId; linkHi(false); }
  if (LK.ok && LK.sp !== deviceId) { LK.sp = deviceId; linkHi(true); }
  if (LK.ok && linkIdle()) { linkSend('bg'); LK.ok = false; }
  if (LK.rem) return;
  if (linkHere()) { LK.lost = 0; LK.heard = Date.now(); if (!LK.own) { LK.own = true; LK.sig = ''; if (LK.ok) linkSend('take', { sc: SCP.on }); paintDev(); } }
  else if (LK.own && (!curTrack() || !SCP.on && LK.away || Date.now() - LK.heard > 6e5) && ++LK.lost > 3) { LK.own = false; if (LK.ok) linkSend('free'); } // zvuk je otišao drugamo ili je pauza dulja od 10 min
  if (LK.own && LK.ok) linkPush();
}
setInterval(linkTick, 300);
if (window.NWAndroid) { LK.name = NWAndroid.name?.() || NWAndroid.model(); if (NWAndroid.linkUp?.()) nwLinkUp(true); }
else {
  const es = new EventSource('/link/events');
  es.onmessage = e => { const m = JSON.parse(e.data); if (m.name) LK.name = m.name; if ('up' in m) nwLinkUp(m.up); if (m.rx) nwLinkRx(m.rx); if (m.web) webDo(m.web); };
  es.onerror = () => LK.sock && nwLinkUp(false);
}
{ // Spotify svira na drugom uređaju, a Nightwave na njemu nije otvoren: pokaži to i vodi preko Spotifyja
  setInterval(async () => {
    if (spApp || !deviceId || window.NWBG || document.hidden || !tok || !LK.local || LK.rem || LK.own || SCP.on || player !== LK.local || state) return;
    const j = await sp('/me/player').catch(() => null); if (j?.is_playing && j.device?.id && j.device.id !== deviceId && !LK.rem && !state && !SCP.on && player === LK.local) goFar(j.device);
  }, 5000);
}

// ---- izbor uređaja
const DEVI = { pc: '<svg viewBox="0 0 24 24"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-6v2h3v2H7v-2h3v-2H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2v8h14V7z"/></svg>', ph: '<svg viewBox="0 0 24 24"><path d="M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 3v12h8V5zm4 13.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>' };
const devName = d => d.name === 'Nightwave' ? T('Nightwave on PC') : d.name;
function paintDev() {
  const o = LK.rem ? LK.peer : LK.away && { name: devName(LK.away), pc: LK.away.type !== 'Smartphone' && LK.away.name !== 'Nightwave Mobile' }, k = JSON.stringify([o, LK.ok]); if (k === paintDev.k) return; paintDev.k = k;
  document.body.classList.toggle('remote', !!o); $('#npDev').textContent = o ? T('Playing on {0}', o.name) : '';
  $('#npvDev').innerHTML = (o ? DEVI[o.pc ? 'pc' : 'ph'] : $('#devBtn').innerHTML) + `<span>${esc(o ? o.name : T('Devices'))}</span>`; $('#devBtn').classList.toggle('on', !!o || LK.ok);
  window.NWAndroid?.remoteVol?.(!!o);
}
let devL = [];
const devRows = () => [{ d: 'me', on: !LK.rem && !LK.away, pc: !window.NWAndroid, name: T('This device') }, ...LK.ok ? [{ d: 'peer', on: LK.rem, pc: LK.peer.pc, name: LK.peer.name }] : [],
  ...devL.filter(d => d.id && d.id !== deviceId && !(LK.ok && (d.id === LK.peer.sp || LK.peer.pc && d.name === 'Nightwave'))).map(d => ({ d, on: LK.away?.id === d.id, pc: d.type !== 'Smartphone' && d.name !== 'Nightwave Mobile', name: devName(d) }))];
const devLoad = async () => devL = (await sp('/me/player/devices').catch(() => null))?.devices || devL;
async function devMenu(e) {
  e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(), x = r.left - 120, y = r.top - 260; let open = true;
  const draw = () => {
    const mine = !LK.rem && !LK.away;
    menu(x, y, [{ h: T('Connect to a device') }, ...devRows().map(r => ({ t: (r.on ? '● ' : '') + (r.pc ? '🖥  ' : '📱  ') + r.name, f: () => pickDev(r.d) })),
      ...window.NWAndroid ? [{ t: '🎧  ' + T(spApp ? 'Play Spotify inside Nightwave' : 'Play through the Spotify app'), f: () => { cfg.spApp = !spApp; localStorage.nw_cfg = JSON.stringify(cfg); if (!curPaused()) nwCmd('pause'); setTimeout(() => location.reload(), 600); } }] : [{ t: '🌐  ' + T('Remote in a browser…'), f: webOpen }]]);
    if (!mine) { const v = document.createElement('input'); v.type = 'range'; v.id = 'dvol'; v.min = 0; v.max = 100; v.setAttribute('aria-label', T('Volume')); v.value = LK.rem ? LK.snap?.vol ?? 50 : awayVol();
      v.oninput = () => LK.rem ? putVol(+v.value) : player.setVolume(v.value / 100); $('#menu').append(v); }
    if (window.NWAndroid && spApp && localStorage.nw_sdkerr) $('#menu').insertAdjacentHTML('beforeend', `<p class="muted s dhint">${esc(localStorage.nw_sdkerr)}</p>`);
    if (!LK.ok) $('#menu').insertAdjacentHTML('beforeend', `<p class="muted s dhint">${LK.other ? esc(T('{0} is logged in to a different Spotify account. Log in with the same account on both.', LK.other)) : LK.sock ? T(window.NWAndroid ? 'Your PC is found, but the Nightwave window there is not answering. Open it.' : 'Your phone is found, but Nightwave there is not answering. Open it.') : T(window.NWAndroid ? 'To control your PC, open Nightwave on it. Both must be on the same Wi-Fi.' : 'To control your phone, open Nightwave on it. Both must be on the same Wi-Fi.')}</p>`);
  };
  draw(); await devLoad(); if (!$('#menu').classList.contains('hidden') && $('#menu').textContent.includes(T('Connect to a device'))) draw();
}
// Svaki dodir mora nešto reći: kamo se prebacuje, ili zašto ne može
function pickWait(name, ok) { toast(T('Switching to {0}…', name)); clearTimeout(pickDev.t); pickDev.t = setTimeout(() => ok() || toast(T('{0} did not take over the sound. Click once in Nightwave there, then try again.', name), 'err'), 7000); }
async function pickDev(d) {
  const here = T('This device');
  if (d === 'me') {
    if (LK.rem) { pickWait(here, () => !LK.rem); return linkSend('give'); }
    const s = LK.away && linkSess(); if (s) { pickWait(here, () => !LK.away); return linkTake(s); }
    return toast(T('Sound is already on this device.'));
  }
  if (d === 'peer') {
    if (LK.rem) return toast(T('Playing on {0}', LK.peer.name));
    pickWait(LK.peer.name, () => LK.rem); return linkGive() || linkSend('cmd', { a: 'play', n: ++LK.n }); // ništa ne svira: neka drugi uređaj pusti svoju zadnju pjesmu
  }
  if (curTrack()?.sc) return toast(T('SoundCloud can only move between your PC and phone with Nightwave open.'), 'err');
  toast(T('Switching to {0}…', devName(d)));
  try { await sp('/me/player', { method: 'PUT', body: JSON.stringify({ device_ids: [d.id], play: true }) }); } catch (e) { return toast(/ 404 /.test(e.message) ? T('Nothing is playing. Start a song first.') : e.message, 'err'); }
  if (!LK.rem) setTimeout(() => goFar(d), 400);
}
$('#devBtn').onclick = $('#npvDev').onclick = devMenu;
// tipke za glasnoću na mobitelu dok zvuk ide drugdje
window.nwVol = d => { if (LK.rem) { const v = Math.max(0, Math.min(100, (LK.snap?.vol ?? 50) + d * 5)); putVol(v); toast(`🔊 ${Math.round(v)} %`); } else if (LK.away) { const v = Math.max(0, Math.min(100, awayVol() + d * 5)); player.setVolume(v / 100); toast(`🔊 ${Math.round(v)} %`); } };
Object.assign(HR, { 'Play Spotify inside Nightwave': 'Sviraj Spotify u Nightwaveu', 'Play through the Spotify app': 'Sviraj preko Spotify appa', 'Tap Play once more.': 'Dodirni Play još jednom.',
  'This phone would not let Nightwave play Spotify by itself, so the Spotify app plays it.': 'Mobitel nije dao da Nightwave sam svira Spotify, pa svira Spotify app.' });
Object.assign(HR, { 'Switching to {0}…': 'Prebacujem na: {0}…', 'Sound is already on this device.': 'Zvuk je već na ovom uređaju.', 'Nothing is playing. Start a song first.': 'Ništa ne svira. Prvo pusti pjesmu.',
  '{0} did not take over the sound. Click once in Nightwave there, then try again.': '{0} nije preuzeo zvuk. Klikni jednom u Nightwave na njemu pa probaj opet.',
  'The browser on your PC blocked the sound. Click once in Nightwave on the PC.': 'Preglednik na PC-u je blokirao zvuk. Klikni jednom u Nightwave na PC-u.', 'Spotify is not running on that phone.': 'Spotify na mobitelu nije upaljen.', 'The player on your PC is not connected to Spotify yet. Try again in a few seconds.': 'Player na PC-u još nije spojen na Spotify. Probaj opet za par sekundi.',
  '{0} is logged in to a different Spotify account. Log in with the same account on both.': '{0} je prijavljen na drugi Spotify račun. Na oba uređaja prijavi se istim računom.',
  'Your PC is found, but the Nightwave window there is not answering. Open it.': 'PC je pronađen, ali Nightwave prozor na njemu ne odgovara. Otvori ga.', 'Your phone is found, but Nightwave there is not answering. Open it.': 'Mobitel je pronađen, ali Nightwave na njemu ne odgovara. Otvori ga.',
  'Connect to a device': 'Poveži se s uređajem', 'This device': 'Ovaj uređaj', 'Playing on {0}': 'Svira na: {0}', 'Nightwave on PC': 'Nightwave na PC-u', 'Devices': 'Uređaji', 'SoundCloud can only move between your PC and phone with Nightwave open.': 'SoundCloud se može prebaciti samo između PC-a i mobitela na kojima je Nightwave otvoren.',
  'To control your PC, open Nightwave on it. Both must be on the same Wi-Fi.': 'Za upravljanje PC-om otvori Nightwave na njemu. Oba moraju biti na istom Wi-Fi-ju.', 'To control your phone, open Nightwave on it. Both must be on the same Wi-Fi.': 'Za upravljanje mobitelom otvori Nightwave na njemu. Oba moraju biti na istom Wi-Fi-ju.' });
// Mobitel: gumb stoji u donjem playeru lijevo od Play, da se vidi i bez otvaranja Now playing. Ista stavka je i u izborniku.
{ const b = $('#devBtn'), put = () => narrow() ? $('#play').before(b) : $('.right').prepend(b); put(); matchMedia('(max-width:760px)').addEventListener('change', put);
  const n = document.createElement('button'); n.className = 'nav devnav'; n.dataset.more = ''; n.innerHTML = b.innerHTML + T('Devices'); $('.side nav').append(n);
  n.onclick = e => { setSide(false); devMenu(e); }; }
paintDev();

// ---------- Daljinski u pregledniku (0.22.0) ----------
// remote.html na mobitelu, bez APK-a. Naredbe idu preko desktop/remote.go ovamo i rade isto što i dodir u ovom prozoru, pa vrijede i kad svira mobitel (LK.rem, LK.away).
const webSend = m => fetch('/remote/send', { method: 'POST', body: JSON.stringify(m) }).catch(() => {});
let webFound = [];
function webState() {
  const t = curTrack(), css = getComputedStyle(document.documentElement), art = t?.album?.images?.[0]?.url || '';
  webSend({ k: 'st', lang: L, me: !!tok, pal: ['main', 'accent', 'light', 'dark', 'on-accent'].map(c => css.getPropertyValue('--' + c).trim()),
    t: t && { id: t.id, name: t.name, by: (t.artists || []).map(a => a.name).join(', '), art, sc: !!t.sc, like: liked.has(t.id) }, paused: SCP.on ? !SCP.playing && !SCP.load : curPaused(), pos: curPos(), dur: curDur() || t?.duration_ms || 0,
    sh: !SCP.on && !!state?.shuffle, rp: rep(), vol: LK.rem ? LK.snap?.vol ?? 50 : LK.away ? awayVol() : +$('#vol').value,
    q: upcoming().slice(0, 20).map(webItem), dev: devRows().map((r, i) => ({ i, on: r.on, pc: r.pc, name: r.d === 'me' ? T('Nightwave on PC') : r.name })) });
}
const webItem = ({ x, k }) => ({ k, uri: x.uri, url: x.url, title: x.title, user: x.user, art: (x.src === 'sc' ? scArt(x.art) : x.art) || '', sc: x.src === 'sc' });
const webLists = () => webSend({ k: 'lists', l: [...likedMem?.length ? [{ a: 'liked', name: T('Liked songs'), by: '' }] : [], ...plAll().filter(x => !x.nw || mixGet(x.k.slice(4)).items.length).map(x => ({ a: x.nw ? 'mixplay:' + x.k.slice(4) + ':0' : 'play:spotify:playlist:' + x.k, name: x.name, by: x.nw ? 'Nightwave' : x.by, art: x.sm || '' }))] });
async function webDo(m) {
  if (m.a === 'state') { if (LK.away && Date.now() - (webDo.poll || 0) > 4000) { webDo.poll = Date.now(); player.poll?.(); } return webState(); } // minimiziran prozor rijetko sam pita Spotify
  webDo.at = Date.now();
  try {
    switch (m.a) {
      case 'like': if (curTrack()) await toggleLike(curTrack().id); break;
      case 'devs': await devLoad(); break;
      case 'dev': { const r = devRows().find(r => r.pc === m.pc && (r.d === 'me' ? T('Nightwave on PC') : r.name) === m.name); if (r) await pickDev(r.d); break; } // po imenu, jer se popis mogao promijeniti
      case 'lists': return webLists();
      case 'liked': homeTracks.web = likedMem || []; if (homeTracks.web.length) await act('track:web:0'); break;
      case 'open': if (/^(mixplay|play:spotify:playlist):/.test(m.v)) await act(m.v); break;
      case 'find': { const q = String(m.q || '').trim(), low = q.toLowerCase(); if (!q) break;
        const sc = scAll().filter(x => (x.title + ' ' + x.user).toLowerCase().includes(low)).slice(0, 10).map(x => ({ ...x, src: 'sc' }));
        const j = await sp('/search?' + new URLSearchParams({ q, type: 'track', limit: 10 })).catch(e => { toast(e.message, 'err'); return null; });
        const l = (j?.tracks?.items || []).filter(Boolean); webFound = [...l.map(t => ({ x: spItem(t), t })), ...sc.map(x => ({ x }))];
        return webSend({ k: 'found', q: m.q, l: webFound.map(({ x }, i) => webItem({ x, k: i })) }); }
      case 'found': { const f = webFound[m.i]; if (!f) break; if (m.add) { addQ(f.x); break; } if (!f.t) { await act('sc:' + f.x.url); break; }
        if (!await needDev()) { toast(T('Player is still connecting, try again in a second.')); break; }
        homeTracks.web = webFound.filter(z => z.t).map(z => z.t); await act('track:web:' + homeTracks.web.indexOf(f.t)); break; }
      case 'qplay': case 'qdrop': await linkDo({ a: m.a, q: m.q, x: { uri: m.uri, url: m.url } }); break;
      case 'next': case 'prev': case 'play': case 'pause': case 'seek': case 'vol': case 'mode': await linkDo(m);
    }
  } catch (e) { toast(e.message, 'err'); }
  webState();
}
async function webOpen() {
  info.id = 'web'; const b = $('#infoBody'), d = $('#info'); d.classList.remove('song'); b.innerHTML = `<h3>${T('Remote in a browser')}</h3><p class="muted">${T('Loading…')}</p>`; d.open || d.showModal();
  try {
    const r = await fetch('/remote/on', { method: 'POST' }); if (!r.ok) throw new Error((await r.text()).trim()); const j = await r.json(); if (info.id !== 'web') return;
    b.innerHTML = `<h3>${T('Remote in a browser')}</h3><div class="webqr"><img src="${esc(j.qr)}" alt="QR"><div><p>${T('Scan this with your phone camera. The phone must be on the same Wi-Fi, and Nightwave must stay open on this PC.')}</p>
      <p class="muted s">${T('If Windows asks about the firewall, tick Private networks and click Allow.')}</p><p class="muted s">${T('Anyone with this code on your Wi-Fi can control the music. Turning it off cancels the code.')}</p></div></div>
      <div class="row end"><button type="button" class="ghost small" id="webCopy">${T('Copy link')}</button><button type="button" class="ghost small" id="webOff">${T('Turn off')}</button></div>`;
    $('#webCopy').onclick = () => navigator.clipboard.writeText(j.url).then(() => toast(T('Link copied')));
    $('#webOff').onclick = () => fetch('/remote/off', { method: 'POST' }).then(() => { d.close(); toast(T('Remote is off')); }, e => toast(e.message, 'err'));
  } catch (e) { b.innerHTML = `<h3>${T('Remote in a browser')}</h3><p>${T('The remote could not start: {0}', esc(e.message))}</p>`; }
}
Object.assign(HR, { 'Remote in a browser…': 'Daljinski u pregledniku…', 'Remote in a browser': 'Daljinski u pregledniku', 'Remote is off': 'Daljinski je isključen', 'The remote could not start: {0}': 'Daljinski se nije mogao upaliti: {0}',
  'Scan this with your phone camera. The phone must be on the same Wi-Fi, and Nightwave must stay open on this PC.': 'Skeniraj kod kamerom mobitela. Mobitel mora biti na istom Wi-Fi-ju, a Nightwave otvoren na ovom PC-u.',
  'If Windows asks about the firewall, tick Private networks and click Allow.': 'Ako Windows pita za vatrozid, označi Privatne mreže i klikni Dopusti.', 'Anyone with this code on your Wi-Fi can control the music. Turning it off cancels the code.': 'Tko ima ovaj kod i na tvom je Wi-Fi-ju, može voditi glazbu. Isključivanjem kod prestaje vrijediti.' });
