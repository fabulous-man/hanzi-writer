import { readTextbookDirectory } from './textbook-utils.mjs';

async function main() {
  const books = await readTextbookDirectory(new URL('../textbooks/', import.meta.url));

  for (const book of books) {
    console.log(
      `✓ ${book.title}：${book.entryCount} 个汉字条目，去重后 ${book.uniqueCount} 个汉字`,
    );
  }

  console.log(`课本校验通过，共 ${books.length} 本。`);
}

main().catch((error) => {
  console.error(`课本校验失败：${error.message}`);
  process.exitCode = 1;
});
