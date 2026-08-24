# Installation and updating

[Русский](INSTALL.md) · **English**

The extension is not published on the Chrome Web Store and is installed unpacked. No
build step is required: these are plain files that Chrome reads directly.

## What you need

* Chrome or another Chromium-based browser, version **111** or newer.
  Check yours at `chrome://version`.

## 1. Get the code

With Git:

```bash
git clone https://github.com/HelpFreedom/youtube-fullscreen-in-window.git
```

Without Git: on the repository page use **Code** → **Download ZIP** and unpack the
archive into a permanent folder. Chrome reads the extension's files from disk on every
start, so the folder must not be deleted or renamed after installation.

## 2. Load it into Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode** — the switch in the top right corner.
3. Click **Load unpacked**.
4. Select the project folder — the one that contains `manifest.json`
   (not `src`, not the archive, not the folder above it).

A card named **YouTube: Fullscreen Within the Window** appears in the list.

## 3. Verify

1. Reload any YouTube tabs you already had open — or simply open a video. This step is
   mandatory: content scripts only apply to pages loaded after the installation.
2. Click the **fullscreen** button in the bottom right corner of the player.
3. The video should fill the entire Chrome window while the tab strip and address bar
   stay visible. Press <kbd>Esc</kbd> or the button again to leave.

Try the <kbd>F</kbd> key and a double click on the video as well: they lead into the same
mode.

## Updating

```bash
cd youtube-fullscreen-in-window
git pull
```

Then press the reload button (the circular arrow) on the extension's card at
`chrome://extensions` and reload your YouTube tabs.

## Uninstalling

Press **Remove** on the extension's card at `chrome://extensions`. Nothing is left behind
in the browser: the extension uses neither storage nor cookies.

To restore YouTube's stock behaviour temporarily, just flip the switch on the card off
and reload the tab.

## Troubleshooting

**Nothing changed after installing.**
Reload the YouTube tab. The extension's scripts are injected while a page loads and do
not affect tabs that were already open.

**Chrome says "Manifest file is missing or unreadable".**
The wrong folder was selected. It must be the folder that contains `manifest.json`.

**The card shows an error mentioning `world` or `minimum_chrome_version`.**
Your browser is older than version 111. Update Chrome.

**The video expands but does not fill the whole window.**
Check the page zoom level (<kbd>Ctrl</kbd>+<kbd>0</kbd> resets it to 100%).

**An embedded player on a third-party site does not expand.**
Make sure the extension is enabled and the tab was reloaded after installation. If the
player only expands within its own frame, open the console (<kbd>F12</kbd>), look for
errors and please file an issue with the page address.

**Chrome warns about developer-mode extensions on every start.**
That is expected: it is the browser's standard behaviour for unpacked extensions. The
warning can be dismissed and the extension keeps working.

**Chrome's own interface is not covered.**
That is by design — a page physically cannot paint over the tab strip. If you want a view
with no interface at all, press <kbd>F11</kbd>.
