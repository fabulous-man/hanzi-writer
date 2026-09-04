import { describe, expect, it } from 'vitest';

import { extractUniqueHanzi } from './hanzi.js';
import {
  buildPracticeBooks,
  COMMON_HANZI_1000,
  PRACTICE_BOOKS,
} from './practice-books.js';

describe('practice books', () => {
  it('builds textbook metadata from txt module paths', () => {
    const books = buildPracticeBooks({
      '../textbooks/进阶.txt': '天地玄黄，宇宙洪荒。',
      '../textbooks/入门一.txt': '山山 水 123',
    });

    expect(books.map((book) => book.title)).toEqual(['入门一', '进阶']);
    expect(books[0]).toMatchObject({
      title: '入门一',
      entryCount: 3,
      uniqueCount: 2,
      text: '山山 水 123',
    });
    expect(books[0].id).toMatch(/^textbook-[a-f0-9-]+$/);
    expect(Object.isFrozen(books)).toBe(true);
    expect(Object.isFrozen(books[0])).toBe(true);
  });

  it('rejects a txt textbook that contains no Han characters', () => {
    expect(() => buildPracticeBooks({ '../textbooks/空课本.txt': '123，!? ' })).toThrow(
      /空课本.*没有汉字/,
    );
    expect(() => buildPracticeBooks({ '../textbooks/大写.TXT': '天地' })).toThrow(
      /无法从课本路径读取名称/,
    );
  });

  it('provides the common 1000-character textbook with its source order intact', () => {
    const entries = Array.from(COMMON_HANZI_1000.text).filter((character) =>
      /^\p{Script=Han}$/u.test(character),
    );
    const uniqueCharacters = extractUniqueHanzi(COMMON_HANZI_1000.text);

    expect(COMMON_HANZI_1000.id).toMatch(/^textbook-[a-f0-9-]+$/);
    expect(COMMON_HANZI_1000.title).toBe('常见汉字1000');
    expect(entries).toHaveLength(1000);
    expect(uniqueCharacters).toHaveLength(980);
    expect(uniqueCharacters.slice(0, 5).join('')).toBe('八刀儿几人');
    expect(uniqueCharacters.slice(-5).join('')).toBe('研衍洋养最');
    expect(PRACTICE_BOOKS).toEqual([COMMON_HANZI_1000]);
  });
});
