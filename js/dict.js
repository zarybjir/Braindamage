// ---------- načtení seznamu slov ----------
// Jednou za běh pro každý jazyk. Service worker soubory po prvním stažení uloží do cache.
const cache = {};

const lines = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  return (await res.text()).split('\n').filter(Boolean);
};

// vrací { all: Set všech uznávaných slov, common: pole běžných slov }
export function loadDict(lang) {
  cache[lang] ??= Promise.all([lines(`./dict/${lang}.txt`), lines(`./dict/${lang}-common.txt`)])
    .then(([all, common]) => ({ all: new Set(all), common }))
    .catch((e) => { delete cache[lang]; throw e; });
  return cache[lang];
}
