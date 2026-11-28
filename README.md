# Braindamage

Webová aplikace se dvěma hrami na čas. Instaluje se z prohlížeče na plochu v iOS i Androidu
a funguje offline.

Adresa: https://zarybjir.github.io/Braindamage/

- Android (Chrome): tlačítko „Nainstalovat aplikaci“ v menu.
- iPhone (Safari): Sdílet → Přidat na plochu.

- **Čísla** – z daných čísel složte pomocí + − × ÷ cílové číslo. Každé číslo lze použít
  nejvýš jednou, všechna použít není nutné. Mezivýsledky jsou kladná celá čísla. V menu se volí
  obtížnost (Lehká, Střední, Těžká, Expert – počet čísel, složitost řešení a limit), velikost čísel
  (malá 1–10, střední do 25, velká do 80) a povolené operace (aspoň + nebo × zapnuté). Volby
  se pamatují.
- **Slova** – z daných písmen složte co nejdelší slovo. Kolo trvá do vypršení limitu nebo do
  tlačítka Hotovo, odeslat lze libovolně mnoho slov, počítá se nejdelší. Uznávají se základní
  tvary slov (1. pád jednotného čísla, infinitiv), bez vlastních jmen. Tři obtížnosti:
  7, 8 a 10 písmen.

Ovládání Čísel: klepnutí na číslo, na operaci a na druhé číslo. Použitá čísla zmizí z horního
řádku, výsledek se objeví v řádku pod nimi a zůstane vybraný pro další krok. Zpět vrátí poslední
krok, Znovu všechny. Na počítači: klávesy 1–9 vybírají čísla podle pořadí, `+ - * /` operace,
Backspace vrátí krok, Esc zpět do menu.

Ovládání Slov: klepnutí na písmeno ho přidá do slova, klepnutí na písmeno ve slově ho vrátí.
Smazat, Zamíchat, Odeslat. Na počítači: psaní písmen, Enter odešle, Backspace vrátí písmeno.

Jazyk: čeština nebo angličtina (přepínač v menu); u Slov určuje i slovník a písmena.
Slovníky pro offline hru se stáhnou při prvním spuštění Slov v daném jazyce. Zdroje
a licence slovníků jsou v `dict/README.md`.

## Spuštění

```
python3 -m http.server 8080
```

a otevřít `http://127.0.0.1:8080/`.

## Testy

```
node tests/run.js       # logika: řešič, generátor, kola obou her, slovníky
node tests/browser.js   # rozhraní v prohlížeči (Playwright s Chromiem)
```
