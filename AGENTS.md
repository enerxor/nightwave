# Upute za rad na Nightwaveu

Nightwave je Spotify i SoundCloud player u pregledniku: https://nightwave.cekistudio.com. Čisti HTML, CSS i JavaScript, bez frameworka i builda.
Vlasniku odgovaraj na hrvatskom, kratko i jednostavno. Komentari u kodu su na hrvatskom.

Cloudflare Pages objavljuje svaku datoteku iz repozitorija (osim `functions/` i `_headers`), i ovu, čak i kad je repozitorij privatan. Vlasnikovo ime ne smije biti ni u jednoj datoteci ni commitu; commiti idu kao `enerxor <noreply@anthropic.com>`. Nikad ne spremaj ključeve, tokene, lozinke ni privatne adrese. Spotify Client ID u `app.js` nije tajna.

## Prvo ovo: odakle dolazi kod

`app.js`, `style.css` i `index.html` zajednički su s Windows (exe) i Android (APK) verzijom, čiji je izvor na vlasnikovu računalu. Nove verzije se odande kopiraju ovamo. Promjena napravljena samo ovdje nestat će pri idućem kopiranju, pa prije rada pitaj vlasnika treba li je unijeti i u izvor na računalu.

Pri kopiranju nove verzije s računala sačuvaj:
- redak s `DK = ''` pri vrhu `app.js`
- `404.html`, `_headers`, `functions/` i ovu datoteku
- komentare bez vlasnikova imena: izvor na računalu ga još ima, a `app.js` je javan, pa ga pri kopiranju zamijeni s „vlasnik“
- `anim.js`, `anim.css` i njihova dva retka u `index.html`, dok ih nema u izvoru na računalu
- stranicu bez Netlifyjeve skripte za oznaku „Powered by Netlify“

## Objava

- Push na `main` odmah objavljuje uživo (Cloudflare Pages, projekt `nightwave`, bez build naredbe; minuta do dvije). Pushaj samo kad vlasnik to kaže. Prije rada napravi `git pull`.
- Ne seli hosting na Netlify: vlasnik ne želi njihovu oznaku ni na jednoj javnoj stranici.
- Service worker drži staru verziju dok se ne promijeni ime spremnika. Zato uz svaku promjenu aplikacije:
  - promijeni `C` na vrhu `sw.js`
  - podigni broj verzije u `index.html` (svi `?v=`) i `pwa.js` (`/ping` i `version`)
- Adresa mora ostati `https://nightwave.cekistudio.com/`. Na nju su vezani Spotify prijava (Redirect URI) i DistroKids proxy.

## Kako je složeno

| Što | Čemu služi |
|---|---|
| `index.html` | kostur sučelja |
| `app.js` | sva logika, podijeljena naslovima `// ---------- Ime ----------` |
| `style.css` | izgled |
| `anim.js`, `anim.css` | sedam animacija; učitavaju se nakon `app.js` i samo ga dopunjuju, pa ih treba prenijeti i u izvor na računalu |
| `pwa.js` | učitava se prije `app.js`; u pregledniku zamjenjuje ono što inače radi exe ili Android aplikacija |
| `sw.js` | otvaranje bez mreže i dohvat naslovnica s CORS-om |
| `functions/api/` | Cloudflare Pages funkcija za DistroKids |
| `dk-proxy/` | stara Netlify inačica iste funkcije, više se ne koristi |

- Ono što vrijedi samo za preglednik stavljaj u `pwa.js`, da zajedničke datoteke ostanu iste.
- `app.js` je velik. Traži po naslovima odjeljaka i mijenjaj samo što treba, bez preslagivanja.
- Podaci korisnika su u `localStorage` pod `nw_*`. Ne mijenjaj im ime ni oblik bez prijelaza, jer bi ljudi izgubili postavke, playliste i statistiku.
- Engleski je zadani jezik, a hrvatski prijevod je u `HR` u `app.js`. Ključ je engleski tekst, pa novi tekst dodaj i ondje.
- Spotify ograničava broj zahtjeva (greška 429). Koristi postojeće `sp()` i spremanje odgovora, ne dodaji nove upite u petlji.

## Proba na /temp2/

`temp2/` je probna kopija (nightwave.cekistudio.com/temp2/). Koristi sve datoteke iz korijena, a dodaje samo svoje:
- `t2.js`: samo za probu, ne seli se. Čita podatke i prijavu glavne aplikacije, a svoje promjene drži u kartici. Nikad ne osvježava Spotify token, jer bi to odjavilo glavnu aplikaciju.
- Uz promjenu podigni `?v=` u `temp2/index.html`. Promijeni li se `index.html` u korijenu, prenesi to i ovamo.

## DistroKids

- `distro.kids` ne dopušta pozive iz preglednika, pa idu kroz `functions/api/[[path]].js` na istoj domeni, koja se objavljuje zajedno sa stranicom. Stari Netlify projekt `nightwave-dk` ne briši bez vlasnika.
- Funkcija propušta samo popis adresa u `PATHS`. Na localhostu je nema, pa DistroKids ondje radi samo kroz `server.py`.
- Ključ upisuje svaki korisnik u Postavke i ostaje u njegovu pregledniku. Nikad ga ne ugrađuj u kod, proxy ili repozitorij i ne ispisuj ga. Isto vrijedi za AI ključ.
- Računi imaju dnevno ograničenje upita. Zato aplikacija pita samo kad se otvori Info. Ne dodaji automatske provjere.

## Dizajn

- Paleta su četiri boje: main, accent, light, dark (`PALS` u `app.js`). U CSS-u koristi varijable, ne stalne boje. Zadana tema: `#896ede`, `#4fd8ff`, `#c4b5f0`, `#361968`.
- Accent ide na glavnu radnju. Boju teksta na njemu računa `setPal`.
- Promijeniš li temu koja postoji i na cekistudio.com (Nightwave, Gaming, Streetwear, Sport, Sweet, Still Waters), treba je promijeniti i u `enerxor/cekistudio`.
- Dodirne površine barem 44 px, kontrast teksta barem 4.5, bez vodoravnog skrolanja na mobitelu.
- Vlasnik želi vidljive animacije, ali glatke: animiraj samo `transform` i `opacity`.

## Provjera prije objave

Pokreni `python -m http.server 8000` i otvori `http://127.0.0.1:8000`. Bez prijave se vidi samo početni ekran, a prijava lokalno radi samo ako je ta adresa upisana među Redirect URI u Spotify Developer Dashboardu. Provjeri širine 360, 390 i 1440 i konzolu bez grešaka. Vlasniku reci što nisi mogao isprobati.
