const HAN_CHARACTER_PATTERN = /^\p{Script=Han}$/u;

function escapeAttribute(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function readAttribute(tag, attributeName) {
  const pattern = new RegExp(`\\b${attributeName}\\s*=\\s*(["'])(.*?)\\1`, 'i');
  return tag.match(pattern)?.[2] ?? null;
}

export function extractUniqueHanzi(text = '') {
  const seen = new Set();

  return Array.from(String(text)).filter((character) => {
    if (!HAN_CHARACTER_PATTERN.test(character) || seen.has(character)) {
      return false;
    }

    seen.add(character);
    return true;
  });
}

export function getHanziAssetPath(character, basePath = '/') {
  const characters = Array.from(character ?? '');

  if (characters.length !== 1 || !HAN_CHARACTER_PATTERN.test(characters[0])) {
    throw new TypeError('Expected a single Han character.');
  }

  const base = String(basePath || '/');
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;

  return `${normalizedBase}animcjk/svgsZhHans/${characters[0].codePointAt(0)}.svg`;
}

export function parseAnimCjkSvg(svgText) {
  const svgSource = String(svgText ?? '');
  const svgTag = svgSource.match(/<svg\b[^>]*>/i)?.[0] ?? '';
  const viewBox = readAttribute(svgTag, 'viewBox') ?? '0 0 1024 1024';
  const strokes = Array.from(svgSource.matchAll(/<path\b[^>]*>/gi))
    .map(([tag]) => {
      const id = readAttribute(tag, 'id');
      const d = readAttribute(tag, 'd');
      const order = id?.match(/d(\d+)$/i)?.[1];

      return id && d && order ? { id, d, order: Number(order) } : null;
    })
    .filter(Boolean)
    .sort((first, second) => first.order - second.order)
    .map(({ id, d }) => ({ id, d }));

  if (strokes.length === 0) {
    throw new Error('The SVG does not contain animCJK stroke paths.');
  }

  return { viewBox, strokes };
}

export function buildCumulativeStrokeSvg(characterData, step) {
  const { viewBox = '0 0 1024 1024', strokes = [] } = characterData ?? {};

  if (!Number.isInteger(step) || step < 1 || step > strokes.length) {
    throw new RangeError(`Stroke step must be between 1 and ${strokes.length}.`);
  }

  const paths = strokes.slice(0, step).map((stroke, index) => {
    const strokeNumber = index + 1;
    const className = strokeNumber === step ? 'stroke-current' : 'stroke-previous';

    return `<path data-stroke="${strokeNumber}" class="${className}" d="${escapeAttribute(stroke.d)}"/>`;
  });

  return [
    `<svg class="cumulative-hanzi" viewBox="${escapeAttribute(viewBox)}" role="img" aria-label="累计到第${step}画">`,
    '<g class="practice-grid" aria-hidden="true">',
    '<rect x="8" y="8" width="1008" height="1008" rx="24"/>',
    '<path d="M512 8V1016M8 512H1016M8 8L1016 1016M1016 8L8 1016"/>',
    '</g>',
    ...paths,
    '</svg>',
  ].join('');
}
