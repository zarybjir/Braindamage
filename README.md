# Braindamage

Webová aplikace se dvěma hrami na čas. Instaluje se z prohlížeče na plochu v iOS i Androidu
a funguje offline.

Adresa: https://zarybjir.github.io/Braindamage/

- Android (Chrome): tlačítko „Nainstalovat aplikaci“ v menu.
- iPhone (Safari): Sdílet → Přidat na plochu.

- **Čísla** – z daných čísel složte pomocí + − × ÷ cílové číslo. Každé číslo lze použít
  nejvýš jednou, všechna použít není nutné. Mezivýsledky jsou kladná celá čísla. Čtyři obtížnosti: Lehká, Střední, Těžká, Expert.
- **Slova** – z daných písmen složte co nejdelší slovo (připravuje se).

Ovládání: klepnutí na číslo, na operaci a na druhé číslo. Použitá čísla zmizí z horního řádku,
výsledek se objeví v řádku pod nimi a zůstane vybraný pro další
krok. Zpět vrátí poslední krok, Znovu všechny. Na počítači: klávesy 1–9 vybírají čísla podle
pořadí, `+ - * /` operace, Backspace vrátí krok, Esc zpět do menu.

Jazyk rozhraní: čeština nebo angličtina (přepínač v menu).

## Spuštění

```
python3 -m http.server 8080
```

a otevřít `http://127.0.0.1:8080/`.

## Testy

```
node tests/run.js       # logika: řešič, generátor, kolo
node tests/browser.js   # rozhraní v prohlížeči (Playwright s Chromiem)
```
