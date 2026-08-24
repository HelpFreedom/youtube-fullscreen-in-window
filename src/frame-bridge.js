/*
 * YouTube: Fullscreen Within the Window
 * Copyright (C) 2026 Black Triangle
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

/*
 * frame-bridge.js — выполняется в изолированном мире на всех страницах.
 *
 * Нужен только для встроенных плееров. Плеер внутри iframe может растянуться
 * лишь на размер самого iframe, поэтому «разворачивать» на всё окно должна
 * родительская страница: она получает сообщение из фрейма с YouTube и
 * растягивает <iframe> на весь viewport.
 *
 * На обычных страницах YouTube скрипт не делает ничего: там плеер и так
 * находится в главном фрейме и обрабатывается page-hook.js.
 */
(() => {
  'use strict';

  const MSG_SOURCE = 'ywf-window-fullscreen';
  const ROOT_CLASS = 'ywf-fs-root';
  const ELEMENT_CLASS = 'ywf-fs-element';
  const ANCESTOR_CLASS = 'ywf-fs-ancestor';

  const YOUTUBE_HOST = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtubekids\.com)$/i;

  /** Растянутый сейчас iframe (или null). */
  let activeFrame = null;

  function findFrameByWindow(sourceWindow) {
    if (!sourceWindow) return null;
    for (const frame of document.querySelectorAll('iframe, frame')) {
      let win = null;
      try { win = frame.contentWindow; } catch (e) { continue; }
      if (win === sourceWindow) return frame;
    }
    return null;
  }

  function isYouTubeFrame(frame) {
    const src = frame.getAttribute('src');
    if (!src) return false;
    try {
      return YOUTUBE_HOST.test(new URL(src, location.href).hostname);
    } catch (e) {
      return false;
    }
  }

  /**
   * position: fixed перестаёт быть «относительно окна», если у предка есть
   * transform / filter / contain и т.п. Пока режим активен, гасим такие
   * свойства у цепочки предков — иначе плеер окажется обрезан по блоку.
   */
  function markAncestors(el) {
    for (let node = el.parentElement; node; node = node.parentElement) {
      node.classList.add(ANCESTOR_CLASS);
    }
  }

  function unmarkAncestors() {
    for (const node of document.querySelectorAll('.' + ANCESTOR_CLASS)) {
      node.classList.remove(ANCESTOR_CLASS);
    }
  }

  function notifyParent(active) {
    if (window === window.top) return;
    try {
      window.parent.postMessage(
        { source: MSG_SOURCE, action: active ? 'enter' : 'exit', propagated: true },
        '*'
      );
    } catch (e) {
      /* игнорируем */
    }
  }

  function expand(frame) {
    if (activeFrame === frame) return;
    if (activeFrame) collapse();
    activeFrame = frame;
    frame.classList.add(ELEMENT_CLASS);
    markAncestors(frame);
    document.documentElement.classList.add(ROOT_CLASS);
    notifyParent(true);
  }

  function collapse() {
    if (!activeFrame) return;
    activeFrame.classList.remove(ELEMENT_CLASS);
    activeFrame = null;
    unmarkAncestors();
    document.documentElement.classList.remove(ROOT_CLASS);
    notifyParent(false);
  }

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || data.source !== MSG_SOURCE) return;
    if (data.action !== 'enter' && data.action !== 'exit') return;

    const frame = findFrameByWindow(event.source);
    if (!frame) return;
    // Разворачиваем либо сам плеер YouTube, либо промежуточный фрейм, который
    // уже развернул плеер у себя внутри (вложенные iframe).
    if (!data.propagated && !isYouTubeFrame(frame)) return;

    if (data.action === 'enter') expand(frame);
    else if (frame === activeFrame) collapse();
  });

  // Escape, нажатый вне iframe: гасим оверлей и просим плеер выйти из режима,
  // чтобы его собственное состояние не разъехалось с нашим.
  window.addEventListener('keydown', (event) => {
    if (!activeFrame) return;
    if (event.key !== 'Escape' && event.keyCode !== 27) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    let win = null;
    try { win = activeFrame.contentWindow; } catch (e) { /* игнорируем */ }
    collapse();
    if (win) {
      try { win.postMessage({ source: MSG_SOURCE, action: 'exit-request' }, '*'); } catch (e) {}
    }
  }, true);

  // Фрейм могли удалить или перезагрузить, пока режим активен.
  window.addEventListener('pagehide', collapse);
})();
