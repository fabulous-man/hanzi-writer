import { describe, expect, it } from 'vitest';

import { extractUniqueHanzi } from './hanzi.js';
import { COMMON_HANZI_1000, PRACTICE_BOOKS } from './practice-books.js';

describe('practice books', () => {
  it('provides the common 1000-character textbook with its source order intact', () => {
    const entries = Array.from(COMMON_HANZI_1000.text).filter((character) =>
      /^\p{Script=Han}$/u.test(character),
    );
    const uniqueCharacters = extractUniqueHanzi(COMMON_HANZI_1000.text);

    expect(COMMON_HANZI_1000.id).toBe('common-hanzi-1000');
    expect(COMMON_HANZI_1000.title).toBe('常见汉字1000');
    expect(entries).toHaveLength(1000);
    expect(uniqueCharacters).toHaveLength(980);
    expect(uniqueCharacters.slice(0, 5).join('')).toBe('八刀儿几人');
    expect(uniqueCharacters.slice(-5).join('')).toBe('研衍洋养最');
    expect(PRACTICE_BOOKS).toEqual([COMMON_HANZI_1000]);
  });
});
