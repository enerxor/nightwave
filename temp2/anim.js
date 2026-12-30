// Deset animacija iz vlasnikova videa. Učitava se nakon app.js i samo ga dopunjuje, pa app.js ostaje isti.
// Zamjena funkcije preko window.ime radi jer ih app.js zove po globalnom imenu.
if (!noMotion()) {
  const SPR = 'cubic-bezier(.2,1.3,.4,1)', OUT = 'cubic-bezier(.2,.9,.25,1)', el = (h, to = document.body) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; to.append(e); return e; };
  const seen = r => r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const busyBody = () => /\b(shmove|crsbar|crsart)\b/.test(document.body.className); // cover je već u pokretu

  // ---------- 1 Edge glow: rub svijetli dok se pjesma ili aplikacija učitava ----------
  { const g = el('<div id="glow" aria-hidden="true"><i class="t"></i><i class="r"></i><i class="b"></i><i class="l"></i></div>');
    let n = 0, on = false, at = 0; const orig = playIn;
    window.playIn = (...a) => { const r = orig(...a), end = () => n--; n++; Promise.resolve(r).then(end, end); return r; };
    // state.guess: ekran već pokazuje novu pjesmu, a Spotify je još nije pustio
    const loading = () => !!tok && (n > 0 || SCP.on && SCP.load || !SCP.on && !!state?.guess && !state.paused || !!$('.hello:not(.out)'));
    let quiet = false;
    setInterval(() => { const l = loading(), t = Date.now(); if (!l) quiet = false;
      if (l && !on && !quiet) { on = true; at = t; g.classList.add('on'); }
      else if (on && (t - at > 12000 || !l && t - at > 700)) { on = false; quiet = l; g.classList.remove('on'); } }, 100); } // najviše 12 s, da ne svijetli zauvijek ako Spotify ne odgovori

  // ---------- 2 Arc paths: omot u luku odleti u red ili playlistu ----------
  let from = null; // redak koji je zadnji dodirnut
  addEventListener('pointerdown', e => { const r = e.target.closest?.('.tr,.lrow2,.strow'); if (r) { const i = r.querySelector('img'); from = { b: (i || r).getBoundingClientRect(), src: i?.currentSrc || '' }; } else if (!e.target.closest?.('#menu')) from = null; }, true);
  const fly = (to, art) => {
    const np = $(npOpen() ? '#npvArt' : '#npArt'), s = from || { b: np.getBoundingClientRect(), src: np.currentSrc }; if (!to || !s.b.width) return; const t = to.getBoundingClientRect(); if (!seen(t)) return;
    const i = document.createElement('img'); i.className = 'arcfly'; i.alt = ''; if (s.src || art) i.src = s.src || art; document.body.append(i);
    const x0 = s.b.left + Math.min(s.b.width, 60) / 2 - 26, y0 = s.b.top + s.b.height / 2 - 26, x1 = t.left + t.width / 2 - 26, y1 = t.top + t.height / 2 - 26;
    const cx = (x0 + x1) / 2 + (Math.abs(x1 - x0) < 80 ? (x0 < innerWidth / 2 ? 130 : -130) : 0), cy = Math.min(y0, y1) - 110;
    const k = Array.from({ length: 25 }, (_, j) => { const p = j / 24, q = 1 - p, s = p < .15 ? 1 + p * 1.2 : 1.18 - (p - .15) * .98; return { transform: `translate3d(${q * q * x0 + 2 * q * p * cx + p * p * x1}px,${q * q * y0 + 2 * q * p * cy + p * p * y1}px,0) scale(${s}) rotate(${Math.sin(p * Math.PI) * 14}deg)`, opacity: p > .92 ? .4 : 1 }; });
    i.animate(k, { duration: 720, easing: 'cubic-bezier(.45,.1,.6,1)' }).finished.finally(() => { i.remove(); to.animate([{ scale: 1 }, { scale: '1.22 .84' }, { scale: '.94 1.08' }, { scale: 1 }], { duration: 420, easing: 'ease-out' }); });
  };
  const side = q => { const e = !narrow() && !$('#app').classList.contains('noside') && $(q); return e && seen(e.getBoundingClientRect()) ? e : null; };
  const toPl = k => side(`[data-pl="${CSS.escape(k)}"]`) || (narrow() ? !npOpen() && $('.tabs [data-tab=library] svg') : $('#sideOpen'));
  { const q = addQ, a = addTo;
    window.addQ = x => { const n = UQ.length; q(x); if (UQ.length > n || LK.rem) fly(npOpen() ? [...document.querySelectorAll('.npv .npq .lhead')].find(e => e.offsetParent) : side('[data-view=queue]') || $('#npArt'), x.art); };
    window.addTo = async (id, u) => { const s = from; await a(id, u); if (/err/.test($('#toast').className)) return; $('#toast').classList.add('ok'); from = s; fly(toPl(id)); };
    // Nightwave playliste se pune izravno iz izbornika, pa se gleda koja je narasla
    $('#menu').addEventListener('click', () => { const was = new Map(mixes.map(m => [m.id, m.items.length])); setTimeout(() => { const m = mixes.find(m => was.has(m.id) && m.items.length === was.get(m.id) + 1); if (m) fly(toPl('mix:' + m.id), m.items.at(-1).art); }); }, true); }

  // ---------- 3 Squash and stretch: prekidači u Postavkama i Play ----------
  $('#settings').addEventListener('change', e => { const i = e.target; if (!i.matches('.sw input')) return; i.classList.remove('sq'); void i.offsetWidth; i.classList.add('sq'); });
  $('#settings').addEventListener('close', () => document.querySelectorAll('.sq').forEach(i => i.classList.remove('sq')));

  // ---------- 4 Text morph: slova koja ostaju kliznu na novo mjesto, ostala se pretope ----------
  // App isti tekst zna upisati više puta u sekundi, pa se animacija koja traje samo nastavi (at).
  const MO = new WeakMap(), glyphs = e => { const n = e.firstChild, o = e.getBoundingClientRect(), r = document.createRange(); let k = 0;
    return [...n.data].map(c => { r.setStart(n, k); r.setEnd(n, k += c.length); const b = r.getBoundingClientRect(); return { c, x: b.left - o.left + e.scrollLeft, y: b.top - o.top }; }); };
  function pairs(a, b) { // najdulji zajednički niz slova
    const t = Array.from({ length: a.length + 1 }, () => new Uint8Array(b.length + 1)); for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i].c === b[j].c ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    const m = new Map(); for (let i = 0, j = 0; i < a.length && j < b.length;) a[i].c === b[j].c ? m.set(j++, i++) : t[i + 1][j] >= t[i][j + 1] ? i++ : j++; return m; }
  function morph(e, m) {
    const past = performance.now() - m.at; if (past > 460) return;
    e.textContent = m.a; const A = glyphs(e); e.textContent = m.b; const B = glyphs(e), P = pairs(A, B), used = new Set(P.values()), o = { duration: 420, easing: OUT, fill: 'backwards' }, all = [];
    e.textContent = ''; let w = null; if (getComputedStyle(e).position === 'static') e.style.position = 'relative';
    B.forEach((g, j) => { if (g.c === ' ') { w = null; return e.append(' '); } if (!w) { w = document.createElement('span'); w.className = 'mo-w'; e.append(w); } const i = document.createElement('i'); i.textContent = g.c; w.append(i); const p = A[P.get(j)];
      all.push(i.animate(p ? [{ transform: `translate(${p.x - g.x}px,${p.y - g.y}px)` }, { transform: 'none' }] : [{ opacity: 0, transform: 'translateY(.35em)' }, { opacity: 1, transform: 'none' }], p ? o : { ...o, delay: 90, duration: 330 })); });
    A.forEach((g, i) => { if (used.has(i) || g.c === ' ') return; const s = document.createElement('i'); s.className = 'mo-g'; s.dataset.c = g.c; s.style.cssText = `left:${g.x}px;top:${g.y}px`; e.append(s); all.push(s.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-.35em)' }], { duration: 180, fill: 'both' })); });
    all.forEach(x => x.currentTime = past); clearTimeout(m.t); m.t = setTimeout(() => { if (e.querySelector('.mo-w')) { e.textContent = m.b; moW.takeRecords(); } }, 460 - past);
  }
  const moW = new MutationObserver(rs => { const done = new Set();
    for (const r of rs) { const e = r.target; if (done.has(e) || e.nodeType !== 1 || !e.matches('#npTitle,#npvTitle,#lyrAll,button[data-copy]') || e.childNodes.length !== 1 || e.firstChild.nodeType !== 3) continue; done.add(e);
      const b = e.textContent, m = MO.get(e); if (m && m.b === b) { if (!busyBody()) morph(e, m); continue; }
      const a = m?.b ?? (r.removedNodes[0]?.nodeType === 3 ? r.removedNodes[0].data : ''), n = { a, b, at: performance.now() }; clearTimeout(m?.t); MO.set(e, n);
      if (a && b && a !== b && a.length < 70 && b.length < 70 && e.offsetParent && !busyBody()) morph(e, n); else n.at = 0; }
    moW.takeRecords(); });
  [$('#npTitle'), $('#npvTitle'), $('#lyrAll')].forEach(e => moW.observe(e, { childList: true })); moW.observe($('#infoBody'), { childList: true, subtree: true });

  // ---------- 5 Stagger: stavke izbornika i gumbi iskoče jedan za drugim ----------
  const stagger = (l, y = 16) => [...l].slice(0, 14).forEach((e, k) => e.animate([{ opacity: 0, transform: `translateY(${y}px) scale(.86)` }, { opacity: 1, transform: 'none' }], { duration: 380, delay: k * 38, easing: SPR, fill: 'backwards' }));
  { const m = menu; window.menu = (...a) => { const M = $('#menu'), was = !M.classList.contains('hidden') && M.textContent; m(...a); if (!was || was !== M.textContent && Date.now() - (stagger.t || 0) > 900) { stagger.t = Date.now(); stagger(M.children, narrow() ? 22 : 10); } }; }

  // ---------- 6 Genie: omot se usisa u malu traku i iz nje izađe ----------
  // Slika se crta u vodoravnim trakama: donji rub krene prvi, a širina se sužava prema cilju. Na mobitelu to vodi ista opruga (i prst) kao i cijeli ekran.
  { const c = el('<canvas id="genie" aria-hidden="true"></canvas>'), x = c.getContext('2d'), N = 150, ss = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
    const draw = (im, A, a, t, r0, r1) => { // t: 0 veliki omot, 1 mali
      const d = Math.min(devicePixelRatio, 2), W = innerWidth * d | 0, H = innerHeight * d | 0; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, innerWidth, innerHeight);
      const nw = im.naturalWidth, nh = im.naturalHeight, ar = lerp(A.width / A.height, a.width / a.height, ss(t)), sw = Math.min(nw, nh * ar), sh = sw / ar, ox = (nw - sw) / 2, oy = (nh - sh) / 2, y0 = lerp(A.top, a.top, ss((t - .22) / .78)), y1 = lerp(A.bottom, a.bottom, ss(t / .72)), bend = ss(t / .4), R = lerp(r0, r1, ss((t - .4) / .6)), h = (y1 - y0) / N;
      const side = (y, A0, a0) => lerp(A0, a0, Math.max(ss((y - A.top) / (a.top - A.top)) * bend, ss((t - .55) / .45)));
      for (let i = 0; i < N; i++) { const v = (i + .5) / N, y = y0 + i * h, e = Math.min(v, 1 - v), cut = e < R ? R - Math.sqrt(R * R - (R - e) ** 2) : 0, l = side(y, A.left, a.left), w = side(y, A.right, a.right) - l;
        x.drawImage(im, ox + sw * cut, oy + sh * i / N, sw * (1 - 2 * cut), sh / N, l + w * cut, y, w * (1 - 2 * cut), h + .6); } };
    const ok = i => i.complete && i.naturalWidth > 0, body = document.body.classList;
    const D = sheetDraw, E = sheetEnd, S = sheetTo; let im = null;
    window.sheetDraw = p => { D(p); const m = SH.m; if (!m?.hero) return; if (!im) im = [m.hero, $('#npvArt'), $('#npArt')].find(ok); if (!im) return; body.add('genie'); draw(im, m.A, m.a, 1 - clamp(p, 0, 1), 22 / m.A.width, .5); };
    { const B = sheetBegin; window.sheetBegin = () => { const n = !SH.m; B(); if (n && SH.m) sheetDraw(SH.p); }; } // prvi kadar povlačenja: omot odmah na svom mjestu
    window.sheetEnd = to => { E(to); im = null; body.remove('genie'); };
    window.sheetTo = (to, v = 0) => { if (v) return S(to, v); SH.stop?.(); SH.to = to; SH.stop = spring(SH.p, 0, to, sheetDraw, () => sheetEnd(to), 110, 21); }; // na dodir sporije, da se vidi
    // PC: ekran se samo sakrije, pa mjesto omota zapamti na klik ili tipku
    let A = null, raf = 0; const mark = () => A = !narrow() && npOpen() ? $('#npvArt').getBoundingClientRect() : null; addEventListener('pointerdown', mark, true); addEventListener('keydown', mark, true);
    new MutationObserver(() => { if (npOpen() || narrow() || !A?.width || !ok($('#npvArt'))) return; const a = $('#npArt').getBoundingClientRect(), i = $('#npvArt'), B = A, t0 = performance.now(); A = null; if (!a.width) return; cancelAnimationFrame(raf); body.add('genie');
      const f = now => { const t = clamp((now - t0) / 620, 0, 1); draw(i, B, a, t, 20 / B.width, 8 / a.width); if (t < 1 && !npOpen()) return raf = requestAnimationFrame(f); body.remove('genie'); }; f(t0); }).observe($('#npv'), { attributes: true, attributeFilter: ['class'] }); }

  // ---------- 7 Icon swap: play i pauza se zamute jedno u drugo ----------
  for (const b of [$('#play'), $('#npvPlay')]) { const D = 300, key = () => b.querySelector(':scope>svg path')?.getAttribute('d'); let k = key(), at = -D, old = b.innerHTML, cur = old;
    const run = () => { const past = performance.now() - at, n = b.firstElementChild, g = document.createElement('span'); if (past >= D || !n) return; g.className = 'icg'; g.innerHTML = old; b.append(g); const o = { duration: D, easing: 'ease-out', fill: 'both' };
      const y = [n.animate([{ opacity: 0, filter: 'blur(6px)', transform: 'scale(.45)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { ...o, fill: 'backwards' }), g.animate([{ opacity: 1, filter: 'blur(0)', transform: 'none' }, { opacity: 0, filter: 'blur(6px)', transform: 'scale(.45)' }], o)];
      y.forEach(a => a.currentTime = past); y[1].onfinish = () => g.remove(); };
    const w = new MutationObserver(() => { const q = key(); if (q !== k) { old = cur; cur = b.innerHTML; k = q; at = performance.now(); if (b.offsetParent) b.animate([{ scale: 1 }, { scale: '1.14 .86' }, { scale: '.94 1.07' }, { scale: 1 }], { duration: 400, easing: 'ease-out' }); } run(); w.takeRecords(); }); w.observe(b, { childList: true }); }

  // ---------- 8 Odometer: znamenke se vrte na novi broj ----------
  function roll(e, a, b, ms = 900) {
    const A = [...a].filter(c => /\d/.test(c)), B = [...b], n = B.filter(c => /\d/.test(c)).length, up = +A.join('') <= +B.filter(c => /\d/.test(c)).join(''); let k = 0; e.textContent = '';
    for (const c of B) { if (!/\d/.test(c)) { e.append(c); continue; } const p = A[A.length - n + k++] ?? '0', o = document.createElement('span'); if (p === c) { e.append(c); continue; }
      o.className = 'od'; const l = [+p]; while (l.at(-1) !== +c) l.push((l.at(-1) + (up ? 1 : 9)) % 10); if (!up) l.reverse(); o.innerHTML = `<s>${c}</s><i>${l.map(d => `<u>${d}</u>`).join('')}</i>`; e.append(o);
      const end = `translateY(${-100 * (l.length - 1) / l.length}%)`, z = { transform: 'none' }, f = { transform: end }, d = ms + (ms > 500 ? k * 90 : 0);
      o.lastChild.animate(up ? [z, f] : [f, z], { duration: d, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }); o.lastChild.animate([{ filter: 'blur(2.5px)' }, { filter: 'blur(1.5px)', offset: .4 }, { filter: 'blur(0)' }], { duration: d * .8 }); }
    const t = e.lastChild; setTimeout(() => { if (t && t.parentNode === e) e.textContent = b; }, ms + (ms > 500 ? n * 90 : 0) + 40);
  }
  { let was = ''; // jednom po otvaranju ekrana, ne pri svakom osvježavanju popisa
    new MutationObserver(() => { if (view === was) return; const s = $('#list').querySelectorAll('.stat b'), g = $('#list').querySelectorAll('.chips>button,.qchips>button,.qmood>button,.tools>*'); if (!s.length && !g.length) { if (!$('#list > .lskel')) was = ''; return; } was = view;
      s.forEach(b => roll(b, '', b.textContent)); stagger(g); }).observe($('#list'), { childList: true });
    new MutationObserver(() => { const b = $('#infoBody .inum>b'); if (b && !b.dataset.r) { b.dataset.r = 1; roll(b, '', b.textContent, 1100); } }).observe($('#infoBody'), { childList: true, subtree: true });
    for (const [i, o] of [['#xfade', '#xfadeV'], ['#scGain', '#scGainV']]) { let last = ''; $(i).addEventListener('pointerdown', () => last = $(o).textContent); $(i).addEventListener('keydown', () => last = $(o).textContent);
      $(i).addEventListener('input', () => { const b = $(o).textContent; if (last && last !== b && /\d/.test(b)) roll($(o), last, b, 260); last = b; }); } }

  // ---------- 9 Icon to search bar: povećalo doleti i raširi se u tražilicu ----------
  { const q = $('#q'); let off = q.classList.contains('hidden');
    new MutationObserver(() => { const h = q.classList.contains('hidden'); if (h === off) return; off = h; if (h) return;
      const r = q.getBoundingClientRect(), s = $(narrow() ? '.tabs [data-tab=search] svg' : '.nav[data-view=search] svg'), b = s.getBoundingClientRect(); if (!r.width) return; const o = 'inset(0 0 0 0 round 99px)', z = `inset(0 calc(100% - ${r.height}px) 0 0 round 99px)`, go = seen(b) ? 260 : 0;
      q.animate([{ clipPath: z, opacity: 0 }, { clipPath: z, opacity: 1, offset: .15 }, { clipPath: o, opacity: 1 }], { duration: 620, delay: go, easing: OUT, fill: 'backwards' });
      if (!go) return; const f = s.cloneNode(true); f.classList.add('magfly'); document.body.append(f); const x = r.left + 14, y = r.top + r.height / 2 - 10, mx = (b.left + x) / 2 + (b.left < innerWidth / 2 ? 50 : -50);
      f.animate(Array.from({ length: 17 }, (_, i) => { const p = i / 16, v = 1 - p; return { transform: `translate(${v * v * b.left + 2 * v * p * mx + p * p * x}px,${v * v * b.top + 2 * v * p * (y + 40) + p * p * y}px) scale(${1 + Math.sin(p * Math.PI) * .5})`, opacity: p === 1 ? 0 : 1 }; }), { duration: 360, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.finally(() => f.remove());
    }).observe(q, { attributes: true, attributeFilter: ['class'] }); }

  // ---------- 10 Ring to checkbox: krug se zatvori, ispuni i nacrta kvačicu ----------
  { const ring = c => `<svg class="rck ${c}" viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="11"/><circle class="r" cx="12" cy="12" r="10"/><path d="m7.5 12.4 3 3 6-6.4"/></svg>`, t = $('#toast');
    const w = new MutationObserver(() => { if (t.matches('.ok.on') && !t.querySelector('.rck')) { t.insertAdjacentHTML('beforeend', ring('go')); w.takeRecords(); } }); w.observe(t, { childList: true, attributes: true, attributeFilter: ['class'] });
    const d = $('#dkStatus'), v = new MutationObserver(() => { const s = d.textContent, c = s === T('Checking…') ? 'wait' : s.startsWith(T('Key works ✓')) ? 'go' : ''; if (c) d.insertAdjacentHTML('beforeend', ring(c)); v.takeRecords(); }); v.observe(d, { childList: true }); }
}
