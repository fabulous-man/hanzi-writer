import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const pageHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

describe('AdSense site integration', () => {
  it('loads the configured publisher script once from the document head', () => {
    const headHtml = pageHtml.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? '';
    const publisherScript =
      '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7609699842509772" crossorigin="anonymous"></script>';

    expect(headHtml).toContain(publisherScript);
    expect(pageHtml.match(/ca-pub-7609699842509772/g)).toHaveLength(1);
  });
});
