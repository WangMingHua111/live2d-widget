# Live2D Widget

Add a Live2D waifu to your web page. Compatible with Cubism 2 and Cubism 3/4/5 models.

<details>
<summary><a href="README.md">简体中文</a> | English</summary>
</details>

![](demo/screenshots/screenshot-2.png)

## Features

- **No SDK dependency**: the Cubism 5 runtime is a self-contained implementation that only requires the externally loaded `live2dcubismcore.min.js` (mirroring how Cubism 2 relies on `live2d.min.js`). The CubismSdkForWeb framework is no longer bundled.
- **Programmable API**: `initWidget()` returns a Widget instance that can trigger messages, motions and expressions, switch models and skins, subscribe to events, and more.
- **Dual-format builds**: a browser (IIFE) bundle exposing `window.Live2DWidgets`, and an ES module bundle.
- **Full feature set**: rendering (clipping masks, additive/multiplicative blending), motions, expressions, physics, pose, eye blink, breath, lip sync (motion audio), tap/hover hit testing and pointer following.
- Built with Vite; fully typed TypeScript.

## Quick start

### Option 1: CDN autoload (browser bundle)

```html
<script src="https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/autoload.js"></script>
```

`autoload.js` loads the stylesheet and the browser bundle, then calls `initWidget()`. Inspect `dist/autoload.js` to change `live2d_path` and the configuration.

### Option 2: ES module

```html
<link rel="stylesheet" href="https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/live2d-widgets.css">
<script type="module">
import { initWidget } from 'https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/live2d-widgets.es.js';

const widget = await initWidget({
  waifuPath: 'https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/waifu-tips.json',
  cubism2Path: 'https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/live2d.min.js',
  cubism5Path: 'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js',
});

widget.showMessage('Hello!');
</script>
```

### Option 3: npm package

```bash
npm install live2d-widgets
```

```js
import { initWidget } from 'live2d-widgets';
import 'live2d-widgets/dist/live2d-widgets.css';

const widget = await initWidget({ /* config */ });
```

### Self hosting

Deploy the repository's `dist/` directory to your server and point `live2d_path` in `autoload.js` at its URL.

## Configuration

`initWidget(config)` accepts:

| Option | Type | Description |
| --- | --- | --- |
| `waifuPath` | `string` | Tips configuration (waifu-tips.json): messages plus the local model list |
| `cdnPath` | `string` | CDN root providing `model_list.json`; alternative to the local `models` list |
| `apiPath` | `string` | Deprecated alias of `cdnPath` |
| `cubism2Path` | `string` | URL of the Cubism 2 core script `live2d.min.js` (required for Cubism 2 models) |
| `cubism5Path` | `string` | URL of the Cubism core script `live2dcubismcore.min.js` (required for Cubism 3+ models) |
| `modelId` | `number` | Initial model index |
| `drag` | `boolean` | Allow dragging the widget |
| `logLevel` | `string` | `error` / `warn` / `info` / `trace` |
| `motionVolume` | `number` | Volume (0~1) of motion audio used for lip sync |

Returns `Promise<Widget | null>` — `null` when the widget was permanently disabled via `widget.disable()`.

## Widget API

```js
const widget = await initWidget(config);
```

| Method | Description |
| --- | --- |
| `widget.showMessage(text, opts?)` | Show a bubble message. `opts`: `{ timeout, priority, override }` |
| `widget.motion(group?, index?, priority?)` | Play a motion. `priority`: `'idle' \| 'normal' \| 'force'`; random when omitted |
| `widget.expression(name?)` | Apply an expression; random when omitted |
| `widget.setModel(idOrPath, opts?)` | Switch model by list index or by model.json / model3.json URL |
| `widget.nextModel(opts?)` | Switch to the next model |
| `widget.setTexture(idOrPath, opts?)` | Switch texture (skin) by index or setting URL |
| `widget.randomTexture(opts?)` | Switch to a random other texture |
| `widget.getModelInfo()` | `{ modelId, textureId, version, modelCount, motionGroups, expressions, settingPath }` |
| `widget.on(event, handler)` / `off` / `once` | Subscribe to events; `on` returns an unsubscribe function |
| `widget.adjustScale(factor)` | Scale the view (e.g. 1.1 to zoom in) |
| `widget.setDrag(x, y)` / `lookFront()` | Set/reset the gaze target (-1~1) |
| `widget.hitTest(name, x, y)` | Hit test in client coordinates, e.g. `'head'`, `'body'` |
| `widget.photo(opts?)` | Export the current frame as a PNG data URL |
| `widget.hide(opts?)` / `show()` | Hide (goodbye animation + restore button) / show |
| `widget.disable()` | Permanently disable (persisted in localStorage) |
| `widget.destroy()` | Tear down: stop rendering, remove DOM and listeners |

Pass `opts.silent = true` to skip the built-in messages (skin change success/fail, photo, goodbye...).

### Events

| Event | Payload | Description |
| --- | --- | --- |
| `tapBody` | - | Model body tapped |
| `tapHead` | - | Model head tapped |
| `hoverBody` | - | Pointer hovers the model body |
| `motionFinished` | `{ group? }` | A motion finished playing |
| `modelChanged` | `{ modelId, textureId, settingPath, version }` | Model switched |
| `textureChanged` | `{ modelId, textureId, settingPath }` | Texture switched |
| `messageShown` | `{ text }` | A bubble message was shown |
| `hidden` / `destroyed` | - | Widget hidden / destroyed |

The browser bundle keeps dispatching the legacy `window` events `live2d:tapbody` and `live2d:hoverbody` for third-party script compatibility.

## Migrating from v1

v2 contains breaking changes:

| v1 | v2 |
| --- | --- |
| Global `initWidget(config)` after loading `waifu-tips.js` | `autoload.js` or `live2d-widgets.iife.js`; global is `window.Live2DWidgets.initWidget(config)` returning `Promise<Widget>` |
| `dist/waifu-tips.js` / `dist/waifu.css` | `dist/live2d-widgets.iife.js` / `dist/live2d-widgets.es.js` / `dist/live2d-widgets.css` |
| Toolbar buttons (`tools` config: hitokoto, photo, quit, ...) | Removed; the same capabilities exist as Widget API calls (`widget.photo()`, `widget.hide()`, `widget.nextModel()`, `widget.randomTexture()`, ...) |
| No return value | `initWidget` returns the Widget facade exposing every capability |

The `changeSuccess` / `changeFail` / `goodbye` / `photo` messages in `waifu-tips.json` are still triggered by the corresponding API calls.

## Development

```bash
npm install
npm run dev        # Vite dev server; open /demo/dev.html (from source) or /demo/local.html (local models)
npm run build      # emits dist/ (ES + IIFE + CSS + d.ts + static assets)
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
```

- `demo/dev.html`: runs straight from `src/` with HMR.
- `demo/local.html`: uses models under `demo/models/` (download them yourself; not committed).
- `demo/api.html`: ES bundle plus Widget API buttons.
- `demo/iife.html`: browser (IIFE) bundle.
- `demo/demo.html`: the classic autoload usage.

## License

The code is licensed under [GPL-3.0](LICENSE). Note that the Live2D core libraries (`live2d.min.js`, `live2dcubismcore.min.js`) and model assets are governed by Live2D proprietary licenses; verify your eligibility separately.
