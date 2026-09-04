import { readFile, readdir } from 'node:fs/promises';
import { extname, parse, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HAN_CHARACTER_PATTERN = /^\p{Script=Han}$/u;

function toDirectoryPath(directory) {
  return directory instanceof URL ? fileURLToPath(directory) : resolve(String(directory));
}

export function analyzeTextbook(fileName, source) {
  if (extname(fileName) !== '.txt') {
    throw new Error(`课本只支持小写扩展名 .txt：${fileName}`);
  }

  const title = parse(fileName).name;
  const entries = Array.from(String(source ?? '')).filter((character) =>
    HAN_CHARACTER_PATTERN.test(character),
  );

  if (entries.length === 0) {
    throw new Error(`课本“${title}”没有汉字，请检查 TXT 内容。`);
  }

  return {
    fileName,
    title,
    entryCount: entries.length,
    uniqueCount: new Set(entries).size,
  };
}

export async function readTextbookDirectory(directory) {
  const directoryPath = toDirectoryPath(directory);
  const entries = await readdir(directoryPath, { withFileTypes: true });
  const incorrectlyCasedTxt = entries.find(
    (entry) =>
      entry.isFile() &&
      extname(entry.name).toLowerCase() === '.txt' &&
      extname(entry.name) !== '.txt',
  );

  if (incorrectlyCasedTxt) {
    throw new Error(`课本只支持小写扩展名 .txt：${incorrectlyCasedTxt.name}`);
  }

  const txtFiles = entries
    .filter((entry) => entry.isFile() && extname(entry.name) === '.txt')
    .sort((first, second) => first.name.localeCompare(second.name));

  if (txtFiles.length === 0) {
    throw new Error(`课本文件夹中没有 TXT 文件：${directoryPath}`);
  }

  return Promise.all(
    txtFiles.map(async ({ name }) => {
      const source = await readFile(resolve(directoryPath, name), 'utf8');
      return analyzeTextbook(name, source);
    }),
  );
}
