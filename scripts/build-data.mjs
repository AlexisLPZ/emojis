// Génère src/data/emojis.json à partir des annotations Unicode CLDR (via emojibase-data), en anglais et en français.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const en = require('emojibase-data/en/data.json');
const fr = require('emojibase-data/fr/data.json');

// Groupes emojibase → clés de catégorie du site (2 = composants, exclus)
const GROUPS = {
  0: 'smileys', 1: 'people', 3: 'animals', 4: 'food', 5: 'travel',
  6: 'activity', 7: 'objects', 8: 'symbols', 9: 'flags',
};

const frByHex = new Map(fr.map((e) => [e.hexcode, e]));

const out = [];
for (const e of en) {
  const cat = GROUPS[e.group];
  if (!cat) continue;
  const f = frByHex.get(e.hexcode);
  const entry = {
    e: e.emoji,
    c: cat,
    o: e.order,
    v: e.version,
    n: [e.label, f?.label ?? e.label],
    t: [e.tags ?? [], f?.tags ?? []],
  };
  // Variantes de teint simples (un seul teint) : index 0..4 = teints 1..5
  const skins = (e.skins ?? []).filter((s) => typeof s.tone === 'number');
  if (skins.length === 5) {
    entry.s = skins.sort((a, b) => a.tone - b.tone).map((s) => s.emoji);
  } else {
    // Emojis à plusieurs personnes : variante où tous les teints sont identiques
    const multi = (e.skins ?? []).filter(
      (s) => Array.isArray(s.tone) && s.tone.every((t) => t === s.tone[0]),
    );
    if (multi.length === 5) entry.s = multi.sort((a, b) => a.tone[0] - b.tone[0]).map((s) => s.emoji);
  }
  out.push(entry);
}
out.sort((a, b) => a.o - b.o);

mkdirSync(new URL('../src/data/', import.meta.url), { recursive: true });
writeFileSync(new URL('../src/data/emojis.json', import.meta.url), JSON.stringify(out));
const version = JSON.parse(readFileSync(require.resolve('emojibase-data/package.json'), 'utf8')).version;
console.log(`${out.length} emojis écrits (emojibase-data ${version})`);
