import { describe, expect, it } from 'vitest';

import {
  analyzeTextbook,
  readTextbookDirectory,
} from './textbook-utils.mjs';

describe('textbook utilities', () => {
  it('analyzes a txt textbook and ignores non-Han content', () => {
    expect(analyzeTextbook('启蒙读本.txt', '山山 水，123。')).toEqual({
      fileName: '启蒙读本.txt',
      title: '启蒙读本',
      entryCount: 3,
      uniqueCount: 2,
    });
  });

  it('rejects unsupported files and textbooks without Han characters', () => {
    expect(() => analyzeTextbook('说明.md', '天地')).toThrow(/只支持.*\.txt/i);
    expect(() => analyzeTextbook('大写.TXT', '天地')).toThrow(/只支持.*小写.*\.txt/i);
    expect(() => analyzeTextbook('空课本.txt', '123，!?')).toThrow(/空课本.*没有汉字/);
  });

  it('reads the project textbook directory', async () => {
    const books = await readTextbookDirectory(new URL('../textbooks/', import.meta.url));
    const commonBook = books.find((book) => book.title === '常见汉字1000');

    expect(commonBook).toMatchObject({ entryCount: 1000, uniqueCount: 980 });
  });
});
