# Live2D Widget

Display one draggable Live2D character on a web page. Both Cubism 2 (v2) and Cubism 3+ (v5) models are supported. Page scripts can trigger model actions and show custom messages; configuration-driven idle messages, greetings, hover/click messages, copy and visibility messages are also supported.

## Features

- One widget per page. The model is chosen at initialization; there is no model or outfit switching UI.
- The Cubism version is detected from the model JSON content. Only the required Core is loaded.
- For v5, the only SDK script loaded at runtime is the configured `live2dcubismcore.min.js`. The v5 framework is bundled with this widget and lazy-loaded.
- The browser API consists of `ready`, `showMessage`, and `triggerAction`.
- Pointer-event dragging works with mouse and touch and keeps the widget inside the viewport.
- No toolbar, quit button, or click-on-model feedback.

## Build

```bash
git clone https://github.com/stevenjoezhang/live2d-widget.git
cd live2d-widget
npm install
```

Building v5 support requires Cubism SDK for Web 5-r.4 as a **build input**. Download it from Live2D and extract it to `src/CubismSdkForWeb-5-r.4` with `Framework`, `Samples`, and `Core` present. The directory is git-ignored; no framework files are loaded at runtime.

```bash
npm run build
npm test
npm run eslint
```

## Quick start

```html
<link rel="stylesheet" href="/dist/waifu.css">
<script type="module" src="/dist/waifu-tips.js"></script>
```

```js
const widget = window.initWidget({
  model: 'https://example.com/models/haru/haru.model3.json',
  cubism2Core: 'https://example.com/core/live2d.min.js',
  cubism5Core: 'https://example.com/core/live2dcubismcore.min.js',
  actions: {
    greet: { motion: 'Tap' },
    wave: { motion: 'Tap', index: 0 },
    shy: { expression: 'F01' },
  },
  waifuPath: '/waifu-tips.json',
  drag: true,
  logLevel: 'info',
});
```

`initWidget` synchronously returns a controller and exposes the same object as `window.live2dWidget`. Repeated calls return the existing instance. Invalid configuration throws `TypeError` synchronously.

A Core path is required only for the version being loaded. `waifuPath` is optional. Model and Core URLs must be reachable and CORS-enabled when hosted on another origin.

## Browser API

```js
const widget = window.live2dWidget;

await widget.ready;
await widget.showMessage('Saved');
await widget.showMessage('Working…', { duration: 0 });
await widget.showMessage('');

const result = await widget.triggerAction('greet');
// { ok: true } or { ok: false, code: 'ACTION_NOT_FOUND' | 'MOTION_NOT_FOUND' | 'EXPRESSION_NOT_FOUND' }
```

- Custom messages render as plain text. The default duration is 4000 ms. Page messages always replace the current message and are never overwritten by automatic messages. `duration: 0` keeps a message until replaced or cleared. An empty string clears it.
- `showMessage` and `triggerAction` wait for `ready`. Initialization failures reject `ready` and these methods with a `code` and message.
- Unknown actions and missing motion groups, indices, or expressions resolve to `{ ok: false, code }`.

## Message configuration

The JSON at `waifuPath` is optional; a missing or failed config only disables automatic messages. See [`dist/waifu-tips.json`](dist/waifu-tips.json).

Supported sections are `message` (`default`, `welcome`, `referrer`, `copy`, `visibilitychange`), `time`, `seasons`, `mouseover`, and `click`. Existing rules are preserved: idle messages after 20 seconds of inactivity, time-of-day and cross-site referrer greetings, seasonal messages in the idle pool, delegated hover/click messages with `{text}`, copy and visibility messages. Greetings have the highest automatic priority, idle/copy/visibility come next, and hover/click come last; lower priorities do not interrupt higher ones and ignored messages are not replayed. Page messages always take precedence. Text from the config may contain HTML; browser API messages are always plain text.

## Demo

After building, serve the repository root with a static file server and open `/demo/demo.html`. Use `?version=2` or `?version=5` to load the corresponding model. Demo models are fetched from the network.

## License

GPL-3.0-or-later. Cubism SDK for Web and Live2D Cubism Core are subject to Live2D's licenses. This repository contains neither the Cubism SDK source nor any model assets.
