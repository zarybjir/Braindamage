# Braindamage

Hra se dvěma hrami na čas: webová aplikace pro prohlížeč (iPhone i Android, funguje offline)
a Android aplikace (APK).

Adresa webové verze: https://zarybjir.github.io/Braindamage/

- **Android aplikace:** APK z vydání na GitHubu (Releases). Nové verze si aplikace sama nabídne
  v menu. Při první instalaci je potřeba v Androidu povolit instalaci z prohlížeče, při první
  aktualizaci instalaci z aplikace Braindamage.
- Android z prohlížeče (Chrome): tlačítko „Nainstalovat aplikaci“ v menu.
- iPhone (Safari): Sdílet → Přidat na plochu.

Webová verze i aplikace jsou stejná hra; hrát spolu ve hře dvou hráčů můžou obě.

- **Čísla** – z daných čísel složte pomocí + − × ÷ cílové číslo. Každé číslo se použije
  právě jednou. Mezivýsledky jsou kladná celá čísla. V menu se volí
  obtížnost (Lehká, Střední, Těžká, Expert – počet čísel, složitost řešení a limit), velikost čísel
  (malá 1–10, střední do 25, velká do 80) a povolené operace (aspoň + nebo × zapnuté). Volby
  se pamatují.
- **Slova** – z náhodných písmen složte co nejdelší slovo; aplikace zná nejdelší možná slova.
  Ve volné hře se písmena volí tlačítky Souhláska / Samohláska (písmeno je náhodné, aspoň
  2 souhlásky a 2 samohlásky), obtížnost určuje počet písmen. Kolo trvá do vypršení limitu nebo do
  tlačítka Hotovo, odeslat lze libovolně mnoho slov, počítá se nejdelší. Uznávají se základní
  tvary slov (1. pád jednotného čísla, infinitiv), bez vlastních jmen. Tři obtížnosti:
  7, 8 a 10 písmen.

Ovládání Čísel: klepnutí na číslo, na operaci a na druhé číslo. Použitá čísla zmizí z horního
řádku, výsledek se objeví v řádku pod nimi a zůstane vybraný pro další krok. Zpět vrátí poslední
krok, Znovu všechny. Na počítači: klávesy 1–9 vybírají čísla podle pořadí, `+ - * /` operace,
Backspace vrátí krok, Esc zpět do menu.

Ovládání Slov: klepnutí na písmeno ho přidá do slova, klepnutí na písmeno ve slově ho vrátí.
Smazat, Zamíchat, Odeslat. Na počítači: psaní písmen, Enter odešle, Backspace vrátí písmeno.

**Zadání dne** – každý den jedno číslo a jedno slovo ve třech obtížnostech (Lehká, Střední,
Těžká), pro všechny stejné; na každé obtížnosti jeden pokus. Limit čísla dne je 15, 20 a 30 minut.
Z písmen slova dne jde vždy složit běžné slovo nejvýš o 2 písmena kratší, než je písmen
(u Lehké nejvýš o 1).
Série dnů v řadě a sdílení výsledku bez řešení.

**Přátelé** – přátelé se přidávají kódem (nebo odkazem) a vidí navzájem své výsledky zadání dne
za dnešek a včerejšek. Výsledky jdou přes veřejnou službu ntfy.sh bez účtu; posílá se jen kód,
přezdívka a výsledky, ne řešení ani slova. Volitelná upozornění: v Android aplikaci i na pozadí
(asi každých 15 minut), v prohlížeči při otevřené aplikaci.

**Rychlá hra** – za 3 minuty co nejvíc zadání Čísel nebo Slov, od lehkých po těžší.

**Výzva** – po volné hře tlačítko Vyzvat pošle odkaz se zadáním a výsledkem; soupeř zahraje totéž
zadání a uvidí porovnání.

**Nápověda** – u Čísel další krok řešení, u Slov další písmeno nejdelšího běžného slova
(v úrovních stojí hvězdu).

**Statistiky a odznaky**, zvuky a vibrace (vypínají se v Nastavení).

**Úrovně** – 200 úrovní, střídají se Čísla a Slova a postupně přitvrzují (víc čísel a větší
čísla, víc písmen a delší slova, kratší limit). Za úroveň 1 až 3 hvězdy: u Čísel podle času
(do 30 % limitu 3 ★, do 60 % 2 ★), u Slov podle délky slova vůči nejdelšímu běžnému slovu z písmen (cíl v záhlaví). Další úroveň
se odemkne za aspoň 1 hvězdu, další kapitola (po 10 úrovních) za 18 hvězd z 30. Každá pátá
úroveň (⚑) má pravidlo navíc: poloviční čas, bez kroku zpět, bez sčítání nebo slovo s daným písmenem.

**Hra dvou hráčů online** – zápas na 10 kol proti druhému hráči, střídají se Čísla a Slova a oba
dostanou stejná zadání. Zakladatel zvolí obtížnost a dostane pětimístný kód; soupeř se připojí
kódem nebo sdíleným odkazem. Výhra v kole = 1 bod (Čísla: rychlejší řešení, Slova: delší slovo).
Po každém kole se ukáže řešení obou hráčů (kroky u Čísel, slova u Slov).
Telefony se spojí přímo (WebRTC přes veřejnou službu PeerJS), bez vlastního serveru.

Jazyk: čeština nebo angličtina (přepínač v menu); u Slov určuje i slovník a písmena.
Slovníky pro offline hru se stáhnou při prvním spuštění Slov v daném jazyce. Zdroje
a licence slovníků jsou v `dict/README.md`.

## Spuštění

```
python3 -m http.server 8080
```

a otevřít `http://127.0.0.1:8080/`.

## Sestavení APK

GitHub Actions (`.github/workflows/build.yml`) sestaví APK při každém pushi do `main`. Bez secrets
vznikne debug APK jako artefakt sestavení. Pro podepsané verze a vydání s aktualizacemi je potřeba
v nastavení repa (Settings → Secrets and variables → Actions) zadat `BD_KEYSTORE_B64` (base64
souboru .jks), `BD_KEYSTORE_PASSWORD`, `BD_KEY_ALIAS` a `BD_KEY_PASSWORD`.

## Testy

```
node tests/run.js       # logika: řešič, generátor, kola obou her, slovníky
node tests/browser.js   # rozhraní v prohlížeči (Playwright s Chromiem)
PEER_BIN=.../node_modules/.bin/peerjs node tests/duel.js   # zápas dvou hráčů (viz CLAUDE.md)
```

Přibalená knihovna: `lib/peerjs.min.js` – PeerJS 1.5.4, licence MIT (`lib/LICENSE-peerjs.txt`).
