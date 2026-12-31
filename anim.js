// Sedam animacija iz vlasnikova videa (6 usisavanje omota i 7 play/pauza maknute su na njegov zahtjev). Učitava se nakon app.js i samo ga dopunjuje.
// Pravila da ništa ne trza: miču se samo transform i opacity, a app zna isti tekst ili ikonu upisati više puta u sekundi,
// pa se takav upis preskoči (onSet) umjesto da se animacija popravlja nakon njega.
if (!noMotion()) {
  // opruga kao linear() krivulja, da je vodi preglednik, a ne JavaScript
  const curve = (z, w) => { const d = w * Math.sqrt(1 - z * z), y = t => 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); return `linear(${Array.from({ length: 41 }, (_, i) => i === 40 ? 1 : y(i / 40).toFixed(4)).join()})`; };
  const LIN = CSS.supports('transition-timing-function', 'linear(0, 1)'), SOFT = LIN ? curve(.8, 7.5) : 'cubic-bezier(.2,.9,.25,1)', OUT = 'cubic-bezier(.16,1,.3,1)';
  const seen = r => r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const busyBody = () => /\b(shmove|crsbar|crsart)\b/.test(document.body.className); // cover je već u pokretu
  // upis u element: isti sadržaj ne dira ništa, a novi javi staru i novu vrijednost
  const onSet = (e, prop, f) => { const P = prop === 'innerHTML' ? Element.prototype : Node.prototype, D = Object.getOwnPropertyDescriptor(P, prop); let last = D.get.call(e);
    Object.defineProperty(e, prop, { configurable: true, get: () => D.get.call(e), set: v => { v = String(v ?? ''); if (v === last) return; const old = last; last = v; f(old, v, x => D.set.call(e, x)); } }); };

  // ---------- 2 Arc paths: omot u luku odleti u red ili playlistu ----------
  let from = null; // redak koji je zadnji dodirnut
  addEventListener('pointerdown', e => { const r = e.target.closest?.('.tr,.lrow2,.strow'); if (r) { const i = r.querySelector('img'); from = { b: (i || r).getBoundingClientRect(), src: i?.currentSrc || '' }; } else if (!e.target.closest?.('#menu')) from = null; }, true);
  const fly = (to, art) => {
    const np = $(npOpen() ? '#npvArt' : '#npArt'), s = from || { b: np.getBoundingClientRect(), src: np.currentSrc }; if (!to || !s.b.width) return; const t = to.getBoundingClientRect(); if (!seen(t)) return;
    const ims = [0, 1, 2].map(n => { const i = document.createElement('img'); i.className = 'arcfly'; i.alt = ''; if (s.src || art) i.src = s.src || art; i.style.zIndex = 97 - n; document.body.append(i); return i; }); // omot i dva blijeda traga
    const x0 = s.b.left + Math.min(s.b.width, 60) / 2 - 26, y0 = s.b.top + s.b.height / 2 - 26, x1 = t.left + t.width / 2 - 26, y1 = t.top + t.height / 2 - 26;
    const cx = (x0 + x1) / 2 + (Math.abs(x1 - x0) < 80 ? (x0 < innerWidth / 2 ? 130 : -130) : 0), cy = Math.min(y0, y1) - 110;
    const k = Array.from({ length: 25 }, (_, j) => { const p = j / 24, q = 1 - p, s = p < .15 ? 1 + p * 1.2 : 1.18 - (p - .15) * .98; return { transform: `translate3d(${q * q * x0 + 2 * q * p * cx + p * p * x1}px,${q * q * y0 + 2 * q * p * cy + p * p * y1}px,0) scale(${s}) rotate(${Math.sin(p * Math.PI) * 14}deg)`, opacity: Math.min(1, (1 - p) * 8 + .15) }; });
    ims.forEach((i, n) => i.animate(n ? k.map(f => ({ ...f, opacity: f.opacity * (.4 - n * .13) })) : k, { duration: 640, delay: n * 45, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'both' }).finished.finally(() => { i.remove(); if (n) return;
      to.animate([{ scale: 1 }, { scale: '1.2 .86', offset: .25 }, { scale: '.95 1.06', offset: .55 }, { scale: 1 }], { duration: 460, easing: 'ease-out' });
      const r = document.createElement('i'); r.className = 'arcring'; r.style.cssText = `left:${t.left + t.width / 2 - 30}px;top:${t.top + t.height / 2 - 30}px`; document.body.append(r); r.animate([{ transform: 'scale(.4)', opacity: .9 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 480, easing: OUT }).finished.finally(() => r.remove()); }));
  };
  const side = q => { const e = !narrow() && !$('#app').classList.contains('noside') && $(q); return e && seen(e.getBoundingClientRect()) ? e : null; };
  const toPl = k => side(`[data-pl="${CSS.escape(k)}"]`) || (narrow() ? !npOpen() && $('.tabs [data-tab=library] svg') : $('#sideOpen'));
  { const q = addQ, a = addTo;
    window.addQ = x => { const n = UQ.length; q(x); if (UQ.length > n || LK.rem) fly(npOpen() ? [...document.querySelectorAll('.npv .npq .lhead')].find(e => e.offsetParent) : side('[data-view=queue]') || $('#npArt'), x.art); };
    window.addTo = async (id, u) => { const s = from; await a(id, u); if (/err/.test($('#toast').className)) return; $('#toast').classList.add('ok'); from = s; fly(toPl(id)); };
    // Nightwave playliste se pune izravno iz izbornika, pa se gleda koja je narasla
    $('#menu').addEventListener('click', () => { const was = new Map(mixes.map(m => [m.id, m.items.length])); setTimeout(() => { const m = mixes.find(m => was.has(m.id) && m.items.length === was.get(m.id) + 1); if (m) fly(toPl('mix:' + m.id), m.items.at(-1).art); }); }, true); }

  // ---------- 3 Squash and stretch: prekidači u Postavkama ----------
  // Položaj vodi postojeći prijelaz iz style.css (smije se prekinuti u letu), ovdje se samo kuglica rastegne.
  $('#settings').addEventListener('change', e => { if (e.target.matches('.sw input')) e.target.animate([{ scale: 1 }, { scale: '1.42 .74', offset: .28 }, { scale: '.84 1.12', offset: .62 }, { scale: 1 }], { duration: 460, easing: 'ease-out', pseudoElement: '::after' }); });

  // ---------- Sloj sa slovima: pravi tekst ostaje na mjestu (proziran), a miču se kopije točno iznad svakog slova ----------
  // Tako se redak nikad ne prelomi drukčije i na kraju nema skoka.
  const glyphs = e => { const n = e.firstChild, o = e.getBoundingClientRect(), r = document.createRange(), q = e.offsetWidth / o.width || 1, k = Math.abs(q - 1) < .03 ? 1 : q; let i = 0; if (n?.nodeType !== 3) return [];
    return [...n.data].map(c => { r.setStart(n, i); r.setEnd(n, i += c.length); const b = r.getBoundingClientRect(); return { c, x: (b.left - o.left) * k - e.clientLeft, y: (b.top - o.top) * k - e.clientTop, w: b.width * k, h: b.height * k }; }); };
  const layer = e => { e.querySelector(':scope>.gly')?.remove(); const l = document.createElement('span'); l.className = 'gly'; l.style.color = getComputedStyle(e).color; l.setAttribute('aria-hidden', 'true'); return l; };
  const put = (l, g, cls = '') => { const s = document.createElement('i'); s.className = cls; s.dataset.c = g.c; s.style.cssText = `left:${g.x}px;top:${g.y}px;height:${g.h}px;line-height:${g.h}px`; l.append(s); return s; };
  const show1 = (e, l, all) => { e.classList.add('glh'); e.append(l); Promise.allSettled(all.map(a => a.finished)).then(() => l.remove()); };

  // ---------- 4 Text morph: zajednička slova odlete na novo mjesto, ostala izrone jedno za drugim ----------
  function pairs(a, b) { // najdulji zajednički niz slova
    const t = Array.from({ length: a.length + 1 }, () => new Uint8Array(b.length + 1)); for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i].c === b[j].c ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    const m = new Map(); for (let i = 0, j = 0; i < a.length && j < b.length;) a[i].c === b[j].c ? m.set(j++, i++) : t[i + 1][j] >= t[i][j + 1] ? i++ : j++; return m; }
  function morph(e, A, wide) {
    if (!e.isConnected || !e.offsetParent || busyBody()) return; const B = glyphs(e); if (!A.length || !B.length) return;
    if (wide || e.scrollWidth > e.clientWidth + 1 || A.length > 60 || B.length > 60) return void e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: OUT }); // tekst s tri točkice: cijeli redak odjednom
    const P = pairs(A, B), used = new Set(P.values()), l = layer(e), all = []; let k = 0;
    B.forEach((g, j) => { if (!g.c.trim()) return; const p = A[P.get(j)], s = put(l, g), h = g.h * .55; all.push(p ? s.animate([{ transform: `translate(${p.x - g.x}px,${p.y - g.y}px)` }, { transform: 'none' }], { duration: 560, easing: SOFT, fill: 'both' })
      : s.animate([{ opacity: 0, transform: `translateY(${h}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 60 + 18 * k++, easing: SOFT, fill: 'both' })); });
    A.forEach((g, i) => { if (!used.has(i) && g.c.trim()) all.push(put(l, g).animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-g.h * .5}px)` }], { duration: 200, easing: 'ease-in', fill: 'both' })); });
    show1(e, l, all);
  }
  const morphing = e => onSet(e, 'textContent', (a, b, set) => { const A = a && e.offsetParent && !busyBody() ? glyphs(e) : [], w = e.scrollWidth > e.clientWidth + 1; set(b); if (A.length) queueMicrotask(() => e.textContent === b && morph(e, A, w)); });
  [$('#npTitle'), $('#npvTitle'), $('#lyrAll')].forEach(morphing);
  $('#infoBody').addEventListener('click', e => { const b = e.target.closest('button[data-copy]'); if (b && !b._m && b.firstChild?.nodeType === 3) { b._m = 1; morphing(b); } }, true);

  // ---------- 5 Stagger: stavke izbornika uplove jedna za drugom ----------
  { const m = menu; window.menu = (...a) => { const M = $('#menu'), old = !M.classList.contains('hidden') && M.textContent; m(...a); if (old === M.textContent) return;
      [...M.children].slice(0, 14).forEach((e, k) => e.animate([{ opacity: 0, transform: `translate3d(${narrow() ? 0 : -10}px,${narrow() ? 26 : 6}px,0)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: k * 26, easing: SOFT, fill: 'backwards' })); }; }

  // ---------- 8 Odometer: znamenke se zavrte na novi broj ----------
  function roll(e, a, ms = 1000) {
    const G = glyphs(e), b = e.textContent, dig = s => [...s].filter(c => /\d/.test(c)), A = dig(a), B = dig(b), up = +A.join('') <= +B.join(''), l = layer(e), all = []; let k = 0; if (!G.length || !e.offsetParent) return;
    for (const g of G) { if (!/\d/.test(g.c)) { if (g.c.trim()) put(l, g); continue; } const p = +(A[A.length - B.length + k] ?? 0), n = +g.c, m = Math.round(g.h * .2), H = Math.round(g.h * 1.1), w = put(l, { c: '', x: g.x, y: g.y - m, h: g.h + 2 * m }, 'od'), L = [p]; k++; w.style.width = g.w + 'px';
      if (ms > 500 && p !== n) for (let i = 0; i < 10; i++) L.push((L.at(-1) + (up ? 1 : 9)) % 10); while (L.at(-1) !== n) L.push((L.at(-1) + (up ? 1 : 9)) % 10); // prvo jedan cijeli krug
      const t = document.createElement('b'); L.forEach((d, i) => { const u = document.createElement('u'); u.dataset.c = d; u.style.cssText = `top:${m + (up ? i : -i) * H}px;height:${g.h}px;line-height:${g.h}px`; t.append(u); }); w.append(t);
      all.push(t.animate([{ transform: 'none' }, { transform: `translateY(${(up ? -1 : 1) * (L.length - 1) * H}px)` }], { duration: ms + (ms > 500 ? k * 110 : 0), easing: OUT, fill: 'both' })); }
    show1(e, l, all);
  }
  { let was = ''; // jednom po otvaranju ekrana, ne pri svakom osvježavanju popisa
    new MutationObserver(() => { if (view === was) return; const s = $('#list').querySelectorAll('.stat b'); if (!s.length) { if (!$('#list > .lskel')) was = ''; return; } was = view; s.forEach(b => roll(b, '')); }).observe($('#list'), { childList: true });
    new MutationObserver(() => { const b = $('#infoBody .inum>b'); if (b && !b.dataset.r) { b.dataset.r = 1; roll(b, '', 1200); } }).observe($('#infoBody'), { childList: true, subtree: true });
    for (const o of ['#xfadeV', '#scGainV']) onSet($(o), 'textContent', (a, b, set) => { set(b); if ($('#settings').open && /\d/.test(a) && /\d/.test(b)) roll($(o), a, 260); }); }

  // ---------- 9 Icon to search bar: krug s povećalom se raširi u tražilicu ----------
  { const q = $('#q'); let off = q.classList.contains('hidden');
    new MutationObserver(() => { const h = q.classList.contains('hidden'); if (h === off) return; off = h; if (h || !q.offsetWidth) return; const z = `inset(0 ${q.offsetWidth - q.offsetHeight}px 0 0 round 99px)`, o = 'inset(0 0 0 0 round 99px)';
      q.animate([{ clipPath: z }, { clipPath: o }], { duration: 620, delay: 140, easing: OUT, fill: 'backwards' }); q.animate([{ scale: .5, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 260, easing: OUT, fill: 'backwards' }); }).observe(q, { attributes: true, attributeFilter: ['class'] }); }

  // ---------- 10 Ring to checkbox: krug se zatvori, ispuni i nacrta kvačicu ----------
  { const ring = c => `<svg class="rck ${c}" viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="11"/><circle class="r" cx="12" cy="12" r="10"/><path d="m7.5 12.4 3 3 6-6.4"/></svg>`, t = $('#toast');
    const w = new MutationObserver(() => { if (t.matches('.ok.on') && !t.querySelector('.rck')) { t.insertAdjacentHTML('beforeend', ring('go')); w.takeRecords(); } }); w.observe(t, { childList: true, attributes: true, attributeFilter: ['class'] });
    const d = $('#dkStatus'), v = new MutationObserver(() => { const s = d.textContent, c = s === T('Checking…') ? 'wait' : s.startsWith(T('Key works ✓')) ? 'go' : ''; if (c) d.insertAdjacentHTML('beforeend', ring(c)); v.takeRecords(); }); v.observe(d, { childList: true }); }
}
