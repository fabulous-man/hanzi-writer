/* @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createHanziApp } from './app.js';

const TWO_STROKE_SVG = `
<svg id="z23398" class="acjk" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <style>svg.acjk path[clip-path]{animation:draw .8s linear forwards var(--d)}</style>
  <path id="z23398d1" d="M 100,200 L 900,200"/>
  <path id="z23398d2" d="M 500,100 L 500,900"/>
  <defs></defs>
  <path style="--d:1s" clip-path="url(#z23398c1)" d="M100 200L900 200"/>
  <path style="--d:2s" clip-path="url(#z23398c2)" d="M500 100L500 900"/>
</svg>`;

describe('createHanziApp', () => {
  let root;
  let fetchSvg;

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    root = document.querySelector('#app');
    fetchSvg = vi.fn(async () => TWO_STROKE_SVG);
  });

  it('turns the starter paragraph into a de-duplicated character selector', () => {
    createHanziApp(root, { fetchSvg });

    const characters = Array.from(root.querySelectorAll('[data-character-option]')).map(
      (button) => button.textContent,
    );

    expect(characters).toEqual(['春', '眠', '不', '觉', '晓', '处', '闻', '啼', '鸟']);
    expect(root.querySelector('[data-character-list]').getAttribute('aria-label')).toBe('汉字选择栏');
  });

  it('filters paragraph input, removes duplicates and selects the first result', async () => {
    const app = createHanziApp(root, { fetchSvg });
    const textarea = root.querySelector('[data-practice-input]');

    textarea.value = '山高水长，山水。123';
    root.querySelector('[data-practice-form]').dispatchEvent(
      new SubmitEvent('submit', { bubbles: true, cancelable: true }),
    );
    await app.whenIdle();

    const characters = Array.from(root.querySelectorAll('[data-character-option]')).map(
      (button) => button.textContent,
    );
    expect(characters).toEqual(['山', '高', '水', '长']);
    expect(root.querySelector('[data-current-character]').textContent).toBe('山');
  });

  it('loads the common 1000-character textbook into the practice list', async () => {
    const app = createHanziApp(root, { fetchSvg });
    const textbookButton = Array.from(root.querySelectorAll('[data-practice-book]')).find((button) =>
      button.textContent.includes('常见汉字1000'),
    );

    expect(textbookButton.textContent).toContain('常见汉字1000');
    expect(textbookButton.textContent).toContain('去重后 980 字');

    textbookButton.click();
    await app.whenIdle();

    expect(root.querySelector('[data-practice-input]').value).toContain('八 刀 儿 几 人');
    expect(root.querySelector('[data-character-total]').textContent).toBe('980');
    expect(root.querySelectorAll('[data-character-option]')).toHaveLength(980);
    expect(root.querySelector('[data-current-character]').textContent).toBe('八');
    expect(fetchSvg).toHaveBeenLastCalledWith('八');
    expect(textbookButton.getAttribute('aria-pressed')).toBe('true');

    const textarea = root.querySelector('[data-practice-input]');
    textarea.value += '新';
    textarea.dispatchEvent(new InputEvent('input', { bubbles: true }));

    expect(textbookButton.getAttribute('aria-pressed')).toBe('false');
  });

  it('renders textbook file names as text instead of executable markup', () => {
    createHanziApp(root, {
      fetchSvg,
      practiceBooks: [
        {
          id: 'textbook-safe',
          title: '识字<img src=x onerror="alert(1)">',
          entryCount: 2,
          uniqueCount: 2,
          text: '天地',
        },
      ],
    });

    const textbookButton = root.querySelector('[data-practice-book]');
    expect(textbookButton.querySelector('img')).toBeNull();
    expect(textbookButton.textContent).toContain('识字<img src=x');
  });

  it('supports single-character search and renders stroke count plus cumulative cards', async () => {
    const app = createHanziApp(root, { fetchSvg });
    const input = root.querySelector('[data-search-input]');

    input.value = '学';
    root.querySelector('[data-search-form]').dispatchEvent(
      new SubmitEvent('submit', { bubbles: true, cancelable: true }),
    );
    await app.whenIdle();

    expect(fetchSvg).toHaveBeenLastCalledWith('学');
    expect(root.querySelector('[data-current-character]').textContent).toBe('学');
    expect(root.querySelector('[data-stroke-count]').textContent).toBe('2');
    expect(root.querySelectorAll('[data-stroke-card]')).toHaveLength(2);
    expect(root.querySelector('[data-stroke-card="2"]').textContent).toContain('第 2 画');
    expect(root.querySelector('[data-stroke-card="2"] .stroke-current')).not.toBeNull();
  });

  it('replays the current animation when the replay control is used', async () => {
    const app = createHanziApp(root, { fetchSvg });
    await app.whenIdle();
    const stage = root.querySelector('[data-animation-stage]');
    const firstReplayKey = stage.dataset.replayKey;

    root.querySelector('[data-replay]').click();

    expect(Number(stage.dataset.replayKey)).toBe(Number(firstReplayKey) + 1);
    expect(stage.querySelector('svg.acjk')).not.toBeNull();
  });

  it('moves to the previous and next paragraph character with edge controls', async () => {
    const app = createHanziApp(root, { fetchSvg });
    await app.whenIdle();
    const previousButton = root.querySelector('[data-previous-character]');
    const nextButton = root.querySelector('[data-next-character]');

    expect(previousButton.disabled).toBe(true);
    expect(nextButton.disabled).toBe(false);

    nextButton.click();
    await app.whenIdle();

    expect(fetchSvg).toHaveBeenLastCalledWith('眠');
    expect(root.querySelector('[data-current-character]').textContent).toBe('眠');
    expect(previousButton.disabled).toBe(false);
    expect(root.querySelector('[data-character-option="眠"]').getAttribute('aria-pressed')).toBe(
      'true',
    );

    previousButton.click();
    await app.whenIdle();

    expect(root.querySelector('[data-current-character]').textContent).toBe('春');
    expect(previousButton.disabled).toBe(true);
  });

  it('disables both character navigation controls for a one-character practice list', async () => {
    const app = createHanziApp(root, { fetchSvg });
    const textarea = root.querySelector('[data-practice-input]');
    textarea.value = '山山。';

    root.querySelector('[data-practice-form]').dispatchEvent(
      new SubmitEvent('submit', { bubbles: true, cancelable: true }),
    );
    await app.whenIdle();

    expect(root.querySelector('[data-previous-character]').disabled).toBe(true);
    expect(root.querySelector('[data-next-character]').disabled).toBe(true);
  });

  it('shows a useful message when animCJK has no local asset for a character', async () => {
    fetchSvg.mockRejectedValueOnce(new Error('not found'));
    const app = createHanziApp(root, { fetchSvg });
    await app.whenIdle();

    expect(root.querySelector('[role="alert"]').textContent).toContain('暂未收录');
    expect(root.querySelector('[data-stroke-count]').textContent).toBe('—');
  });
});
