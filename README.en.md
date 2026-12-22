# YouTube: Fullscreen Within the Window

[Русский](README.md) · **English**

<p>
  <a href="https://www.youtube.com/@Black_Triangle"><img src=".github/channels/youtube.svg" alt="YouTube · Black Triangle" width="132" height="36"></a>
  <a href="https://t.me/black_triangle_tg"><img src=".github/channels/telegram.svg" alt="Telegram · Black Triangle" width="132" height="36"></a>
  <a href="https://max.ru/black_triangle_tg"><img src=".github/channels/max.svg" alt="MAX · Black Triangle" width="132" height="36"></a>
  <a href="https://vkvideo.ru/@club236684424"><img src=".github/channels/vk-video-en.svg" alt="VK Video · Black Triangle" width="132" height="36"></a>
</p>

A Chrome extension. The YouTube player's fullscreen button no longer switches the
browser into system fullscreen — the video fills the Chrome window instead, while the
tab strip, the address bar and your taskbar all stay where they are.

The player still gets its genuine fullscreen layout: large controls, hidden sidebar,
everything as usual. Just without system fullscreen.

<p align="center">
  <img src="icons/icon128.png" width="96" alt="Extension icon">
</p>

## Features

* Every way into fullscreen leads to the window-filling mode instead: the player
  button, the <kbd>F</kbd> key, and double-clicking the video.
* Leaving works the same ways, plus <kbd>Esc</kbd>.
* Works on YouTube watch pages and in embedded players on any site.
* No settings, no background process, no network requests.

## Installation

In short: `chrome://extensions` → **Developer mode** → **Load unpacked** → select the
project folder.

A detailed step-by-step guide with verification and troubleshooting lives in
[INSTALL.en.md](INSTALL.en.md).

## Usage

| Action | Result |
| --- | --- |
| Fullscreen button in the player | video fills the Chrome window |
| <kbd>F</kbd> key | same |
| Double click on the video | same |
| Repeating any of the above | leaves the mode |
| <kbd>Esc</kbd> | leaves the mode |
| <kbd>F11</kbd> | ordinary Chrome window fullscreen |

The extension does not touch <kbd>F11</kbd>. Combined with the window-filling mode it
gives you a picture without a single piece of browser interface — the closest equivalent
of real fullscreen.

## Where it works

* `youtube.com` — watch pages, Shorts, the standalone player pages;
* `youtube-nocookie.com`;
* YouTube players embedded through an `<iframe>` on third-party sites.

## How it works

Neither the player's markup nor its logic is touched — the **Fullscreen API** is replaced
instead.

`src/page-hook.js` runs in the page's main world (`world: "MAIN"`) on YouTube domains.
It intercepts `Element.prototype.requestFullscreen`, `document.exitFullscreen` and their
WebKit-prefixed relatives, replaces the `document.fullscreenElement` and
`document.webkitIsFullScreen` getters, and then dispatches the `fullscreenchange` and
`webkitfullscreenchange` events itself.

The player believes it has entered fullscreen and applies its whole fullscreen layout on
its own: the `ytp-fullscreen` class, the `fullscreen` attribute on `ytd-app`, large
controls, hidden sidebar. The browser, meanwhile, never enters system fullscreen.

This is exactly why replacing the button in the DOM is unnecessary: the button, the
<kbd>F</kbd> key and the double click all end up calling `requestFullscreen()` — replacing
the API replaces every entry point at once.

Verified against the live site: on a watch page YouTube requests fullscreen on the
`<html>` element (nothing to stretch — it already fills the window), while an embedded
player requests it on `#movie_player`, which is expanded by a rule from
`src/fullscreen.css`. YouTube's stylesheets never use the `:fullscreen` pseudo-class, so
faking the state is enough.

### Embedded players

`src/frame-bridge.js` runs in the isolated world on every site and is needed only for
embedded players: a player inside an `<iframe>` can only ever grow to the size of that
`<iframe>`. So the frame tells its parent page that the mode has been entered, and the
parent stretches the `<iframe>` across the whole window.

While the mode is active, `transform`, `filter`, `contain` and similar properties are
suppressed on the frame's ancestors: any one of them turns an ancestor into a containing
block for `position: fixed`, which would keep the player inside its own box instead of
the window.

Only a frame whose address points at a YouTube domain is ever expanded, so an arbitrary
page cannot use this message to blow up some unrelated `<iframe>`.

## Permissions and privacy

The extension requests no `permissions` entries at all and has no background page. It
collects nothing, sends nothing anywhere and stores nothing — neither in storage nor in
cookies.

The `frame-bridge.js` content script is declared for `<all_urls>` because an embedded
YouTube player may live on any site, and stretching the `<iframe>` is necessarily the
parent page's job. Until a message arrives from a YouTube frame the script does nothing
at all: it merely subscribes to `message` and `keydown` events.

## Limitations

* **Chrome's own interface is not covered.** Tab content is painted strictly inside the
  content area, and Chrome offers no API that would let an extension hide the tab strip
  or the address bar. If you want a view with no interface whatsoever, use <kbd>F11</kbd>.
* **Real fullscreen on YouTube is fully replaced.** That is deliberate; disabling the
  extension brings it back.
* An exotic layout on a third-party site could in theory keep an embedded player from
  expanding correctly. The common cases (`transform`, `filter`, `contain`, `clip-path` on
  ancestors) are handled.
* Tested in Chrome on Linux. Other Chromium browsers (Edge, Brave, Vivaldi, Opera) should
  behave identically; Firefox has not been tested.

## Requirements

Chrome or another Chromium-based browser, version **111** or newer — that is when
`world: "MAIN"` for content scripts became supported in the manifest.

## Project layout

```
manifest.json          extension manifest (Manifest V3)
src/page-hook.js       Fullscreen API replacement, main world, YouTube domains
src/frame-bridge.js    expands the <iframe> of an embedded player, all sites
src/fullscreen.css     styles for the window-filling mode
_locales/              names and descriptions for Chrome (ru, en)
icons/                 extension icons
tools/make-icons.py    icon generation
```

There is no build step: the extension is three source files and loads as it is.

## Turning it off

The whole extension rests on replacing the Fullscreen API, so disabling it restores
YouTube's stock behaviour instantly: flip the switch on `chrome://extensions` and reload
the tab.

## Authors

See [AUTHORS.md](AUTHORS.md).

## License

[GNU General Public License v3.0](LICENSE), or (at your option) any later version.
