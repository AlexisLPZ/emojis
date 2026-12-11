export type Lang = 'en' | 'fr';

export type CategoryKey =
  | 'smileys' | 'people' | 'animals' | 'food' | 'activity'
  | 'travel' | 'objects' | 'symbols' | 'flags';

/** Une entrée de src/data/emojis.json (généré par scripts/build-data.mjs). */
export interface EmojiData {
  /** l'emoji */
  e: string;
  /** catégorie */
  c: CategoryKey;
  /** ordre Unicode */
  o: number;
  /** version Emoji où il est apparu */
  v: number;
  /** nom [anglais, français] */
  n: [string, string];
  /** mots-clés [anglais, français] */
  t: [string[], string[]];
  /** variantes de teint 1..5, si l'emoji en a */
  s?: string[];
}
