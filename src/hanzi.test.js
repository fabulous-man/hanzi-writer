import { describe, expect, it } from 'vitest';

import {
  buildCumulativeStrokeSvg,
  extractUniqueHanzi,
  getHanziAssetPath,
  parseAnimCjkSvg,
} from './hanzi.js';

const SAMPLE_SVG = `
<svg id="z26149" class="acjk" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <path id="z26149d1" d="M 10,20 L 300,20"/>
  <path id="z26149d2" d="M 200,80 L 200,500"/>
  <defs><clipPath id="z26149c1"><use href="#z26149d1"/></clipPath></defs>
  <path style="--d:1s" clip-path="url(#z26149c1)" d="M10 20L300 20"/>
</svg>`;

describe('extractUniqueHanzi', () => {
  it('extracts Han characters in first-seen order and removes duplicates', () => {
    expect(extractUniqueHanzi('春眠不觉晓，处处闻啼鸟。2026 春！')).toEqual([
      '春',
      '眠',
      '不',
      '觉',
      '晓',
      '处',
      '闻',
      '啼',
      '鸟',
    ]);
  });

  it('supports supplementary-plane Han characters without splitting surrogate pairs', () => {
    expect(extractUniqueHanzi('𠮷吉𠮷 A')).toEqual(['𠮷', '吉']);
  });

  it('returns an empty list for punctuation, digits, latin letters and whitespace', () => {
    expect(extractUniqueHanzi('Hello, 2026!  ·—')).toEqual([]);
  });
});

describe('getHanziAssetPath', () => {
  it('maps a character to the decimal Unicode file name used by animCJK', () => {
    expect(getHanziAssetPath('春')).toBe('/animcjk/svgsZhHans/26149.svg');
    expect(getHanziAssetPath('𠮷')).toBe('/animcjk/svgsZhHans/134071.svg');
  });

  it('supports a relative deployment base path', () => {
    expect(getHanziAssetPath('春', './')).toBe('./animcjk/svgsZhHans/26149.svg');
    expect(getHanziAssetPath('春', '/hanzi/')).toBe('/hanzi/animcjk/svgsZhHans/26149.svg');
  });

  it('rejects empty and multi-character values', () => {
    expect(() => getHanziAssetPath('')).toThrow(/single Han character/i);
    expect(() => getHanziAssetPath('春天')).toThrow(/single Han character/i);
  });
});

describe('parseAnimCjkSvg', () => {
  it('returns the viewBox and only the ordered filled stroke paths', () => {
    expect(parseAnimCjkSvg(SAMPLE_SVG)).toEqual({
      viewBox: '0 0 1024 1024',
      strokes: [
        { id: 'z26149d1', d: 'M 10,20 L 300,20' },
        { id: 'z26149d2', d: 'M 200,80 L 200,500' },
      ],
    });
  });

  it('rejects malformed or stroke-free SVG data', () => {
    expect(() => parseAnimCjkSvg('<svg></svg>')).toThrow(/stroke paths/i);
  });
});

describe('buildCumulativeStrokeSvg', () => {
  const parsed = {
    viewBox: '0 0 1024 1024',
    strokes: [
      { id: 'd1', d: 'M0 0L10 10' },
      { id: 'd2', d: 'M10 10L20 20' },
      { id: 'd3', d: 'M20 20L30 30' },
    ],
  };

  it('renders all strokes through the requested step and highlights only the newest stroke', () => {
    const result = buildCumulativeStrokeSvg(parsed, 2);

    expect(result.match(/data-stroke=/g)).toHaveLength(2);
    expect(result).toContain('data-stroke="1" class="stroke-previous"');
    expect(result).toContain('data-stroke="2" class="stroke-current"');
    expect(result).not.toContain('data-stroke="3"');
    expect(result).toContain('class="practice-grid"');
  });

  it('rejects steps outside the stroke range', () => {
    expect(() => buildCumulativeStrokeSvg(parsed, 0)).toThrow(/between 1 and 3/i);
    expect(() => buildCumulativeStrokeSvg(parsed, 4)).toThrow(/between 1 and 3/i);
  });
});
