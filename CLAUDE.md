# Countdown – pokyny pro Claude

Matematická hra na čas: hráč dostane několik čísel a pomocí početních operací z nich má složit
zadané cílové číslo. Webová aplikace (PWA), kterou jde z prohlížeče nainstalovat na plochu
v iOS i Androidu a která funguje offline. Bez build kroku a bez npm.

„Countdown“ je pracovní název repa. Princip „z čísel slož cíl“ je obecný, ale **nepřebírej nic
konkrétního z existujících her a pořadů** – název, vzhled, znělky ani přesná pravidla. Název
zobrazený v aplikaci je na jednom místě (`manifest.webmanifest` a `APP_NAME` v `js/data.js`),
aby šel snadno změnit.

## Pravidla hry

1. Zadání tvoří **N čísel** a **cíl**. Hráč čísla spojuje operacemi, dokud nezbude jediné číslo
   rovné cíli.
2. **Každé číslo se použije právě jednou** (jde o uspořádání všech čísel, ne o výběr části).
   Výchozí volba; je to jeden přepínač `useAll` v definici obtížnosti.
3. Mezivýsledky jsou vždy **kladná celá čísla**: dělit lze jen beze zbytku, odčítat jen větší
   mínus menší. Nepovolený tah se neprovede a dlaždice se krátce zatřese – žádné chybové okno.
4. **Každé zadání má řešení.** Generátor ho ověřuje řešičem; zadání bez řešení je chyba.
5. Hra je **na čas**: stopky běží od zobrazení čísel. Volná hra má navíc limit podle obtížnosti;
   po vypršení se ukáže jedno z řešení.

### Zadávání řešení (krok po kroku, bez závorek)

Čísla jsou dlaždice. Hráč klepne na číslo, na operaci a na druhé číslo – obě dlaždice se sloučí
do jedné s výsledkem. Opakuje, dokud nezbude jedna dlaždice. Tím odpadá psaní výrazu a závorek
a ovládání vyhovuje palci na telefonu.

- Pod dlaždicemi je seznam provedených kroků (`7 × 8 = 56`).
- **Zpět** vrátí poslední krok, **Znovu** vrátí všechny. Čas běží dál.
- Shoda poslední dlaždice s cílem ukončí kolo okamžitě, bez potvrzování.

### Obtížnosti (výchozí hodnoty, ladí se v `js/data.js`)

| Obtížnost | Čísel | Operace | Cíl | Limit |
|---|---|---|---|---|
| Lehká | 4 | + − | 10–50 | 60 s |
| Střední | 5 | + − × | 50–300 | 120 s |
| Těžká | 6 | + − × ÷ | 100–999 | 180 s |
| Expert | 6 | + − × ÷ | 100–999, jen zadání s málo řešeními | 240 s |

Obtížnost není dána jen rozsahem čísel, ale **složitostí výpočtu**. Řešič každému zadání spočítá
hodnocení (`rate` v `solver.js`) z těchto údajů: počet různých řešení, nutnost dělení, velikost
největšího mezivýsledku, nutnost „oklik“ (mezivýsledek větší než cíl). Každá obtížnost má
povolený rozsah hodnocení; generátor zkouší kandidáty, dokud jeden nevyhoví.

### Nastavení

- **Povolené operace** (+ − × ÷, aspoň jedna zapnutá) – platí pro volnou hru a překrývá výchozí
  operace obtížnosti. Generátor tvoří jen zadání řešitelná povolenými operacemi.
- Zvuk, vibrace, časový limit volné hry (zapnuto/vypnuto), přezdívka pro tabulku.
- Nastavení se **netýká čísla dne** – to má pravidla pevná.

### Číslo dne

- **Jedno zadání denně, stejné pro všechny**, vždy v obtížnosti Expert se všemi čtyřmi operacemi.
- Vzniká deterministicky z data: seed = datum `RRRR-MM-DD` v pásmu **Europe/Prague** (ne místní
  čas zařízení) + verze generátoru `GEN_V`. Nové zadání o půlnoci pražského času.
- **Jeden pokus denně.** Rozehraný pokus se ukládá, zavření aplikace čas nezastaví.
- Výsledek: čas do vyřešení. Bez limitu, ale po 10 minutách se pokus uzavře jako nevyřešený.
- **Tabulka nejlepších** je jen pro číslo dne: pořadí podle času, zobrazuje dnešek a včerejšek,
  vlastní řádek je zvýrazněný. Volná hra má jen místní statistiky v zařízení.
- Výsledek jde sdílet (Web Share API, jinak kopie do schránky) jako krátký text bez prozrazení
  řešení: datum, čas, počet kroků zpět.

## Jak pracovat (šetři kód i tokeny)

1. **Než něco napíšeš, najdi, jestli to už neexistuje.** Pomocné funkce patří do `js/util.js`.
2. **Nejmenší změna, která funguje.** Žádné refaktory ani „úklid“, o které nikdo nežádal.
3. **Žádné závislosti, frameworky ani build nástroje.** Čisté HTML, CSS a JS; aplikace se nasazuje
   tak, jak leží v repu.
4. **Čísla laď v datech, ne v kódu.** Obtížnosti, limity a rozsahy hodnocení jsou v `js/data.js`.
5. Nikdy nečti `icons/` (binárky).
6. Když zadání jde udělat jednodušeji, než bylo popsáno, řekni to dřív, než začneš psát.

## Struktura

Soubory vznikají postupně – když soubor ještě neexistuje, založ ho podle tohoto rozdělení.
Kód jsou **ES moduly** (`<script type="module">`), stejné soubory načítá prohlížeč, testy v Node
i server. Všechny cesty jsou **relativní** (`./js/app.js`), aby aplikace běžela i v podadresáři.

- `index.html` – jedna stránka, obrazovky jako `<section>` přepínané třídou.
- `manifest.webmanifest`, `sw.js`, `icons/` – viz PWA.
- `css/style.css` – jeden soubor, barvy a rozměry jako CSS proměnné, světlý i tmavý režim.
- `js/data.js` – `APP_NAME`, `GEN_V`, tabulka `LEVELS`, limity, texty.
- `js/util.js` – `rng(seed)` (mulberry32), hash řetězce na seed, formát času, datum v Praze.
- `js/solver.js` – `solve(nums, target, ops)` (najde řešení jako seznam kroků), `rate(...)`.
  Čistá funkce, jen celá čísla.
- `js/gen.js` – `generate(level, ops, rand)` a `daily(dateStr)`. Náhoda **jen přes předaný `rand`**.
- `js/game.js` – `class Game`: stav kola (dlaždice, kroky, zpět, výhra, vypršení). Nezná DOM ani
  čas zařízení – čas dostává zvenku, aby šla testovat v Node.
- `js/store.js` – localStorage. `js/api.js` – volání serveru tabulky.
- `js/ui.js` – vykreslení obrazovek a vstup. `js/app.js` – start, registrace service workeru.
- `server/` – backend tabulky (viz Tabulka nejlepších). `tests/` – testy.

## PWA (instalace a offline)

- `manifest.webmanifest`: `name`, `short_name`, `start_url: "./"`, `scope: "./"`,
  `display: "standalone"`, `orientation: "portrait"`, barvy, ikony 192 a 512 px + `maskable`.
- iOS manifest čte jen zčásti, proto v `index.html` navíc: `apple-touch-icon` (180 px),
  `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `theme-color`,
  `viewport` s `viewport-fit=cover`.
- **Service worker** (`sw.js`): při instalaci uloží do cache seznam všech souborů aplikace,
  odpovídá z cache a na pozadí ji obnovuje. Požadavky na server tabulky necachuje.
  **Při každé změně souborů aplikace zvyš `CACHE_V` v `sw.js`** – jinak nainstalované aplikace
  zůstanou na staré verzi. Nový soubor = přidat do seznamu v `sw.js`.
- Nová verze se nenačítá uprostřed kola; nabídne se nenápadnou lištou „K dispozici je nová verze“.
- Instalace: Android/Chrome – tlačítko „Nainstalovat“ napojené na `beforeinstallprompt`.
  iOS/Safari tuto událost nemá – místo tlačítka krátký návod (Sdílet → Přidat na plochu).
  V režimu `standalone` se nic z toho nezobrazuje.
- Vyžaduje **HTTPS** (localhost je výjimka). Nasazení jako statické soubory.

## Rozhraní

- **Na výšku, pro jednu ruku.** Cíl a čas nahoře, dlaždice uprostřed, operace a Zpět/Znovu dole
  v dosahu palce. Dotykové cíle nejméně 48 px, mezi nimi mezera.
- Výška přes `100dvh`, okraje přes `env(safe-area-inset-*)`. Vypnout dvojité klepnutí pro zoom
  (`touch-action: manipulation`), výběr textu a dlouhý stisk na dlaždicích.
- Funguje i na počítači: klávesy číslic vybírají dlaždice podle pořadí, `+ - * /` operace,
  Backspace zpět.
- Stopky se počítají z časových značek (`performance.now()`), ne přičítáním v intervalu –
  interval jen překresluje. Po návratu z pozadí musí čas sedět.
- Animace krátké (do 200 ms) a respektují `prefers-reduced-motion`.
- Texty česky, v **neutrálním tónu**: bez vykřičníků, žertů a oslovování hráče
  („Vyřešeno za 0:42“, „Čas vypršel“, „Dnešní číslo je již odehráno“).

## Generátor a řešič

- **Determinismus:** stejný seed dá na každém zařízení stejné zadání. Žádné `Math.random()`,
  `Date` ani desetinná čísla v `solver.js`, `gen.js` a `game.js`.
- Řešič: rekurzivní slučování dvojic s memoizací podle setříděné množiny čísel. Pro 6 čísel musí
  doběhnout do zhruba 100 ms na telefonu; generování zadání do 500 ms, jinak ho přesuň do Web
  Workeru.
- **Změna generátoru nebo řešiče mění číslo dne.** Po každé takové změně zvyš `GEN_V`; server
  přijímá jen výsledky s aktuální verzí. Nevydávej takovou změnu bez důvodu.

## Tabulka nejlepších (server)

Statická stránka sdílenou tabulku neudrží, je potřeba malý backend. Výchozí návrh: jedna
serverless funkce s databází (Cloudflare Worker + D1) ve složce `server/`. **Volba hostingu je
otevřená – před založením se zeptej.**

- `POST /start {date, player}` – server uloží čas začátku pokusu. Druhý start téhož hráče
  v témže dni vrátí původní čas.
- `POST /finish {date, player, name, steps, genV}` – server sám vygeneruje zadání dne (importuje
  `js/gen.js`), **přehraje kroky a ověří je**, čas spočítá ze svého času startu. Klientem
  hlášený čas se nepoužívá.
- `GET /board?date=` – prvních 50 a pozice hráče.
- Bez účtů: `player` je náhodné id vytvořené při prvním spuštění a uložené v zařízení, `name`
  přezdívka (2–16 znaků, ořezat, filtrovat znaky). Žádné osobní údaje.
- **Offline:** číslo dne jde hrát i bez připojení (zadání vzniká v zařízení), ale výsledek se
  do tabulky nezapočítá a hráč se to dozví před začátkem pokusu.
- Adresa serveru je jedna konstanta v `js/api.js`. Žádné klíče ani tajné údaje v repu.

## Ukládání (localStorage)

Klíče `cd-set` (nastavení), `cd-stats` (statistiky volné hry podle obtížnosti: odehráno,
vyřešeno, nejlepší a průměrný čas), `cd-daily` (podle data: stav pokusu, kroky, čas, série dnů),
`cd-player` (id a přezdívka). Přístup vždy v `try/catch`; při změně formátu doplň chybějící pole
výchozí hodnotou, uložená data nemaž.

## Spuštění a ověření

- `python3 -m http.server 8080` a otevřít `http://127.0.0.1:8080/`.
- **Po změně logiky nebo dat spusť `node tests/run.js`** (bez prohlížeče, bez npm):
  - řešič najde řešení u známých zadání a správně ohlásí neřešitelná,
  - 200 vygenerovaných zadání na každou obtížnost a kombinaci operací má řešení, používá jen
    povolené operace a hodnocením spadá do rozsahu obtížnosti,
  - `daily('2026-01-01')` dá dvakrát totéž a odpovídá hodnotě uložené v testu (hlídá `GEN_V`),
  - `Game` odmítne nepovolené tahy, zpět vrací stav přesně, výhra se pozná.
- Po změně rozhraní, manifestu nebo service workeru spusť `node tests/browser.js` (Playwright
  s Chromiem, zobrazení telefonu): odehraje kolo, zkontroluje manifest a registraci service
  workeru, načtení offline, chyby v konzoli a pořídí snímek. Na snímek se podívej.
- **Když opravíš chybu nebo přidáš funkci, přidej k tomu test.**

## Pořadí prací

1. Řešič, generátor, `Game` a jejich testy.
2. Herní obrazovka: dlaždice, operace, zpět, stopky, výsledek. Volná hra ve čtyřech obtížnostech.
3. Nastavení (operace, zvuk, limit), místní statistiky.
4. PWA: manifest, ikony, service worker, instalace, offline.
5. Číslo dne v zařízení (jeden pokus, uložení, sdílení výsledku).
6. Server a tabulka nejlepších.

## Vydání verze

- Zvyš `CACHE_V` v `sw.js` a verzi zobrazenou v nastavení (`APP_V` v `js/data.js`).
- Commit ve stylu `1.2: krátký popis změn`.
- Změna viditelná pro hráče patří i do `README.md` (česky).

## Styl

- Texty v aplikaci, komentáře, README i commity česky. Texty v aplikaci neutrálně.
- Krátké názvy, kompaktní kód, sekce oddělené `// ---------- název ----------`.
