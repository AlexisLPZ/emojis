import { describe, expect, it } from 'vitest';
import data from './data/emojis.json';
import { createSearch, normalize } from './search';
import type { EmojiData } from './types';

const search = createSearch(data as EmojiData[]);
const first = (q: string) => search(q)[0]?.e;

describe('recherche bilingue', () => {
  it('« bear » et « ours » donnent 🐻 en premier', () => {
    expect(first('bear')).toBe('🐻');
    expect(first('ours')).toBe('🐻');
  });

  it('ignore les accents et les majuscules', () => {
    expect(normalize('Écureuil')).toBe('ecureuil');
    expect(normalize('Cœur')).toBe('coeur');
    expect(first('ecureuil')).toBe('🐿️');
    expect(first('ÉCUREUIL')).toBe('🐿️');
  });

  it('trouve en anglais comme en français', () => {
    expect(first('cat')).toBe('🐈');
    expect(first('chat')).toBe('🐈');
    expect(first('pizza')).toBe('🍕');
    expect(first('coeur rouge')).toBe('❤️');
    expect(first('red heart')).toBe('❤️');
  });

  it('les préfixes remontent les noms composés', () => {
    const r = search('ours').map((e) => e.e);
    expect(r).toContain('🐻‍❄️');
    expect(r).toContain('🧸');
  });

  it('accepte plusieurs mots dans le désordre', () => {
    expect(search('rouge coeur').map((e) => e.e)).toContain('❤️');
  });

  it('requête vide → aucun résultat', () => {
    expect(search('   ')).toEqual([]);
  });
});

describe('pas de bruit', () => {
  it('ne trouve pas « ours » au milieu d’un mot (course, secours)', () => {
    const names = search('ours').map((e) => e.n[1]);
    expect(names.some((n) => /course|secours/.test(n))).toBe(false);
  });
});
