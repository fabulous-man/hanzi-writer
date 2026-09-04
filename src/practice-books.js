const HAN_CHARACTER_PATTERN = /^\p{Script=Han}$/u;
const TEXTBOOK_PATH_PATTERN = /(?:^|\/)textbooks\/([^/]+)\.txt$/;

function createTextbookId(title) {
  const codePoints = Array.from(title, (character) => character.codePointAt(0).toString(16));
  return `textbook-${codePoints.join('-')}`;
}

function compareTitles(first, second) {
  if (first.title === second.title) {
    return 0;
  }

  return first.title < second.title ? -1 : 1;
}

export function buildPracticeBooks(textbookModules) {
  const books = Object.entries(textbookModules ?? {})
    .map(([path, source]) => {
      const title = path.match(TEXTBOOK_PATH_PATTERN)?.[1];

      if (!title) {
        throw new Error(`无法从课本路径读取名称：${path}`);
      }

      const text = String(source ?? '').trim();
      const entries = Array.from(text).filter((character) => HAN_CHARACTER_PATTERN.test(character));

      if (entries.length === 0) {
        throw new Error(`课本“${title}”没有汉字，请检查 TXT 内容。`);
      }

      return Object.freeze({
        id: createTextbookId(title),
        title,
        entryCount: entries.length,
        uniqueCount: new Set(entries).size,
        text,
      });
    })
    .sort(compareTitles);

  if (books.length === 0) {
    throw new Error('textbooks 文件夹中至少需要一个 TXT 课本。');
  }

  return Object.freeze(books);
}

const textbookModules = import.meta.glob('../textbooks/*.txt', {
  eager: true,
  query: '?raw',
  import: 'default',
});

export const PRACTICE_BOOKS = buildPracticeBooks(textbookModules);
export const COMMON_HANZI_1000 = PRACTICE_BOOKS.find(
  (book) => book.title === '常见汉字1000',
);
