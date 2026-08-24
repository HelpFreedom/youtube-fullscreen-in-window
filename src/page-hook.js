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
 * page-hook.js — выполняется в MAIN world на страницах YouTube.
 *
 * Идея: не трогать разметку и логику самого плеера, а подменить Fullscreen API.
 * Плеер по-прежнему «думает», что перешёл в полноэкранный режим (и сам применяет
 * всю свою фуллскрин-вёрстку: крупные контролы, скрытие сайдбара, класс
 * ytp-fullscreen и т.д.), но браузер в системный fullscreen не уходит —
 * видео разворачивается только в пределах окна Chrome.
 *
 * Замена работает для любого способа входа: кнопка в плеере, клавиша F,
 * двойной клик по видео — все они в итоге зовут requestFullscreen().
 */
(() => {
  'use strict';

  const INSTALL_FLAG = '__ytWindowFullscreenInstalled__';
  if (window[INSTALL_FLAG]) return;
  window[INSTALL_FLAG] = true;

  const MSG_SOURCE = 'ywf-window-fullscreen';
  const ROOT_CLASS = 'ywf-fs-root';
  const ELEMENT_CLASS = 'ywf-fs-element';

  /** Элемент, который сейчас «в фуллскрине» с точки зрения страницы. */
  let fakeElement = null;

  /* ------------------------------------------------------------------ *
   * Вспомогательное
   * ------------------------------------------------------------------ */

  const isInFrame = window !== window.top;

  function notifyParent(active) {
    if (!isInFrame) return;
    try {
      window.parent.postMessage(
        { source: MSG_SOURCE, action: active ? 'enter' : 'exit' },
        '*'
      );
    } catch (e) {
      /* межпроцессный postMessage не должен ломать переход */
    }
  }

  function applyStyles(el) {
    const doc = el.ownerDocument || document;
    doc.documentElement.classList.add(ROOT_CLASS);
    // Если разворачивается сам <html> (так делает YouTube на странице просмотра),
    // растягивать нечего — он и так занимает всё окно.
    if (el !== doc.documentElement) el.classList.add(ELEMENT_CLASS);
  }

  function clearStyles(el) {
    const doc = el.ownerDocument || document;
    doc.documentElement.classList.remove(ROOT_CLASS);
    el.classList.remove(ELEMENT_CLASS);
  }

  /**
   * Chrome при настоящем фуллскрине шлёт и стандартное, и вебкитовое событие —
   * повторяем это поведение, чтобы сработал любой обработчик плеера.
   */
  function fireChangeEvent(el) {
    const target = el && el.isConnected ? el : document;
    for (const type of ['fullscreenchange', 'webkitfullscreenchange']) {
      target.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
    }
  }

  /**
   * Размер окна не меняется, поэтому браузер не пришлёт resize — а плеер
   * пересчитывает геометрию видео именно по нему.
   */
  function nudgeLayout() {
    const fire = () => window.dispatchEvent(new Event('resize'));
    fire();
    requestAnimationFrame(fire);
  }

  function enterFake(el) {
    if (!el || !(el instanceof Element)) return;
    if (fakeElement === el) return;
    if (fakeElement) clearStyles(fakeElement);
    fakeElement = el;
    applyStyles(el);
    notifyParent(true);
    fireChangeEvent(el);
    nudgeLayout();
  }

  function exitFake() {
    if (!fakeElement) return;
    const el = fakeElement;
    fakeElement = null;
    clearStyles(el);
    notifyParent(false);
    fireChangeEvent(el);
    nudgeLayout();
  }

  /* ------------------------------------------------------------------ *
   * Подмена Fullscreen API
   * ------------------------------------------------------------------ */

  /** Свойства document, возвращающие текущий полноэкранный элемент. */
  const ELEMENT_PROPS = [
    'fullscreenElement',
    'webkitFullscreenElement',
    'webkitCurrentFullScreenElement',
    'mozFullScreenElement',
    'msFullscreenElement'
  ];

  /** Булевы свойства «мы в фуллскрине». */
  const FLAG_PROPS = ['webkitIsFullScreen', 'mozFullScreen'];

  // Нативные геттеры сохраняем ДО подмены — они ещё понадобятся, чтобы
  // отличить настоящий фуллскрин от нашего.
  const nativeGetters = Object.create(null);
  for (const name of ELEMENT_PROPS.concat(FLAG_PROPS)) {
    const desc = Object.getOwnPropertyDescriptor(Document.prototype, name);
    if (desc && desc.get) nativeGetters[name] = desc;
  }

  function patchGetter(name, makeGetter) {
    const desc = nativeGetters[name];
    if (!desc || !desc.configurable) return;
    Object.defineProperty(Document.prototype, name, {
      configurable: true,
      enumerable: desc.enumerable,
      get: makeGetter(desc.get)
    });
  }

  for (const name of ELEMENT_PROPS) {
    patchGetter(name, (nativeGet) =>
      function () {
        if (this === document && fakeElement) return fakeElement;
        return nativeGet.call(this);
      });
  }

  for (const name of FLAG_PROPS) {
    patchGetter(name, (nativeGet) =>
      function () {
        if (this === document && fakeElement) return true;
        return nativeGet.call(this);
      });
  }

  /** Есть ли настоящий фуллскрин — например, включённый в обход нашего хука. */
  function hasNativeFullscreen() {
    const desc = nativeGetters.fullscreenElement;
    if (!desc) return false;
    try {
      return !!desc.get.call(document);
    } catch (e) {
      return false;
    }
  }

  const nativeExit = {
    exitFullscreen: Document.prototype.exitFullscreen,
    webkitExitFullscreen: Document.prototype.webkitExitFullscreen,
    webkitCancelFullScreen: Document.prototype.webkitCancelFullScreen
  };

  function defineMethod(target, name, fn) {
    if (!(name in target)) return;
    Object.defineProperty(target, name, {
      configurable: true,
      writable: true,
      enumerable: false,
      value: fn
    });
  }

  for (const name of Object.keys(nativeExit)) {
    if (typeof nativeExit[name] !== 'function') continue;
    const native = nativeExit[name];
    const returnsPromise = name === 'exitFullscreen';
    defineMethod(Document.prototype, name, function () {
      // Настоящий фуллскрин мог быть включён в обход хука — тогда выходим честно.
      if (hasNativeFullscreen()) return native.call(this);
      exitFake();
      return returnsPromise ? Promise.resolve() : undefined;
    });
  }

  const REQUEST_METHODS = [
    ['requestFullscreen', true],
    ['webkitRequestFullscreen', false],
    ['webkitRequestFullScreen', false],
    ['mozRequestFullScreen', true],
    ['msRequestFullscreen', true]
  ];

  for (const [name, returnsPromise] of REQUEST_METHODS) {
    defineMethod(Element.prototype, name, function () {
      enterFake(this);
      return returnsPromise ? Promise.resolve() : undefined;
    });
  }

  // Legacy-путь для <video> (Safari-подобный API, но в Chrome он тоже объявлен).
  if (window.HTMLVideoElement) {
    for (const name of ['webkitEnterFullscreen', 'webkitEnterFullScreen']) {
      defineMethod(HTMLVideoElement.prototype, name, function () {
        enterFake(this);
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * Escape и связь с родительским фреймом
   * ------------------------------------------------------------------ */

  // При настоящем фуллскрине Escape перехватывает браузер и страница его не
  // видит. Повторяем это: пока активен наш режим, Escape всегда выходит из него.
  window.addEventListener('keydown', (event) => {
    if (!fakeElement) return;
    if (event.key !== 'Escape' && event.keyCode !== 27) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    exitFake();
  }, true);

  // Родительская страница (frame-bridge.js) просит выйти — например, Escape был
  // нажат, когда фокус находился вне iframe с плеером.
  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || data.source !== MSG_SOURCE) return;
    if (!isInFrame || event.source !== window.parent) return;
    if (data.action === 'exit-request') exitFake();
  });
})();
