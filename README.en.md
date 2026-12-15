# Live2D Widget User Guide

This project displays a draggable Live2D character on a web page. It supports both Cubism 2 (v2) and Cubism 3+ (v5) models.

Pages only need to care about two things: **making the character perform an action** and **showing a message**. Everything else (idle messages, greetings, hover/click hints, copy and visibility messages) is driven by an optional message configuration file.

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Actions](#actions)
- [Browser API](#browser-api)
- [Message configuration](#message-configuration)
- [UI and dragging](#ui-and-dragging)
- [Local demo](#local-demo)
- [Build and test](#build-and-test)
- [Migrating from 1.0](#migrating-from-10)
- [Troubleshooting](#troubleshooting)
- [Project layout](#project-layout)
- [License](#license)

## Features

- One widget per page. The model is chosen at initialization; there is no runtime model or outfit switching.
- The Cubism version is detected from the model JSON content, and only the Core for the version actually loaded is requested.
- For v5, the only SDK script requested at runtime is the configured `live2dcubismcore.min.js`. The v5 framework is bundled with this component and lazy-loaded.
- The browser API consists of `ready`, `showMessage`, and `triggerAction`.
- Pointer-event dragging supports mouse and touch and keeps the widget inside the viewport.
- Configuration-driven idle messages, time/season greetings, hover/click messages, copy and visibility messages are retained.
- No toolbar, quit button, click-on-model feedback, model list, or outfit switching.

## Quick start

Include the stylesheet and script:

```html
<link rel="stylesheet" href="/dist/waifu.css">
<script type="module" src="/dist/waifu-tips.js"></script>
```

Initialize the widget:

```js
const widget = window.initWidget({
  model: 'https://example.com/models/haru/haru.model3.json',

  // Cores are requested only when the matching version is loaded.
  cubism2Core: 'https://example.com/core/live2d.min.js',
  cubism5Core: 'https://example.com/core/live2dcubismcore.min.js',

  // Page action names -> the model's motion groups or expressions
  actions: {
    greet: { motion: 'Tap' },
    wave: { motion: 'Tap', index: 0 },
    shy: { expression: 'F01' },
  },

  // Optional message rules
  waifuPath: '/waifu-tips.json',

  drag: true,
  logLevel: 'info',
});
```

Behavior:

- `initWidget` synchronously returns a controller and exposes the same object as `window.live2dWidget`.
- Calling `initWidget` again returns the existing instance and logs a warning instead of creating a second widget.
- Invalid configuration throws `TypeError` synchronously before inserting any DOM.
- Initialization is asynchronous. The browser API methods may be called before the widget is ready; they wait for initialization to finish.

## Configuration

`initWidget(config)` accepts an object:

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `model` | `string` | Yes | — | URL of the model JSON, e.g. `.model.json` (v2) or `.model3.json` (v5) |
| `cubism2Core` | `string` | As needed | — | Full URL of the v2 Core (`live2d.min.js`); required when loading a v2 model |
| `cubism5Core` | `string` | As needed | — | Full URL of the v5 Core (`live2dcubismcore.min.js`); required when loading a v5 model |
| `actions` | `object` | No | `{}` | Mapping from page action names to model motions or expressions |
| `waifuPath` | `string` | No | — | URL of the message configuration JSON; without it, only messages sent through the browser API are shown |
| `drag` | `boolean` | No | `true` | Whether the character can be dragged |
| `logLevel` | `string` | No | `'info'` | `error`, `warn`, `info`, or `trace` |

Notes:

- Model, Core, and resource URLs must be reachable by the page. Cross-origin hosts must allow CORS, because the browser requests the model JSON, Core, textures, motions, etc. directly.
- The model version is detected from JSON content: `FileReferences` or `Version === 3` means v5; anything else is treated as v2. File extensions are not used.
- A Core URL is only used when a model of that version is loaded. If the page already loaded a Core and the matching global (`Live2D` or `Live2DCubismCore`) exists, no script is requested again.
- If the `waifuPath` request fails or the config is invalid, a warning is logged and automatic messages are disabled. The model, actions, and page messages keep working.

## Actions

Keys in `actions` are page-facing names; values select a motion or expression on the model:

```js
actions: {
  // Play a random motion from the Greeting motion group
  greet: { motion: 'Greeting' },

  // Play motion index 1 from Greeting (zero-based)
  wave: { motion: 'Greeting', index: 1 },

  // Switch expression
  shy: { expression: 'F01' },
}
```

- `motion` is the motion group name from the model config (the `motions` key in a v2 model JSON, or a key under `FileReferences.Motions` for v5).
- `index` is optional. Without it, a motion is picked randomly from the group. If provided, it must be a non-negative integer within the group's motion count.
- `expression` is the expression name from the model config (`expressions[].name` for v2, `FileReferences.Expressions[].Name` for v5).
- An action must define exactly one of `motion` or `expression`. Invalid action configs throw `TypeError` synchronously from `initWidget`.

## Browser API

The object returned by `initWidget`, also available as `window.live2dWidget`, exposes:

### `ready`

A Promise that resolves after the model, Core, and runtime finish loading.

```js
await window.live2dWidget.ready;
```

If initialization fails, `ready` rejects with an `Error` carrying a `code`.

### `showMessage(text, options?)`

Shows a custom message and returns a Promise. The text is always rendered as plain text, never HTML.

```js
await live2dWidget.showMessage('Saved');
await live2dWidget.showMessage('Working…', { duration: 0 });
await live2dWidget.showMessage(''); // clear and hand control back to automatic messages
```

- `duration` defaults to `4000` ms. `0` keeps the message until it is replaced or cleared.
- A new page message always replaces the current message, including greetings and automatic messages.
- Automatic messages cannot overwrite a page message while it is visible; they resume their normal schedule after it disappears or is cleared.
- An empty string clears the current message. A non-string `text` or an invalid `duration` rejects with `TypeError`.
- The call waits for `ready`; initialization failures reject the returned Promise with the same error.

### `triggerAction(name)`

Triggers an action from `actions` and resolves to an `ActionResult`:

```js
const result = await live2dWidget.triggerAction('greet');

if (result.ok) {
  console.log('Motion started');
} else {
  console.warn(result.code);
}
```

Possible results:

| Result | Meaning |
| --- | --- |
| `{ ok: true }` | The motion or expression was triggered |
| `{ ok: false, code: 'ACTION_NOT_FOUND' }` | No action with that name is configured |
| `{ ok: false, code: 'MOTION_NOT_FOUND' }` | The model has no such motion group, the index is out of range, or the runtime could not start it |
| `{ ok: false, code: 'EXPRESSION_NOT_FOUND' }` | The model has no such expression, or the runtime could not switch to it |

New actions are not queued; they are handed directly to the current model. The call waits for `ready`; initialization failures reject the Promise.

### Initialization error codes

`ready` and any API call waiting for it reject with an `Error` carrying `code`. Common codes:

| `code` | Meaning |
| --- | --- |
| `MODEL_FETCH_FAILED` | Model JSON request failed (network error or non-2xx status) |
| `MODEL_JSON_INVALID` | Model JSON could not be parsed or is not an object |
| `CORE_PATH_MISSING` | No Core URL is configured for the detected model version |
| `CORE_LOAD_FAILED` | Core script request failed or timed out (15 seconds by default) |
| `CORE_GLOBAL_MISSING` | Core script loaded but did not provide `Live2D` or `Live2DCubismCore` |
| `RUNTIME_UNAVAILABLE` | The runtime module failed to load, or an unclassified initialization error occurred |
| `MODEL_LOAD_FAILED` | The model runtime failed to load model resources |
| `WEBGL_UNAVAILABLE` | The browser could not create the required WebGL context |

## Message configuration

The JSON referenced by `waifuPath` is optional. An example is included in [`dist/waifu-tips.json`](dist/waifu-tips.json).

```json
{
  "message": {
    "default": ["Keep going today!", "Take a break and look far away."],
    "welcome": "Welcome to $1",
    "referrer": "You came from $1",
    "copy": "Copied!",
    "visibilitychange": "Welcome back!"
  },
  "time": [
    { "hour": "0-5", "text": "It's late, get some rest." },
    { "hour": "6-11", "text": "Good morning!" },
    { "hour": "12-17", "text": "Good afternoon, stay hydrated." },
    { "hour": "18-23", "text": "Good evening!" }
  ],
  "seasons": [
    { "date": "3/1-5/31", "text": "Spring of {year} is here." },
    { "date": "6/1-8/31", "text": "Summer is here." },
    { "date": "9/1-11/30", "text": "Autumn is here." },
    { "date": "12/1-2/28", "text": "Winter is here, dress warmly." }
  ],
  "mouseover": [
    { "selector": "button, a", "text": ["Try \"{text}\"?", "Looks like a nice \"{text}\"."] }
  ],
  "click": [
    { "selector": "button", "text": "You clicked \"{text}\"" }
  ]
}
```

Fields:

| Field | Type | Description |
| --- | --- | --- |
| `message.default` | `string \| string[]` | Idle message pool; a string is treated as a one-element array |
| `message.welcome` | `string` | Welcome template supporting `$1`, `$2`, etc.; `$1` is the page title |
| `message.referrer` | `string` | Cross-site referrer template supporting `$1` (referrer hostname); shown with the welcome message |
| `message.copy` | `string` | Shown when the user copies page content |
| `message.visibilitychange` | `string` | Shown when the page becomes visible again |
| `time` | `{ hour, text }[]` | Homepage time-of-day greeting. `hour` is `start-end` in hours, inclusive |
| `seasons` | `{ date, text }[]` | Added to the idle pool when today matches `date`; `{year}` in `text` is replaced with the current year. `date` is `month/day-month/day`; ranges may cross New Year (e.g. `12/1-2/28`) |
| `mouseover` | `{ selector, text }[]` | Shown when the pointer enters a matching element; `{text}` is replaced with the target element's text |
| `click` | `{ selector, text }[]` | Shown when a matching element is clicked; supports `{text}` |

Rules:

- **Greetings**: shown after the config and widget finish loading. On the homepage (path `/`) a matching `time` greeting takes precedence; otherwise the `welcome` template is used. Cross-site referrers prepend the `referrer` template.
- **Idle messages**: shown after 20 seconds of inactivity using `message.default` plus current seasonal texts, then every 20 seconds while idle. Mouse movement or keyboard input resets the 20-second timer. If the pool is empty, nothing is shown.
- **Hover / click**: implemented with page-level event delegation; no per-element listeners are attached. Each event uses the first matching rule. Staying on the same matched selector does not repeat the message.
- **Copy**: `message.copy` is shown on the page `copy` event.
- **Visibility**: `message.visibilitychange` is shown when the page becomes visible (`visibilitychange` and not hidden).
- **Priority**: greeting > idle / copy / visibility > hover / click. Lower priority messages do not interrupt higher ones; equal priority replaces the current message; ignored messages are not queued or replayed. Messages sent through `showMessage` have the highest priority and always replace the current message; automatic messages cannot overwrite them while visible.
- Config texts are inserted as HTML, so only use trusted configuration. Texts passed to the browser API are always rendered as plain text.
- A failed request, invalid JSON, or malformed message config logs a warning and is treated as an empty configuration.

## UI and dragging

- The widget consists of `#waifu`, the tips box `#waifu-tips`, and the canvas host `#waifu-canvas`; the runtime creates the canvas dynamically.
- Dragging is enabled by default. Press on the canvas and drag to move the whole widget; its position is clamped to the viewport and adjusted on window resize.
- Dragging uses pointer events for mouse and touch. Pressing on the canvas does not select text.
- There is no toolbar, quit/restore button, or click-on-model feedback. The tips box does not block dragging.

## Local demo

Build first (see the next section), then serve the repository root with any static file server, for example:

```bash
npx http-server . -p 8080
```

Open:

- v5 model: <http://127.0.0.1:8080/demo/demo.html?version=5>
- v2 model: <http://127.0.0.1:8080/demo/demo.html?version=2>

The demo has buttons for `greet`, `shy`, and a custom message. You can also drag the character or call `live2dWidget` from the console. Demo models come from jsDelivr; the v5 Core comes from Live2D's official URL, and the v2 Core uses `dist/live2d.min.js`.

## Build and test

Requires Node.js and npm.

```bash
npm install
```

Building v5 support requires **Cubism SDK for Web 5-r.4** as a build input:

1. Download `CubismSdkForWeb-5-r.4.zip` from Live2D.
2. Extract it to `src/CubismSdkForWeb-5-r.4` with `Framework`, `Samples`, and `Core` present.

The SDK directory is ignored by Git and excluded from the npm package. The v5 framework is compiled into the widget's lazy-loaded bundle; at runtime no SDK script other than `live2dcubismcore.min.js` is requested.

Commands:

```bash
npm run build   # clean old output, compile TypeScript, bundle to build/ and dist/
npm test        # run Vitest unit tests
npm run eslint  # lint src/
```

Outputs:

- `dist/waifu-tips.js`: browser entry; loads lazy chunks from `dist/chunk/`.
- `dist/waifu.css`: widget styles.
- `dist/waifu-tips.json`: example message config.
- `dist/live2d.min.js`: sample Cubism 2 Core, not bundled into `waifu-tips.js`.
- `build/`: TypeScript output and declarations for npm consumers.

## Migrating from 1.0

There is no compatibility layer for the old configuration:

- Removed options: `apiPath`, `cdnPath`, `modelId`, `modelTexturesId`, `tools`, `showToggleAfterQuit`.
- New options: `model` (required model JSON URL), `cubism2Core`, `cubism5Core`, `actions`.
- `waifuPath` still points to the message config JSON, but the format is trimmed: model lists and `changeSuccess`, `changeFail`, `photo`, `goodbye`, `hitokoto`, `hoverBody`, `tapBody`, `message.console` are no longer used.
- The browser entry exposes `window.initWidget` and `window.live2dWidget`; the latter provides `ready`, `showMessage`, `triggerAction`.
- The toolbar, quit/restore button, model/outfit switching, click-on-model feedback, and related local storage are removed.
- Message state is kept inside the widget instead of `sessionStorage`. Page messages support a `duration` option.

## Troubleshooting

**Model fails with `MODEL_FETCH_FAILED` or `MODEL_JSON_INVALID`**
Check that the browser can fetch the `model` URL directly, that it returns a 2xx JSON response, and that cross-origin hosts allow CORS.

**`CORE_PATH_MISSING`**
Configure `cubism2Core` or `cubism5Core` for the model version in use. Both addresses may be supplied; only the needed one is requested.

**`CORE_LOAD_FAILED` / `CORE_GLOBAL_MISSING`**
Check that the Core URL is reachable and contains the right script. `live2d.min.js` exposes `Live2D`; `live2dcubismcore.min.js` exposes `Live2DCubismCore`. Core scripts time out after 15 seconds.

**Model is invisible or textures are missing**
Check WebGL2 support, that relative paths in the model JSON resolve correctly, and that cross-origin resources allow CORS.

**`MOTION_NOT_FOUND` / `EXPRESSION_NOT_FOUND`**
Check the motion group names (and their motion counts) and expression names in the model JSON against `actions`. `index` starts at 0.

**No automatic messages**
Check that `waifuPath` is set and reachable, or leave it unset to use only page messages. Idle messages require 20 seconds of inactivity; mouse movement or keyboard input resets the timer.

**HTML appears in a message**
Texts in the message config may contain HTML (trusted config only). To show literal text, send the message from the page with `live2dWidget.showMessage()`.

## Project layout

- `src/cubism2/`, `src/cubism5/`: runtime implementations.
- `src/model/`: version detection, Core loading, model source, and version adapters.
- `src/message/`: message presentation, priorities, templates, and rule scheduling.
- `src/config.ts`, `src/actions.ts`, `src/types.ts`, `src/errors.ts`: config, actions, types, and errors.
- `src/widget.ts`: widget controller and initialization.
- `src/waifu-tips.ts`: browser entry and singleton wrapper.
- `src/ui.ts`, `src/drag.ts`: page shell and dragging.
- `tests/`: Vitest unit tests.
- `demo/demo.html`: v2/v5 demo page.
- `scripts/clean.mjs`: pre-build cleanup script.

## License

GPL-3.0-or-later. Cubism SDK for Web and Live2D Cubism Core are subject to Live2D's licenses. This repository contains neither Cubism SDK source nor any model assets.
