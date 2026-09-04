import {
  buildCumulativeStrokeSvg,
  extractUniqueHanzi,
  getHanziAssetPath,
  parseAnimCjkSvg,
} from './hanzi.js';
import { PRACTICE_BOOKS } from './practice-books.js';

const DEFAULT_PRACTICE_TEXT = '春眠不觉晓，处处闻啼鸟。';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function fetchLocalHanziSvg(character) {
  const response = await fetch(getHanziAssetPath(character, import.meta.env.BASE_URL));

  if (!response.ok) {
    throw new Error(`animCJK asset returned ${response.status}`);
  }

  return response.text();
}

function appTemplate(initialText, practiceBooks) {
  const practiceBookButtons = practiceBooks
    .map(
      (book) => `
        <button
          class="practice-book-card"
          type="button"
          data-practice-book="${escapeHtml(book.id)}"
          aria-pressed="false"
        >
          <span>内置课本</span>
          <strong>${escapeHtml(book.title)}</strong>
          <small>${escapeHtml(book.entryCount)} 字条目 · 去重后 ${escapeHtml(book.uniqueCount)} 字</small>
        </button>`,
    )
    .join('');

  return `
    <div class="site-shell">
      <header class="masthead">
        <div class="brand-lockup">
          <span class="brand-seal" aria-hidden="true">习</span>
          <div>
            <p class="eyebrow">HANZI STROKE WORKBENCH</p>
            <h1>一笔一画</h1>
          </div>
        </div>
        <p class="masthead-intro">看清起落转折，循着笔锋，把一个字慢慢写会。</p>
      </header>

      <main>
        <section class="input-deck" aria-labelledby="practice-heading">
          <div class="single-search-panel">
            <div class="section-kicker"><span>01</span> 单字检索</div>
            <h2 id="practice-heading">今天想学哪个字？</h2>
            <form class="single-search" data-search-form>
              <label class="sr-only" for="hanzi-search">输入一个汉字</label>
              <input
                id="hanzi-search"
                data-search-input
                inputmode="text"
                autocomplete="off"
                placeholder="例如：永"
                aria-describedby="search-hint"
              />
              <button class="primary-button" type="submit">
                <span aria-hidden="true">寻</span>
                <span>查看笔顺</span>
              </button>
            </form>
            <p class="field-hint" id="search-hint">输入单个简体汉字，立即查看完整笔顺。</p>
          </div>

          <div class="paragraph-panel">
            <div class="section-kicker"><span>02</span> 多字练习</div>
            <div class="practice-book-shelf" data-practice-books aria-label="练习课本">
              <div class="practice-book-heading">
                <strong>练习课本</strong>
                <span>选择内置字表，一键开始连续练习</span>
              </div>
              <div class="practice-book-list">${practiceBookButtons}</div>
            </div>
            <form data-practice-form>
              <label for="practice-text">或粘贴一段文字</label>
              <textarea
                id="practice-text"
                data-practice-input
                rows="3"
                spellcheck="false"
                placeholder="春眠不觉晓，处处闻啼鸟。"
              >${initialText}</textarea>
              <div class="paragraph-actions">
                <p>自动忽略标点、数字、空格和重复汉字。</p>
                <button class="secondary-button" type="submit">生成练习字表</button>
              </div>
            </form>
          </div>
        </section>

        <section class="character-tray" aria-labelledby="character-tray-title">
          <div class="tray-heading">
            <div>
              <p class="section-kicker"><span>03</span> 选择汉字</p>
              <h2 id="character-tray-title">练习字表</h2>
            </div>
            <p><strong data-character-total>0</strong> 个不重复汉字 · 最多显示两行，可滚动查看</p>
          </div>
          <div
            class="character-list"
            data-character-list
            aria-label="汉字选择栏"
            role="list"
          ></div>
        </section>

        <div class="status-line" data-status role="status" aria-live="polite"></div>

        <section class="study-layout" aria-label="当前汉字学习内容">
          <article class="animation-panel">
            <div class="panel-heading">
              <div>
                <p class="section-kicker"><span>04</span> 动态示范</p>
                <h2>跟随笔锋</h2>
              </div>
              <div class="loop-label"><span aria-hidden="true"></span>自动循环</div>
            </div>

            <div class="animation-board">
              <div class="board-grid" aria-hidden="true"></div>
              <div class="animation-stage" data-animation-stage aria-live="polite"></div>
              <span class="corner-mark corner-mark-top" aria-hidden="true"></span>
              <span class="corner-mark corner-mark-bottom" aria-hidden="true"></span>
            </div>

            <div class="animation-meta">
              <div class="current-glyph-block">
                <span>当前汉字</span>
                <strong data-current-character>—</strong>
              </div>
              <div class="stroke-total">
                <span>总笔画</span>
                <strong data-stroke-count>—</strong>
                <small>画</small>
              </div>
              <div class="character-navigation" aria-label="段落汉字切换">
                <button
                  class="character-navigation-button"
                  type="button"
                  data-previous-character
                  disabled
                  title="切换到上一个字"
                >
                  <span class="navigation-arrow" aria-hidden="true">←</span>
                  <span>上一个字</span>
                </button>
                <button class="replay-button" type="button" data-replay disabled title="重新播放当前汉字">
                  <span class="replay-icon" aria-hidden="true">↻</span>
                  <span>重新播放</span>
                </button>
                <button
                  class="character-navigation-button"
                  type="button"
                  data-next-character
                  disabled
                  title="切换到下一个字"
                >
                  <span>下一个字</span>
                  <span class="navigation-arrow" aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </article>

          <article class="stroke-panel">
            <div class="panel-heading stroke-heading">
              <div>
                <p class="section-kicker"><span>05</span> 分步拆解</p>
                <h2>逐画累积</h2>
              </div>
              <div class="stroke-legend" aria-label="笔画颜色说明">
                <span><i class="legend-ink"></i>已有笔画</span>
                <span><i class="legend-cinnabar"></i>本画新增</span>
              </div>
            </div>
            <p class="stroke-explainer">每格保留前面所有笔画，朱红色标出当前新增的一画。</p>
            <div class="stroke-grid" data-stroke-grid></div>
          </article>
        </section>
      </main>

      <footer>
        <p>笔顺数据来自 <a href="https://github.com/parsimonhi/animCJK" target="_blank" rel="noreferrer">animCJK</a> · 简体中文本地字库</p>
        <p>慢一点，写准每一画。</p>
      </footer>
    </div>`;
}

export function createHanziApp(
  root,
  {
    fetchSvg = fetchLocalHanziSvg,
    initialText = DEFAULT_PRACTICE_TEXT,
    practiceBooks = PRACTICE_BOOKS,
  } = {},
) {
  if (!root) {
    throw new Error('A root element is required to create the Hanzi app.');
  }

  const state = {
    characters: extractUniqueHanzi(initialText),
    currentCharacter: null,
    currentSvg: '',
    parsedSvg: null,
    replayKey: 0,
    requestId: 0,
    loopTimer: null,
    pendingPromise: Promise.resolve(),
    destroyed: false,
  };

  root.innerHTML = appTemplate(initialText, practiceBooks);

  const elements = {
    characterList: root.querySelector('[data-character-list]'),
    characterTotal: root.querySelector('[data-character-total]'),
    currentCharacter: root.querySelector('[data-current-character]'),
    animationStage: root.querySelector('[data-animation-stage]'),
    strokeCount: root.querySelector('[data-stroke-count]'),
    strokeGrid: root.querySelector('[data-stroke-grid]'),
    status: root.querySelector('[data-status]'),
    replayButton: root.querySelector('[data-replay]'),
    previousButton: root.querySelector('[data-previous-character]'),
    nextButton: root.querySelector('[data-next-character]'),
    searchForm: root.querySelector('[data-search-form]'),
    searchInput: root.querySelector('[data-search-input]'),
    practiceForm: root.querySelector('[data-practice-form]'),
    practiceInput: root.querySelector('[data-practice-input]'),
    practiceBookShelf: root.querySelector('[data-practice-books]'),
  };

  function setStatus(message, type = 'info') {
    elements.status.textContent = message;
    elements.status.dataset.type = type;
    elements.status.setAttribute('role', type === 'error' ? 'alert' : 'status');
  }

  function clearLoopTimer() {
    if (state.loopTimer) {
      window.clearTimeout(state.loopTimer);
      state.loopTimer = null;
    }
  }

  function scheduleReplay() {
    clearLoopTimer();

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !state.parsedSvg || state.destroyed) {
      return;
    }

    const duration = Math.max(3600, state.parsedSvg.strokes.length * 1000 + 1600);
    state.loopTimer = window.setTimeout(playAnimation, duration);
  }

  function playAnimation() {
    if (!state.currentSvg || state.destroyed) {
      return;
    }

    state.replayKey += 1;
    elements.animationStage.dataset.replayKey = String(state.replayKey);
    elements.animationStage.innerHTML = state.currentSvg;
    scheduleReplay();
  }

  function renderCharacterList() {
    const fragment = document.createDocumentFragment();

    state.characters.forEach((character) => {
      const item = document.createElement('div');
      const button = document.createElement('button');

      item.setAttribute('role', 'listitem');
      button.type = 'button';
      button.className = 'character-chip';
      button.dataset.characterOption = character;
      button.textContent = character;
      button.setAttribute('aria-label', `学习汉字：${character}`);
      button.setAttribute('aria-pressed', String(character === state.currentCharacter));
      item.append(button);
      fragment.append(item);
    });

    elements.characterList.replaceChildren(fragment);
    elements.characterTotal.textContent = String(state.characters.length);
  }

  function renderStrokeCards() {
    const fragment = document.createDocumentFragment();

    state.parsedSvg.strokes.forEach((_, index) => {
      const step = index + 1;
      const card = document.createElement('figure');
      const visual = document.createElement('div');
      const caption = document.createElement('figcaption');
      const title = document.createElement('strong');
      const detail = document.createElement('span');

      card.className = 'stroke-card';
      card.dataset.strokeCard = String(step);
      visual.className = 'stroke-visual';
      visual.innerHTML = buildCumulativeStrokeSvg(state.parsedSvg, step);
      title.textContent = `第 ${step} 画`;
      detail.textContent = step === 1 ? '起笔' : `累计 1—${step} 画`;
      caption.append(title, detail);
      card.append(visual, caption);
      fragment.append(card);
    });

    elements.strokeGrid.replaceChildren(fragment);
  }

  function updateNavigationControls() {
    const currentIndex = state.characters.indexOf(state.currentCharacter);
    const previousCharacter = state.characters[currentIndex - 1];
    const nextCharacter = state.characters[currentIndex + 1];

    elements.previousButton.disabled = !previousCharacter;
    elements.nextButton.disabled = !nextCharacter;
    elements.previousButton.setAttribute(
      'aria-label',
      previousCharacter ? `上一个字：${previousCharacter}` : '已经是第一个字',
    );
    elements.nextButton.setAttribute(
      'aria-label',
      nextCharacter ? `下一个字：${nextCharacter}` : '已经是最后一个字',
    );
  }

  function setActiveCharacter(character) {
    state.currentCharacter = character;
    elements.currentCharacter.textContent = character;
    let activeButton = null;

    root.querySelectorAll('[data-character-option]').forEach((button) => {
      const isActive = button.dataset.characterOption === character;
      button.setAttribute('aria-pressed', String(isActive));
      if (isActive) {
        activeButton = button;
      }
    });

    if (activeButton) {
      const activeItem = activeButton.parentElement;
      const itemTop = activeItem.offsetTop;
      const itemBottom = itemTop + activeItem.offsetHeight;
      const visibleTop = elements.characterList.scrollTop;
      const visibleBottom = visibleTop + elements.characterList.clientHeight;

      if (itemTop < visibleTop) {
        elements.characterList.scrollTop = itemTop;
      } else if (itemBottom > visibleBottom) {
        elements.characterList.scrollTop = itemBottom - elements.characterList.clientHeight;
      }
    }

    updateNavigationControls();
  }

  function navigateCharacter(offset) {
    const currentIndex = state.characters.indexOf(state.currentCharacter);
    const targetCharacter = state.characters[currentIndex + offset];

    if (targetCharacter) {
      state.pendingPromise = loadCharacter(targetCharacter);
    }
  }

  function loadCharacter(character) {
    const requestId = ++state.requestId;
    clearLoopTimer();
    setActiveCharacter(character);
    state.currentSvg = '';
    state.parsedSvg = null;
    elements.animationStage.innerHTML = '<div class="stage-placeholder"><span></span><p>正在备墨…</p></div>';
    elements.strokeGrid.innerHTML = '<p class="steps-placeholder">正在拆解每一画…</p>';
    elements.strokeCount.textContent = '—';
    elements.replayButton.disabled = true;
    setStatus(`正在加载“${character}”的笔顺…`);

    state.pendingPromise = Promise.resolve(fetchSvg(character))
      .then((svgText) => {
        const parsedSvg = parseAnimCjkSvg(svgText);

        if (requestId !== state.requestId || state.destroyed) {
          return;
        }

        state.currentSvg = svgText;
        state.parsedSvg = parsedSvg;
        elements.strokeCount.textContent = String(parsedSvg.strokes.length);
        elements.replayButton.disabled = false;
        renderStrokeCards();
        playAnimation();
        setStatus(`“${character}”共 ${parsedSvg.strokes.length} 画，动画将自动循环播放。`, 'success');
      })
      .catch(() => {
        if (requestId !== state.requestId || state.destroyed) {
          return;
        }

        state.currentSvg = '';
        state.parsedSvg = null;
        elements.animationStage.innerHTML = `
          <div class="stage-error">
            <strong>${character}</strong>
            <p>本地简体字库暂未收录</p>
          </div>`;
        elements.strokeGrid.innerHTML = '<p class="steps-placeholder">没有可显示的笔画数据。</p>';
        elements.strokeCount.textContent = '—';
        elements.replayButton.disabled = true;
        setStatus(`本地 animCJK 简体字库暂未收录“${character}”。`, 'error');
      });

    return state.pendingPromise;
  }

  function replacePracticeCharacters(characters) {
    state.characters = characters;
    state.currentCharacter = characters[0];
    renderCharacterList();
    return loadCharacter(characters[0]);
  }

  function setActivePracticeBook(bookId) {
    root.querySelectorAll('[data-practice-book]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.practiceBook === bookId));
    });
  }

  elements.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const [character] = extractUniqueHanzi(elements.searchInput.value);

    if (!character) {
      setStatus('请输入一个汉字后再搜索。', 'error');
      elements.searchInput.focus();
      return;
    }

    if (!state.characters.includes(character)) {
      state.characters = [character, ...state.characters];
      renderCharacterList();
    }

    state.pendingPromise = loadCharacter(character);
  });

  elements.practiceForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const characters = extractUniqueHanzi(elements.practiceInput.value);

    if (characters.length === 0) {
      setStatus('这段内容里没有找到汉字，请换一段文字试试。', 'error');
      elements.practiceInput.focus();
      return;
    }

    state.pendingPromise = replacePracticeCharacters(characters);
  });

  elements.practiceInput.addEventListener('input', () => setActivePracticeBook(null));

  elements.practiceBookShelf.addEventListener('click', (event) => {
    const button = event.target.closest('[data-practice-book]');
    const practiceBook = practiceBooks.find((book) => book.id === button?.dataset.practiceBook);

    if (!practiceBook) {
      return;
    }

    const characters = extractUniqueHanzi(practiceBook.text);
    elements.practiceInput.value = practiceBook.text.trim();
    setActivePracticeBook(practiceBook.id);
    state.pendingPromise = replacePracticeCharacters(characters);
  });

  elements.characterList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-character-option]');

    if (!button || button.dataset.characterOption === state.currentCharacter) {
      return;
    }

    state.pendingPromise = loadCharacter(button.dataset.characterOption);
  });

  elements.replayButton.addEventListener('click', playAnimation);
  elements.previousButton.addEventListener('click', () => navigateCharacter(-1));
  elements.nextButton.addEventListener('click', () => navigateCharacter(1));

  renderCharacterList();
  if (state.characters.length > 0) {
    state.pendingPromise = loadCharacter(state.characters[0]);
  }

  return {
    destroy() {
      state.destroyed = true;
      clearLoopTimer();
    },
    loadCharacter,
    whenIdle() {
      return state.pendingPromise;
    },
  };
}
