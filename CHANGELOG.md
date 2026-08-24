# История изменений / Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/),
версии — по [семантическому версионированию](https://semver.org/lang/ru/).

## [1.0.0] — 2026-08-24

### Русский

Первый выпуск.

* Подмена Fullscreen API на доменах YouTube: кнопка плеера, клавиша <kbd>F</kbd> и
  двойной клик по видео разворачивают видео на всё окно Chrome вместо системного
  полноэкранного режима.
* Выход из режима теми же способами и клавишей <kbd>Esc</kbd>.
* Поддержка встроенных плееров: фрейм с YouTube сообщает родительской странице о входе
  в режим, та растягивает `<iframe>` на всё окно и временно гасит у его предков
  свойства, ломающие `position: fixed`.
* Локализация названия и описания расширения (русский, английский).

### English

First release.

* Fullscreen API replacement on YouTube domains: the player button, the <kbd>F</kbd> key
  and a double click on the video make it fill the Chrome window instead of switching to
  system fullscreen.
* Leaving the mode works the same ways and with <kbd>Esc</kbd>.
* Embedded player support: a YouTube frame notifies its parent page, which stretches the
  `<iframe>` across the window and temporarily suppresses the ancestor properties that
  would break `position: fixed`.
* Localised extension name and description (Russian, English).

[1.0.0]: https://github.com/HelpFreedom/youtube-fullscreen-in-window/releases/tag/v1.0.0
