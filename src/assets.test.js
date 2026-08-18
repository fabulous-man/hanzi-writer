import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseAnimCjkSvg } from './hanzi.js';

const assetDirectory = fileURLToPath(new URL('../public/animcjk/svgsZhHans/', import.meta.url));

describe('local animCJK Simplified Chinese data', () => {
  it('contains the complete upstream Simplified Chinese SVG set', () => {
    const svgFiles = readdirSync(assetDirectory).filter((name) => name.endsWith('.svg'));
    expect(svgFiles).toHaveLength(8014);
  });

  it('parses a representative common character from the vendored data', () => {
    const springSvg = readFileSync(new URL('../public/animcjk/svgsZhHans/26149.svg', import.meta.url), 'utf8');
    const parsed = parseAnimCjkSvg(springSvg);

    expect(parsed.viewBox).toBe('0 0 1024 1024');
    expect(parsed.strokes).toHaveLength(9);
  });
});
