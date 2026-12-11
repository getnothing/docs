import { LOCALES } from './locales.ts';
import { MESSAGES, missingKeys } from './messages.ts';

describe('MESSAGES', () => {
  test.each(LOCALES.filter((locale) => locale !== 'en'))('%s has every key of en, none empty', (locale) => {
    expect(missingKeys(MESSAGES.en, MESSAGES[locale])).toEqual([]);
  });

  test('names every locale in every language', () => {
    for (const locale of LOCALES)
      expect(Object.keys(MESSAGES[locale].languageNames).sort()).toEqual([...LOCALES].sort());
  });

  test('formats counts with the plural of the language', () => {
    expect(MESSAGES.en.search.resultCount(1, '1')).toBe('1 result');
    expect(MESSAGES.en.search.resultCount(1200, '1,200')).toBe('1,200 results');
    expect(MESSAGES.fr.search.resultCount(1, '1')).toBe('1 résultat');
    expect(MESSAGES.fr.search.resultCount(3, '3')).toBe('3 résultats');
    expect(MESSAGES.es.search.resultCount(2, '2')).toBe('2 resultados');
  });
});

describe('missingKeys', () => {
  test('finds missing, empty and mistyped keys, by their dotted path', () => {
    const reference = { a: 'x', b: { c: 'y', d: (n: number) => String(n) }, e: 'z' };
    expect(missingKeys(reference, { a: '', b: { c: 1 }, e: 'z' })).toEqual(['a', 'b.c', 'b.d']);
    expect(missingKeys(reference, null)).toEqual(['a', 'b.c', 'b.d', 'e']);
  });
});
