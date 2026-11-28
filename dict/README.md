# Seznamy slov

Soubory v této složce vytváří `tools/dict.js`; ručně se neupravují.

| Soubor | Obsah |
|---|---|
| `cs.txt`, `en.txt` | všechna uznávaná slova, 3–10 písmen, malá písmena, seřazeno |
| `cs-common.txt`, `en-common.txt` | běžná slova (podmnožina), z nich se vybírají nosná slova zadání |

Uznávají se jen **základní tvary** – kmeny ze slovníků hunspell bez rozvinutých koncovek
(1. pád jednotného čísla, infinitiv). Slova s velkým písmenem (vlastní jména, zkratky) a slova
z `tools/blocklist-<jazyk>.txt` jsou vyřazena.

## Zdroje a licence

- **Čeština** – slovník pro kontrolu pravopisu `cs_CZ` z projektu LibreOffice
  (Debian balíček `hunspell-cs` 24.2.1), © 2003 Pavel Janík, licence **GPL-2**.
  `cs.txt` a `cs-common.txt` jsou z něj odvozené a šíří se pod stejnou licencí
  (https://www.gnu.org/licenses/old-licenses/gpl-2.0.html).
- **Angličtina** – `en_US` ze SCOWL (Debian balíček `hunspell-en-us` 2020.12.07),
  © 2000–2011 Kevin Atkinson a další autoři. Licence povoluje užití, úpravy a šíření
  při zachování upozornění na autorská práva:

  > Permission to use, copy, modify, distribute and sell these word lists, the associated
  > scripts, the output created from the scripts, and its documentation for any purpose is
  > hereby granted without fee, provided that the above copyright notice appears in all copies
  > and that both that copyright notice and this permission notice appear in supporting
  > documentation. Kevin Atkinson makes no representations about the suitability of this
  > array for any purpose. It is provided "as is" without express or implied warranty.

- **Výběr běžných slov** – pořadí podle četnosti z projektu **wordfreq** 3.1.1
  (Robyn Speer, https://github.com/rspeer/wordfreq), data pod licencí **CC BY-SA 4.0**.
  Soubory `*-common.txt` jsou s jeho pomocí vybrané, proto se na ně vztahuje i tato licence.

## Jak seznamy vytvořit znovu

```
apt-get download hunspell-cs hunspell-en-us && dpkg -x hunspell-cs_*.deb x && dpkg -x hunspell-en-us_*.deb x
python3 -m venv venv && venv/bin/pip install wordfreq
venv/bin/python -c "from wordfreq import top_n_list as t
for l,n in (('cs',60000),('en',40000)): open(f'freq-{l}.txt','w').write('\n'.join(t(l,n)))"
node tools/dict.js cs x/usr/share/hunspell/cs_CZ.dic freq-cs.txt
node tools/dict.js en x/usr/share/hunspell/en_US.dic freq-en.txt
```

Skript vypíše i četnosti písmen pro `LETTER_FREQ` v `js/data.js`. Každá změna seznamů mění
slovo dne – zvyš `DICT_V` a uprav očekávané hodnoty v `tests/run.js`.
