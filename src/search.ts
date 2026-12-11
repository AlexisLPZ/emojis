import type { EmojiData } from './types';

/** Minuscules, sans accents, espaces normalisés : « Écureuil » → « ecureuil ». */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .replace(/[’']/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface Indexed {
  data: EmojiData;
  /** noms normalisés, toutes langues confondues */
  names: string[];
  /** mots-clés normalisés, toutes langues confondues */
  tags: string[];
}

const startsWord = (text: string, q: string) =>
  text.startsWith(q) || text.includes(' ' + q);

/** Score d'un terme de recherche sur une entrée (0 = aucune correspondance). */
function scoreTerm(item: Indexed, q: string): number {
  let best = 0;
  for (const name of item.names) {
    if (name === q) return 100;
    if (name.startsWith(q)) best = Math.max(best, 70);
    else if (startsWord(name, q)) best = Math.max(best, 60);
  }
  for (const tag of item.tags) {
    if (tag === q) best = Math.max(best, 80);
    else if (tag.startsWith(q)) best = Math.max(best, 50);
    else if (startsWord(tag, q)) best = Math.max(best, 40);
  }
  return best;
}

export function createSearch(all: EmojiData[]) {
  const index: Indexed[] = all.map((data) => ({
    data,
    names: [...new Set(data.n.map(normalize))],
    tags: [...new Set([...data.t[0], ...data.t[1]].map(normalize))],
  }));

  /** Recherche dans les deux langues à la fois, meilleurs résultats en premier. */
  return function search(query: string): EmojiData[] {
    const q = normalize(query);
    if (!q) return [];
    const words = q.split(' ');
    const scored: { item: Indexed; score: number }[] = [];
    for (const item of index) {
      let score = scoreTerm(item, q);
      if (score === 0 && words.length > 1) {
        // Plusieurs mots : chacun doit correspondre (« chat rire » → 😹)
        const scores = words.map((w) => scoreTerm(item, w));
        if (scores.every((s) => s > 0)) score = Math.min(...scores) / 2;
      }
      if (score > 0) scored.push({ item, score });
    }
    scored.sort((a, b) => b.score - a.score || a.item.data.o - b.item.data.o);
    return scored.map((s) => s.item.data);
  };
}
