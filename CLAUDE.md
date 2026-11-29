# Braindamage – pokyny pro Claude

Dvě hry na čas v jedné aplikaci, každá na vlastní kartě: **Čísla** (z daných čísel složit pomocí
početních operací cílové číslo) a **Slova** (z daných písmen složit co nejdelší slovo). Obě mají
volnou hru a jedno společné zadání dne s výsledky přátel. Webová aplikace (PWA), kterou jde z prohlížeče nainstalovat na plochu
v iOS i Androidu a která funguje offline. Bez build kroku a bez npm. Pro Android je navíc
**aplikace (APK)** stejným postupem jako hra Osadníci (repo Katan): tytéž soubory hry ve WebView,
sestavení přes GitHub Actions, aktualizace z vydání na GitHubu (viz Android aplikace).

Aplikace i repo se jmenují **Braindamage** (původní pracovní název repa byl Countdown – nikde
ho nepoužívej). Název zobrazený v aplikaci je na jednom místě (`manifest.webmanifest` a `APP_NAME` v `js/data.js`),
aby šel snadno změnit.

Úvodní obrazovka: dvě karty (Čísla, Slova), u každé volná hra a zadání dne; dále nastavení
a volba jazyka. Obě hry sdílejí vzhled, stopky, výsledkovou obrazovku, statistiky a tabulku –
**co jde, piš jednou pro obě** (viz Struktura).

## Čísla – pravidla

1. Zadání tvoří **N čísel** a **cíl**. Hráč čísla spojuje operacemi, dokud nezbude jediné číslo
   rovné cíli.
2. **Každé číslo se použije právě jednou** (uspořádání všech čísel, ne výběr části). Pravidlo
   bylo krátce volnější (stačila část čísel) a zadavatel ho vrátil – nevolni ho bez zadání.
   Zadané číslo se nikdy nerovná cíli (generátor takové zadání vyřadí).
3. Mezivýsledky jsou vždy **kladná celá čísla**: dělit lze jen beze zbytku, odčítat jen větší
   mínus menší. Nepovolený tah se neprovede a dlaždice se krátce zatřese – žádné chybové okno.
4. **Každé zadání má řešení.** Generátor ho ověřuje řešičem; zadání bez řešení je chyba.
5. Hra je **na čas**: stopky běží od zobrazení čísel. Volná hra má navíc limit podle obtížnosti;
   po vypršení se ukáže jedno z řešení.

### Zadávání řešení (krok po kroku, bez závorek)

Čísla jsou dlaždice. Hráč klepne na číslo, na operaci a na druhé číslo – obě dlaždice se sloučí
do jedné s výsledkem. Opakuje, dokud nezbude jedna dlaždice. Tím odpadá psaní výrazu a závorek
a ovládání vyhovuje palci na telefonu.

- **Dva řádky:** nahoře zadaná čísla na pevných místech – použité číslo zmizí a jeho místo
  zůstane prázdné (čísla pod prstem neposkakují). Pod nimi řádek mezivýsledků v pořadí vzniku;
  nový výsledek zůstane vybraný pro další krok. Klávesy 1–9 počítají viditelné dlaždice zleva,
  nejdřív horní řádek.
- Pod dlaždicemi je seznam provedených kroků (`7 × 8 = 56`).
- **Zpět** vrátí poslední krok, **Znovu** vrátí všechny. Čas běží dál.
- Poslední dlaždice rovná cíli ukončí kolo okamžitě, bez potvrzování.

### Volba zadání: obtížnost, velikost čísel, operace (hodnoty v `js/data.js`)

Hráč v menu volí tři věci nezávisle; volby se ukládají do `bd-set` (`numLevel`, `numSize`, `ops`).

| Obtížnost | Čísel | Výběr z kandidátů | Limit |
|---|---|---|---|
| Lehká | 4 | nejvíc cest k řešení (`rank` 0) | 60 s |
| Střední | 5 | `rank` 35 | 120 s |
| Těžká | 6 | `rank` 70 | 180 s |
| Expert | 6 | nejméně cest (`rank` 100) | 240 s |

| Velikost | Čísla | Cíl |
|---|---|---|
| Malá | 1–10 | 10–99 |
| Střední | 1–10 a jedno z 12, 15, 20, 25 | 30–300 |
| Velká | 1–12 a dvě z 15, 20, 30, 40, 60, 80 | 100–999 |

Operace: + − × ÷ libovolně, ale aspoň + nebo × musí zůstat zapnuté (`opsValid`); jen s − a ÷
zadání spolehlivě nevznikají. Menu vypnutí poslední z nich nedovolí a ukáže hlášení.

Obtížnost se neměří pevnými hranicemi (ty by pro každou kombinaci velikosti a operací vycházely
jinak), ale **pořadím**: generátor (`generate(numConfig(level, size, ops), rand)`) posbírá
`NUM_CANDIDATES` (8) řešitelných zadání s cílem v rozsahu, seřadí je podle `paths` z řešiče
(`analyze` – počet různých cest stavy k cíli; méně cest = těžší) a vezme to na pozici `rank`.
Cíl je výsledek posledního tahu náhodného odehrání, které spojilo všechna čísla; když
s omezenými operacemi v rozsahu nevychází, vezme se i cíl mimo rozsah (do 999 999). Zadání tak
vznikne vždy. Prakticky se to stane jen u velkých čísel se zapnutým jen ×: součin všech čísel
je pak vždy statisícový. `minDiv` a `minMax` z řešiče jsou připravené pro ladění.

### Číslo dne

Tři obtížnosti (`NUM_DAILY`), vždy všechny čtyři operace – volby z menu se ho netýkají:
Lehká = obtížnost Lehká, malá čísla (4 čísla), limit 15 min; Střední = Střední, střední čísla
(5 čísel), 20 min; Těžká = Expert, velká čísla (6 čísel), 30 min – původní číslo dne. Výsledek:
čas do vyřešení; po vypršení limitu se pokus uzavře jako nevyřešený.
Společná pravidla viz Zadání dne.

## Slova – pravidla

1. Zadání tvoří **N písmen**. Hráč z nich skládá slovo; každou dlaždici lze použít nejvýš jednou,
   všechna písmena použít nemusí.
2. Cílem je **co nejdelší slovo**, které je ve slovníku zvoleného jazyka. Nejkratší uznané slovo
   má 3 písmena.
3. Kolo trvá do vypršení limitu. Během něj lze **odeslat libovolný počet slov**; počítá se
   nejdelší uznané. Hráč může kolo ukončit dřív tlačítkem „Hotovo“.
4. Výsledek kola: délka nejlepšího slova a čas, kdy bylo odesláno. Po skončení se ukáže nejdelší
   možné slovo (nebo několik stejně dlouhých) a seznam odeslaných slov.
5. **Písmena jsou náhodná** (zadavatel nechtěl stavět zadání kolem jednoho slova); aplikace
   sama najde, co z nich jde složit nejdelšího. Aby zadání nevyšlo chudé, losuje se znovu, dokud
   z písmen nejde složit běžné slovo požadované délky (viz níže).

### Volná hra: výběr písmen hráčem

Ve volné hře si hráč písmena volí sám: tlačítka **Souhláska** a **Samohláska**, každé klepnutí
přidá náhodné písmeno daného druhu (podle četnosti, nejvýš 2 stejná – `pickLetter`). Nejméně
`PICK_MIN` (2) souhlásky a 2 samohlásky – tlačítko druhu, který by minimum znemožnil, se vypne
(`canPick`). Čas začne běžet až po posledním písmeni. Obtížnost určuje počet písmen (7 / 8 / 10).
Slovo dne, úrovně a zápas dvou hráčů mají písmena losovaná generátorem (`letters`), protože
všichni musí mít stejná písmena.

### Zadávání

Písmena jsou dlaždice dole, nad nimi řádek skládaného slova. Klepnutí na dlaždici ji přidá na
konec slova, klepnutí na písmeno ve slově ho vrátí. Tlačítka: **Smazat** (vše zpět), **Zamíchat**
(přeskládá dlaždice, pomáhá vidět jiná slova), **Odeslat**.

- Neuznané slovo: řádek se krátce zatřese a zobrazí se „Slovo není ve slovníku“. Žádná penalizace.
- Uznané slovo se zapíše do seznamu pod dlaždicemi s délkou; nejlepší je zvýrazněné.
- Na počítači: psaní na klávesnici vybírá dlaždice, Enter odešle, Backspace vrátí písmeno.

### Písmena a jazyk

- **Čeština:** písmena s diakritikou jsou samostatné dlaždice (`a` a `á` jsou různá písmena),
  `ch` se skládá ze dvou dlaždic `c` + `h`. Slovo se porovnává přesně včetně diakritiky.
- **Angličtina:** 26 písmen bez diakritiky.
- Vše malými písmeny v kódu a datech; velká písmena jsou jen věc zobrazení (CSS).
- Generátor (`letters` ve `words.js`): losuje písmena podle četnosti v jazyce (tabulka v
  `data.js`) s hlídáním podílu samohlásek a nejvýš 2 stejnými písmeny. Pak najde nejdelší
  **běžná** slova (`dict/<jazyk>-common.txt`), která z nich jdou složit; když jejich délka L není
  v rozsahu `goal` obtížnosti, losuje znovu (běžně jednotky pokusů, do 0,1 s). Vrací písmena,
  L a tato běžná slova (`goal`). Ze slovníku může jít složit i delší, méně běžné slovo – uzná se.

### Obtížnosti (výchozí hodnoty)

| Obtížnost | Písmen | Nejdelší běžné slovo | Limit |
|---|---|---|---|
| Lehká | 7 | 5–7 písmen | 90 s |
| Střední | 8 | 6–8 písmen | 75 s |
| Těžká | 10 | 7–10 písmen | 60 s |

### Slovník

Ověření slova probíhá **v zařízení proti přibalenému seznamu slov**, ne dotazem na cizí službu:
funguje offline, je okamžité a stejný seznam použije server při kontrole výsledků dne.

- `dict/cs.txt`, `dict/en.txt` – jedno slovo na řádek, malá písmena, seřazeno, jen slova délky
  3 až 10 písmen. Načítají se až při prvním otevření karty Slova v daném jazyce a ukládají se
  do cache service workeru. V paměti jako `Set`.
- **Zdroje:** čeština – hunspell `cs_CZ` z LibreOffice (GPL-2), angličtina – hunspell `en_US`
  ze SCOWL (volná licence s upozorněním na autora), výběr běžných slov podle četnosti z wordfreq
  (CC BY-SA 4.0). Podrobnosti, licence a postup vytvoření jsou v `dict/README.md`, stručně i na
  obrazovce „O aplikaci“ (text `aboutText`). Oficiální turnajové seznamy (scrabble) jsou chráněné
  a nepoužívají se. **Jiný zdroj nebo jinou licenci před přibalením ověř a potvrď s uživatelem.**
- Velikost: `cs.txt` asi 105 000 slov (1,1 MB, při přenosu komprimovaně asi 320 kB), `en.txt`
  asi 48 000 slov; běžných slov je v každém jazyce kolem 12–14 tisíc.
- **Které tvary platí:** v první verzi jen **základní tvary** (1. pád jednotného čísla,
  infinitiv, 1. stupeň), bez vlastních jmen a zkratek. Je to jednoduché pravidlo a malý soubor.
  Rozšíření na všechny tvary je možné později (seznam se vygeneruje znovu, soubor bude výrazně
  větší). Pravidlo je popsané v nápovědě hry.
- Seznamy se **neupravují ručně**. Vytváří je `tools/dict.js` (Node, bez npm) ze zdrojových
  souborů, které v repu nejsou; skript filtruje délku, znaky, vlastní jména a vulgarismy
  (`tools/blocklist-<jazyk>.txt` – tato slova se neuznávají ani nevybírají jako nosná).
- Soubory v `dict/` nikdy nečti celé – jen `grep` na konkrétní slovo.
- **Změna seznamu mění slovo dne** – po ní zvyš `DICT_V` (obdoba `GEN_V`). Změna seznamů
  slov nebo generátoru písmen vyžaduje i nové vygenerování úrovní (`tools/levels.js`).

### Slovo dne

Jedno zadání denně **pro každý jazyk a obtížnost zvlášť** (různá písmena, oddělené tabulky).
Obtížnosti podle `WORD_DAILY` / `WORD_LEVELS`: Lehká 7 písmen a 90 s, Střední 8 písmen a 75 s,
Těžká 10 písmen a 60 s. **Cíl je přísnější než ve volné hře** (`goal` ve `WORD_DAILY`, zadavatel):
z písmen musí jít složit běžné slovo aspoň ze všech písmen − 2 (Lehká − 1), tedy Lehká 6–7,
Střední 6–8, Těžká 8–10 písmen. Generátor losuje znovu (česká Těžká v průměru 23×, asi 0,1 s
na počítači).

- **Dnešní délky slov přátel se ukážou až po odehrání** vlastního slova dne (viz Přátelé).
- Sdílený text výsledku obsahuje jen datum, délku slova a čas – ne slovo.

## Zadání dne (společné pro Čísla i Slova)

- **Jedno zadání denně v každé ze tří obtížností (Lehká, Střední, Těžká), stejné pro všechny**,
  s pevnými pravidly – nastavení se ho netýká. Obtížnosti jsou kvůli slabším hráčům; volí se na
  kartě v menu (`set.dailyLevel`, výchozí Střední), obtížnost s odehraným číslem i slovem má ✓.
- Vzniká deterministicky z data: seed = datum `RRRR-MM-DD` v pásmu **Europe/Prague** (ne místní
  čas zařízení) + hra + (u slov) jazyk + obtížnost + verze `GEN_V` / `DICT_V`. Těžká obtížnost
  má seed bez obtížnosti (původní tvar), takže se dosavadní zadání dne nezměnila. Nové zadání
  o půlnoci pražského času.
- **Jeden pokus denně na hru a obtížnost** (u slov i na jazyk). Rozehraný pokus se ukládá,
  zavření aplikace čas nezastaví. Do série se počítá dokončené zadání v kterékoli obtížnosti.
- **Výsledky přátel** (viz Přátelé) jsou jen pro zadání dne: dnešek a včerejšek, vlastní řádek
  zvýrazněný. Volná hra má jen místní statistiky v zařízení.
- Výsledek jde sdílet (Web Share API, jinak kopie do schránky) jako krátký text bez prozrazení
  řešení.

## Postup: 200 úrovní

- **200 pevných úrovní**, liché Čísla, sudé Slova (každá úroveň Slov má zadání pro cs i en,
  hraje se v jazyce rozhraní). 10 etap po 20 úrovních; parametry etap jsou v `PROG` v `data.js`:
  Čísla – počet čísel (3→6), velikost, operace, `rank`, limit; Slova – počet písmen (6→10),
  požadovaná délka nejdelšího běžného slova, z kolika nejčastějších slov se „běžná“ berou
  (1 500 → vše), `rank` podle počtu běžných slov maximální délky (víc = lehčí), limit, vzácná
  písmena (`RARE`) až od 4. etapy. Písmena jsou náhodná jako ve volné hře.
- **Úrovně jsou data**, ne generování za běhu: `node tools/levels.js <četnost-cs> <četnost-en>`
  vyrobí `js/levels.js` (četnosti jako pro `tools/dict.js`, viz `dict/README.md`). Pro všechny
  hráče stejné a nemění se s úpravou generátoru nebo slovníku. Nové vygenerování změní už hrané
  úrovně – jen se zadáním uživatele. `tests/run.js` hlídá, že uložená řešení platí a že délka
  nejdelšího slova sedí se slovníkem (po změně slovníku úrovně přegeneruj).
- **Hvězdy** (`progress.js`): Čísla 3 ★ do 30 % limitu, 2 ★ do 60 %, 1 ★ vyřešeno (`NUM_STARS`);
  Slova podle nejdelšího uznaného slova vůči L = délce nejdelšího **běžného** slova úrovně
  (ne nejdelšího slova ze slovníku, to bývá neznámé): L a víc = 3 ★, L − 1 = 2 ★, L − 2 = 1 ★.
  Záhlaví ukazuje „cíl L písm.“; slovo délky aspoň L kolo hned ukončí. Data úrovně Slov:
  `letters`, `L`, `goal` (běžná slova délky L), `best` (nejdelší slova ze slovníku). Ukládá se nejlepší výsledek (`bd-progress`).
- **Odemykání:** další úroveň za aspoň 1 ★; první úroveň další kapitoly (po 10 úrovních) navíc
  za `CHAPTER_NEED` (18) hvězd z 30 v kapitole. Hvězdy patří k číslu úrovně bez ohledu na jazyk.
- Menu: karta Úrovně (součet hvězd, Pokračovat, Všechny úrovně), obrazovka `#levels` s mřížkou
  po kapitolách (`ui-prog.js`). Hraje se na obrazovkách Čísel a Slov přes `playNum`/`playWord`.

## Další režimy a motivace

- **Zadání dne** (`daily.js`, `ui-daily.js`): karta v menu s volbou obtížnosti, Číslo dne a Slovo
  dne (pro jazyk rozhraní). Pokus se založí při otevření (`bd-daily`, klíč `slot(hra, jazyk,
  obtížnost)`: `num`, `word-cs` pro Těžkou, jinak s příponou `-easy` / `-medium`; start v epoch
  ms) – po zavření a návratu běží
  čas dál (`opts.elapsed` v `playNum`/`playWord`), rozehrané Čísla začínají znovu od zadání.
  Série = dny v řadě s aspoň jedním dokončeným zadáním dne. Sdílení: text bez řešení a bez slova.
  Výsledky přátel viz Přátelé.
- **Nápověda** (volná hra a úrovně, ne zadání dne, zápas ani rychlá hra): Čísla – `analyze` z
  aktuálního stavu, předvybere číslo a operaci; Slova – odkrývá písmena nejdelšího běžného slova.
  V úrovních každá nápověda ubere hvězdu (splnění dá aspoň 1 ★).
- **Rychlá hra** (`ui-rapid.js`, `RAPID_*` v `data.js`): 3 minuty, zadání od lehkých po těžší,
  bod za vyřešení (Slova: slovo délky nejdelšího běžného slova); Čísla přeskočí tlačítko
  nápovědy přepnuté na „Přeskočit“, Slova tlačítko Hotovo. Nejlepší skóre ve statistikách.
- **Výzva odkazem** (`challenge.js`, `ui-challenge.js`): po volné hře tlačítko Vyzvat (třetí
  tlačítko výsledku `extra`) sdílí `?c=<base64url JSON>` se zadáním a výsledkem (bez slova);
  soupeř hraje kdykoli, výsledek porovná `compare` z `match.js`, odveta s jeho výsledkem.
  `decode` odkaz kontroluje (rozsahy, znaky abecedy) – neplatný se odmítne.
- **Statistiky a odznaky** (`stats.js`, `ui-stats.js`): obrazovky her ohlásí konec přes
  `events.js` (`onGameEnd({ kind, game, … })`), statistiky (`bd-stats`) a odznaky (`bd-badges`,
  13 kusů v `BADGES`) poslouchají. Nový odznak = položka v `BADGES` + texty `b_<id>`, `bd_<id>`.
- **Zvuky a vibrace** (`sfx.js`): syntetizované přes WebAudio (žádné soubory), přepínače
  v kartě Nastavení (`set.sound`, `set.vibrate`).
- **Úrovně s pravidlem**: každá `RULE_EVERY` (5.) úroveň – Čísla `fast` / `noUndo` / `noAdd`,
  Slova `letter` (povinné písmeno `ch`, L a `goal` jen ze slov s ním) / `fast`. Pravidla přidává
  `tools/levels.js` až po vygenerování ostatních úrovní, které se tím nemění.

## Hra dvou hráčů (online)

- **Zápas na 10 kol**, střídají se Čísla (kola 1, 3, …) a Slova. Oba hráči dostanou stejná
  zadání: zakladatel vylosuje klíč zápasu a pošle ho s obtížností a jazykem; zadání si každý
  vytvoří sám (`roundPuzzle` v `match.js`, Čísla ve workeru). Přes síť jdou jen výsledky kol.
- **Obtížnost se volí při založení** (Lehká, Střední, Těžká) a určuje obě hry (`MATCH.levels`
  v `data.js`): Čísla obtížnost + velikost čísel, všechny operace; Slova obtížnost.
  Slova se hrají v jazyce zakladatele, rozhraní každého hráče zůstává v jeho jazyce.
- **Bodování:** výhra v kole = 1 bod, remíza bez bodu. Čísla: vyhrává, kdo vyřeší dřív; jakmile
  soupeř vyřeší, moje kolo končí jako nevyřešené (už nemůžu vyhrát). Slova: delší slovo, při
  shodě dřív odeslané; kolo končí limitem nebo tlačítkem Hotovo. Časy měří každé zařízení samo.
- **Spojení bez vlastního serveru:** WebRTC přes PeerJS. Veřejný zprostředkovatel `0.peerjs.com`
  jen propojí telefony (id `braindamage-<kód>`), data jdou přímo, případně přes veřejné přenosové
  (TURN) servery PeerJS. Na veřejné služby PeerJS není záruka; když přestanou fungovat, je potřeba
  vlastní zprostředkovatel (adresa v `net.js`, viz `opts()`).
- Kód hry má 5 znaků bez zaměnitelných znaků (`net.js`). Soupeř se připojí kódem nebo odkazem
  `?join=KÓD` (tlačítko Sdílet odkaz). Druhý soupeř se ke stejné hře nepřipojí.
- **Zprávy:** `hello {v}` → `setup {seed, level, lang, v}` / `bad`; `ready`; `res {i, r}`;
  `next {i}`; `bye`. `v` = `GEN_V.DICT_V` – při rozdílu zápas nezačne („různé verze aplikace“).
  **Souhrn kola ukazuje řešení obou hráčů:** u Čísel provedené kroky (výsledek `res` nese
  `steps`), u Slov všechna uznaná slova (`words`) a nejdelší možná slova; když Čísla nevyřešil
  nikdo, i jedno možné řešení. Další kolo začne, až oba potvrdí souhrn kola. Odchod soupeře nebo ztráta spojení vrátí do menu
  s hlášením. Zápas se nikam neukládá.

## Nastavení a jazyk

- **Jazyk: čeština / angličtina**, volba přímo v menu (přepínač CZ / EN), ne schovaná hluboko
  v nastavení. Mění **texty rozhraní i slovník a písmena** hry Slova. Výchozí podle
  `navigator.language`, pak podle uložené volby. Přepnutí uprostřed kola není možné.
- Všechny texty rozhraní jsou v `js/i18n.js` (`T.cs`, `T.en`, funkce `t(klíč)`); **žádný text
  natvrdo v HTML ani v `ui*.js`** (výjimka: název aplikace). V HTML prvek dostane `data-t="klíč"`
  (text) nebo `data-ta="klíč"` (aria-label) a `applyTexts()` ho vyplní. Nový text = oba jazyky
  najednou. Čísla a časy formátuj stejně v obou jazycích.
- **Volby Čísel** (obtížnost, velikost čísel, operace) jsou přímo na kartě Čísla v menu, viz
  „Volba zadání“. Generátor tvoří jen zadání řešitelná povolenými operacemi.
- Zvuk, vibrace, časový limit volné hry Čísla (zapnuto/vypnuto); přezdívka pro přátele je na obrazovce Přátelé.

## Jak pracovat (šetři kód i tokeny)

1. **Než něco napíšeš, najdi, jestli to už neexistuje.** Pomocné funkce patří do `js/util.js`.
2. **Nejmenší změna, která funguje.** Žádné refaktory ani „úklid“, o které nikdo nežádal.
3. **Žádné závislosti, frameworky ani build nástroje.** Čisté HTML, CSS a JS; aplikace se nasazuje
   tak, jak leží v repu. Jediná výjimka je `lib/peerjs.min.js` (PeerJS 1.5.4, MIT, licence
   v `lib/LICENSE-peerjs.txt`) pro hru dvou hráčů – přibalený soubor, ne npm.
4. **Čísla laď v datech, ne v kódu.** Obtížnosti, limity a rozsahy hodnocení jsou v `js/data.js`.
5. Nikdy nečti `icons/` (binárky), celé soubory v `dict/` (statisíce řádků) ani `lib/` (cizí
   minifikovaný kód).
6. Když zadání jde udělat jednodušeji, než bylo popsáno, řekni to dřív, než začneš psát.

## Struktura

Soubory vznikají postupně – když soubor ještě neexistuje, založ ho podle tohoto rozdělení.
Kód jsou **ES moduly** (`<script type="module">`), stejné soubory načítá prohlížeč, testy v Node
i server. Všechny cesty jsou **relativní** (`./js/app.js`), aby aplikace běžela i v podadresáři.
`package.json` obsahuje jen `{"type":"module"}`, aby Node bral soubory jako moduly – žádné
závislosti ani skripty do něj nepřidávej.

- `index.html` – jedna stránka, obrazovky jako `<section>` přepínané třídou.
- `manifest.webmanifest`, `sw.js`, `icons/` – viz PWA.
- `css/style.css` – jeden soubor, barvy a rozměry jako CSS proměnné, světlý i tmavý režim.
- `js/data.js` – `APP_NAME`, `APP_V`, `GEN_V`, `DICT_V`, tabulky obtížností obou her, limity,
  četnosti písmen podle jazyka.
- `js/i18n.js` – texty rozhraní česky a anglicky.
- `js/util.js` – `rng(seed)` (mulberry32), hash řetězce na seed, formát času, datum v Praze.
- `js/solver.js` – `calc(op, a, b)` (výsledek tahu nebo 0 = nepovolený), `analyze(nums, target, ops)`
  (řešení + hodnocení), `solve(...)`. Čisté funkce, jen celá čísla.
- `js/gen.js` – `numConfig(level, size, ops)`, `generate(config, rand)`, `daily(dateStr)`,
  `opsValid(ops)`. Náhoda **jen přes předaný `rand`** (`rng` z `util.js` vrací celá čísla,
  `ri`/`pick`/`shuffle` z nich). 6 čísel se všemi operacemi a velkými čísly trvá na počítači
  0,3–0,4 s (na telefonu několikrát déle) – v rozhraní se generuje ve Web Workeru
  (`js/worker.js`) a `ui-num.js` během hry nechá worker předpočítat další zadání se stejnými
  volbami, takže „Další zadání“ je okamžité.
- `js/game.js` – `class Game`: stav kola Čísel (dlaždice, kroky, zpět, výhra, vypršení). Nezná DOM
  ani čas zařízení – čas dostává zvenku, aby šla testovat v Node.
  `verify(nums, target, ops, log)` přehraje záznam kroků `[a, op, b]` (ověření čísla dne na serveru).
- `js/words.js` – hra Slova: `letters(level, lang, dict, rand)`, `dailyLetters(dateStr, lang, dict)`,
  `canBuild(word, letters)`, `best(letters, dict)` (nejdelší možná slova), `class WordGame` (stav
  kola: skládané slovo, odeslaná slova, nejlepší). Slovník dostává jako parametr (`Set`), sám nic
  nenačítá – stejně jako `Game` nezná DOM ani čas.
- `js/dict.js` – načtení seznamu slov pro jazyk (fetch, rozdělení na řádky, `Set`), jednou za běh.
- `js/store.js` – localStorage. `js/friends.js` – přátelé: kód, zprávy, zpracování (bez DOM);
  `js/ui-friends.js` – karta, obrazovka a synchronizace přes ntfy.sh.
- `js/ui.js` – společné části rozhraní (menu, stopky `showTime`, výsledek `showResult`, hlášení
  `flash` na aktivní obrazovce, později tabulka, nastavení, statistiky); výsledek je jeden prvek
  `#result` mimo obrazovky her;
  `js/ui-num.js` a `js/ui-word.js` – herní obrazovka každé hry, umí i kolo zápasu (`playNum`,
  `playWord` s daným zadáním a `onEnd`/`onQuit`). `js/app.js` – start, registrace service workeru.
- `js/match.js` – zápas dvou hráčů: zadání kol ze společného klíče, `compare`, `class Match`
  (výsledky, vítězové kol, skóre). Bez DOM a sítě, testuje se v Node.
- `js/net.js` – spojení přes PeerJS (`host(kód)`, `join(kód)`); `js/ui-match.js` – menu, čekárna
  a průběh zápasu. `lib/` – přibalené knihovny.
- `dict/` – seznamy slov. `tools/` – skripty pro jejich vytvoření (nejsou součástí aplikace).
- `js/update.js` – kontrola a instalace nové verze v Android aplikaci.
- `js/levels.js` – vygenerovaná data 200 úrovní (ručně neupravovat, nečíst celé);
  `js/progress.js` – hvězdy a odemykání (bez DOM); `js/ui-prog.js` – menu a mřížka úrovní.
  `tools/levels.js` – generátor úrovní.
- `app/` – Android obal (Kotlin), `gradle/`, `gradlew`, `*.gradle.kts` – sestavení APK,
  `.github/workflows/build.yml` – sestavení na GitHubu.
- `tests/` – testy.

Společné věci (stopky, výsledková obrazovka, tabulka, sdílení, ukládání pokusu dne, statistiky)
berou hru jako parametr (`'num'` / `'word'`); nekopíruj je pro druhou hru.

## PWA (instalace a offline)

- `manifest.webmanifest`: `name`, `short_name`, `start_url: "./"`, `scope: "./"`,
  `display: "standalone"`, `orientation: "portrait"`, barvy, ikony 192 a 512 px + `maskable`.
- iOS manifest čte jen zčásti, proto v `index.html` navíc: `apple-touch-icon` (180 px),
  `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `theme-color`,
  `viewport` s `viewport-fit=cover`.
- Ikony: zdroj `icons/icon.svg` (motiv uvnitř středních 80 %, takže slouží i jako maskable),
  PNG z něj vyrobí `node tools/icons.js`. Po změně SVG ikony znovu vyrenderuj.
- **Service worker** (`sw.js`): při instalaci uloží do cache seznam všech souborů aplikace
  (s `cache: 'reload'`, aby obešel 10min mezipaměť GitHub Pages) a odpovídá **jen z cache
  své verze** – bez obnovy na pozadí, aby se nikdy nesmíchaly soubory dvou verzí. Co v cache
  není, stáhne a uloží. Požadavky na jiný origin (ntfy.sh, PeerJS) necachuje.
  Seznamy slov (`dict/*.txt`) se při instalaci nestahují – do cache se uloží až po prvním použití
  daného jazyka; do té doby karta Slova offline nabídne jen sdělení, že slovník není stažen.
  **Při každé změně souborů aplikace zvyš `CACHE_V` v `sw.js`** – jinak nainstalované aplikace
  zůstanou na staré verzi. Nový soubor = přidat do seznamu v `sw.js` (hlídá `tests/run.js`).
- Nová verze se nenačítá uprostřed kola: nový worker čeká, v menu se ukáže lišta
  „K dispozici je nová verze“ a teprve klepnutí pošle `skipWaiting` a stránku načte znovu
  (`js/pwa.js`). Kontrola nové verze proběhne při startu a při návratu do aplikace.
  **Znovu načíst jen po klepnutí na lištu** – `controllerchange` nastane i při první instalaci
  (`clients.claim`) a automatické načtení by přerušilo rozehranou hru nebo čekárnu zápasu
  (hlídá `tests/browser.js`).
- Instalace: Android/Chrome – tlačítko „Nainstalovat“ napojené na `beforeinstallprompt`.
  iOS/Safari tuto událost nemá – místo tlačítka krátký návod (Sdílet → Přidat na plochu).
  V režimu `standalone` se nic z toho nezobrazuje.
- Vyžaduje **HTTPS** (localhost je výjimka). Nasazení: **GitHub Pages** z větve `main`, kořen
  repa – adresa `https://zarybjir.github.io/Braindamage/`. Push do `main` = vydání, proto do
  `main` patří jen otestovaný stav se zvýšeným `CACHE_V`.

## Android aplikace (APK)

Převzato z Osadníků (repo Katan), bez hry po místní síti.

- `app/` je jen obal: `MainActivity.kt` otevře hru ve WebView z assets přes `WebViewAssetLoader`
  na stálé adrese `https://appassets.androidplatform.net/assets/web/index.html` (localStorage
  přežije restart). Úloha `webAssets` v `app/build.gradle.kts` při sestavení zkopíruje soubory hry
  z kořene repa (`index.html`, `manifest.webmanifest`, `css/`, `js/`, `icons/`, `dict/*.txt`,
  `lib/`) do `assets/web/`. Nový druh souboru hry = doplnit do `WEB` v této úloze.
- **Hra je jedna pro web i aplikaci.** Rozdíly jen podle `globalThis.Android` (most z `Bridge.kt`):
  service worker a nabídka instalace se v aplikaci vypínají (`pwa.js`), novou verzi hlídá
  `update.js`, sdílení kódu hry jde přes `Android.share` a odkaz vede na webovou verzi
  (`WEB_URL`), systémové tlačítko zpět volá `window.onAndroidBack()` (`app.js`).
- Most `window.Android`: `version()`, `updateInstall(url)`, `share(text)`, `friends(json)`,
  `notifyAsk()` (přátelé, viz Přátelé). Zpětné volání
  `AndroidCb.onUpdate(druh, data)` – `progress` (0–100), `ready`, `error` s kódem
  `url` / `download` / `install` (texty jsou v `i18n.js`, ne v Kotlinu).
- **Aktualizace:** `update.js` po startu (jen v menu) zjistí poslední vydání
  `zarybjir/Braindamage` přes GitHub API; je-li novější než `Android.version()`, nabídne ho lištou
  v menu. `Updater.kt` stáhne APK jen z vydání tohoto repa a předá ho systémovému instalátoru.
- **Sestavení:** `.github/workflows/build.yml` při pushi do `main` spustí `node tests/run.js`
  a sestaví APK. Bez secrets jen debug APK (artefakt `braindamage-apk`, nejde aktualizovat přes
  jinou verzi). Se secrets `BD_KEYSTORE_B64`, `BD_KEYSTORE_PASSWORD`, `BD_KEY_ALIAS`,
  `BD_KEY_PASSWORD` podepsaná release APK a vydání `v<versionName>` se souborem
  `braindamage.apk`. Keystore nikdy do repa (`*.jks` je v `.gitignore`).
- Android SDK v tomto prostředí není – Kotlin se ověřuje jen sestavením na GitHubu. Po pushi
  zkontroluj výsledek workflow. Most a chování v aplikaci napodobuje `tests/browser.js`
  (`window.Android` + podvržené vydání).
- Ikony aplikace (`mipmap-*`, popředí adaptivní ikony) vyrábí `node tools/icons.js` z `icons/icon.svg`.

## Rozhraní

- **Na výšku, pro jednu ruku.** Cíl (u Slov skládané slovo) a čas nahoře, dlaždice uprostřed,
  ovládací tlačítka dole v dosahu palce. Obě hry používají stejné dlaždice, barvy a rozložení. Dotykové cíle nejméně 48 px, mezi nimi mezera.
- Výška přes `100dvh`, okraje přes `env(safe-area-inset-*)`. Vypnout dvojité klepnutí pro zoom
  (`touch-action: manipulation`), výběr textu a dlouhý stisk na dlaždicích.
- Funguje i na počítači. Čísla: klávesy číslic vybírají dlaždice podle pořadí, `+ - * /` operace,
  Backspace zpět. Slova: viz Zadávání.
- Stopky se počítají z časových značek (`performance.now()`), ne přičítáním v intervalu –
  interval jen překresluje. Po návratu z pozadí musí čas sedět.
- Animace krátké (do 200 ms) a respektují `prefers-reduced-motion`.
- Texty v obou jazycích v **neutrálním tónu**: bez vykřičníků, žertů a oslovování hráče
  („Vyřešeno za 0:42“, „Čas vypršel“, „Dnešní číslo je již odehráno“, „Slovo není ve slovníku“).

## Generátor a řešič

- **Determinismus:** stejný seed dá na každém zařízení stejné zadání. Žádné `Math.random()`,
  `Date` ani desetinná čísla v `solver.js`, `gen.js`, `game.js` a `words.js`. Řazení řetězců
  v generátoru slov jen porovnáním kódů znaků, ne `localeCompare` (liší se mezi zařízeními).
- Řešič: rekurzivní slučování dvojic s memoizací podle setříděné množiny čísel. Pro 6 čísel musí
  doběhnout do zhruba 100 ms na telefonu; generování zadání do 500 ms, jinak ho přesuň do Web
  Workeru.
- **Změna generátoru nebo řešiče mění číslo dne.** Po každé takové změně zvyš `GEN_V`; server
  přijímá jen výsledky s aktuální verzí. Nevydávej takovou změnu bez důvodu.

## Přátelé (výsledky zadání dne přes ntfy.sh)

Místo serveru s tabulkou nejlepších (zadavatel): výsledky zadání dne se sdílejí **jen mezi
přáteli**. Zadání dne zůstává stejné pro všechny (počítá se z data), posílají se jen výsledky.

- **Kód přítele:** 10 znaků bez zaměnitelných znaků (`friends.js`), zobrazený `XXXXX-XXXXX`,
  vznikne při prvním spuštění (`bd-friends`). Přítel se přidá kódem, odkazem `?friend=KÓD`
  nebo tlačítkem Sdílet kód; odebrání ve dvou krocích. Nejvýš 30 přátel.
- **Doručení přes veřejnou službu ntfy.sh** (bez účtu, CORS povolené, zprávy drží 12 hodin,
  limity 60 požadavků za 5 minut a 250 zpráv denně na IP). Každý hráč má téma
  `braindamage-<kód>`; posílá do něj **souhrn** svých dokončených zadání dne za dnešek a včerejšek
  (`snapshot`: `{v, k:'s', c, n, d: {datum: {slot: [ok, ms, délka]}}}`) – po každém dohraném
  zadání dne, při změně přezdívky, po přidání přítele a jinak nejvýš jednou za 6 hodin, aby
  v ntfy nevypršel. Do tématu přítele jde jen **pozdrav** `{k:'h', c, n, to}` při přidání;
  druhá strana si pak odesílatele přidá sama (přátelství je oboustranné).
- **Čtení:** jedním požadavkem moje téma a témata přátel (`feedUrl`, `since=12h`), při startu,
  návratu do aplikace, po zadání dne a každé 2 minuty, když je aplikace vidět. `parseFeed`
  zahodí neplatné zprávy, `apply` bere souhrn jen z vlastního tématu odesílatele a jen novější
  než uložený; opakované čtení je bez účinku.
- **Nic tajného:** posílá se kód, přezdívka a výsledky (čas, délka slova), **nikdy zadání,
  řešení ani slovo** (hlídá `tests/browser.js`). Dnešní délky slov přátel se ukážou až po
  odehrání vlastního slova dne v té obtížnosti a jazyce (`hideWord`), jinak by prozradily,
  jak dlouhé slovo jde složit. Kdo zná cizí kód, může do tématu podvrhnout výsledek – pro hru
  mezi přáteli přijatelné.
- **Upozornění** (volitelné, `notify`): v aplikaci krátké oznámení nahoře; **Android aplikace
  i na pozadí** – `FriendsWorker.kt` (WorkManager, zhruba každých 15 minut, jen se sítí, ne když
  je hra otevřená) přečte témata a ukáže systémové upozornění. Hra mu přes most `Android.friends(json)`
  předá přátele, už viděné dnešní výsledky a texty z `i18n.js`; `Android.notifyAsk()` si na
  Androidu 13+ řekne o svolení. Webová verze upozorňuje jen při otevřené aplikaci (upozornění
  na pozadí by potřebovala server pro Web Push).
- Menu: karta Přátelé („Dnes hráli: …“), obrazovka `#friends` (`ui-friends.js`): přehled dnes /
  včera podle obtížnosti, přezdívka, můj kód, přidání, seznam, upozornění.

## Ukládání (localStorage)

Klíče `bd-set` (nastavení včetně jazyka), `bd-stats` (statistiky volné hry podle hry a obtížnosti:
odehráno, vyřešeno, nejlepší a průměrný čas; u slov nejdelší slovo a průměrná délka, zvlášť podle
jazyka), `bd-daily` (podle data, hry, jazyka a obtížnosti: stav pokusu, kroky nebo slova, čas, série dnů),
`bd-friends` (můj kód, přátelé, jejich souhrny, poslední odeslaný souhrn, upozornění),
`bd-progress` (hvězdy úrovní postupu), `bd-badges` (odznaky). Přístup vždy v `try/catch`; při změně formátu doplň chybějící pole
výchozí hodnotou, uložená data nemaž.

## Spuštění a ověření

- `python3 -m http.server 8080` a otevřít `http://127.0.0.1:8080/`.
- **Po změně logiky nebo dat spusť `node tests/run.js`** (bez prohlížeče, bez npm):
  - řešič najde řešení u známých zadání a správně ohlásí neřešitelná,
  - každá kombinace obtížnosti a velikosti: 40 zadání (6 čísel se středními a velkými čísly 10 –
    jsou pomalé) s cílem v rozsahu, čísly ve velikosti a platným řešením; každá obtížnost,
    velikost a 12 platných kombinací operací dají platné zadání jen z povolených operací;
    průměrný počet cest klesá od Lehké k Expertu,
  - `daily('2026-01-01')` dá dvakrát totéž a odpovídá hodnotě uložené v testu (hlídá `GEN_V`),
  - `Game` odmítne nepovolené tahy, zpět vrací stav přesně, výhra se pozná,
  - slova: `canBuild` hlídá počet stejných písmen a diakritiku; 200 zadání na obtížnost a jazyk
    má běžné slovo požadované délky (nejvýš 2 stejná písmena) a `best` najde aspoň stejně dlouhé; `dailyLetters` dá
    dvakrát totéž a odpovídá hodnotě uložené v testu (hlídá `DICT_V`); `WordGame` počítá nejdelší
    uznané slovo a neuznává slovo kratší než 3 písmena,
  - seznamy slov: seřazené, bez duplicit, jen povolené znaky a délky, žádné slovo z blocklistu,
  - `i18n`: oba jazyky mají stejnou sadu klíčů,
  - postup: 200 úrovní střídavě, platná řešení Čísel, slova Slov ve slovníku a L sedí, obtížnost
    po etapách roste, hvězdy a odemykání,
  - přátelé: kódy, souhrn jen z dokončených pokusů, zahození neplatných a podvržených zpráv,
    pozdrav přidá přítele, opakované čtení bez účinku, skrytí dnešních délek slov.
  Testy slov pracují se skutečnými seznamy v `dict/`.
- Po změně rozhraní, manifestu nebo service workeru spusť `node tests/browser.js` (Playwright
  s Chromiem, zobrazení iPhonu, vlastní statický server): odehraje kolo (zadání přečte a vyřeší
  řešičem), zkusí nepovolený tah, přepne jazyk, nechá vypršet čas (`page.clock`), hlídá chyby
  v konzoli a uloží snímky do `tests/out/` (v gitu ignorováno), i v tmavém režimu. Na snímky se
  podívej. Dále: kolo Slov (krátké slovo, nejdelší slovo, výsledek), manifest, service worker,
  hra offline (čísla, stažený i nestažený slovník), nabídka nové verze a přátelé (dva hráči
  s podvrženou ntfy.sh v paměti testu: přidání kódem, pozdrav, výsledek, upozornění, most Android).
- Po změně zápasu dvou hráčů spusť `PEER_BIN=… node tests/duel.js`: dva prohlížeče se propojí
  přes místní zprostředkovatel PeerJS, odehrají celý zápas (stejná zadání u obou, souhrny kol,
  konečné skóre 10 : 0) a ověří odchod soupeře. Zprostředkovatel není v repu: v dočasné složce
  `npm install peer@1` a `PEER_BIN` nastavit na `node_modules/.bin/peerjs`. Bez `PEER_BIN` se
  test přeskočí. Poslouchá na 127.0.0.1 (IPv6 v prostředí nemusí být).
- **Když opravíš chybu nebo přidáš funkci, přidej k tomu test.**

## Pořadí prací

1. Řešič, generátor, `Game` a jejich testy.
2. Herní obrazovka: dlaždice, operace, zpět, stopky, výsledek. Volná hra ve čtyřech obtížnostech.
3. Nastavení (operace, zvuk, limit), místní statistiky.
4. PWA: manifest, ikony, service worker, instalace, offline.
5. Číslo dne v zařízení (jeden pokus, uložení, sdílení výsledku).
6. Jazyk rozhraní (`i18n`) – zavést hned při stavbě rozhraní v kroku 2, zde jen doplnit angličtinu.
7. Slova: `words.js`, herní obrazovka, volná hra. **Hotovo.**
8. Seznamy slov a `tools/dict.js` (**hotovo**), slovo dne v zařízení.
9. Výsledky zadání dne mezi přáteli přes ntfy.sh (místo serveru s tabulkou). **Hotovo.**
10. Hra dvou hráčů online (PeerJS, bez vlastního serveru). **Hotovo.**
11. Postup 200 úrovní s hvězdami. **Hotovo.**
12. Zadání dne, statistiky, odznaky, nápověda, rychlá hra, výzvy, úrovně s pravidly, zvuky. **Hotovo.**
    Místo tabulky nejlepších přátelé (krok 9).

## Vydání verze

- Zvyš `CACHE_V` v `sw.js` a verzi `APP_V` v `js/data.js` – stejnou jako `versionName`
  v `app/build.gradle.kts`, a `versionCode` o jedna (shodu verzí hlídá `tests/run.js`). Nová
  `versionName` = nové vydání APK, které si nainstalované aplikace samy nabídnou.
- Po změně generátoru čísel `GEN_V`, po změně seznamů slov nebo generátoru písmen `DICT_V`.
- Commit ve stylu `1.2: krátký popis změn`.
- Změna viditelná pro hráče patří i do `README.md` (česky).

## Styl

- Komentáře, README i commity česky. Texty v aplikaci česky a anglicky, neutrálně.
- Krátké názvy, kompaktní kód, sekce oddělené `// ---------- název ----------`.
