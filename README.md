# Live2D Widget

在网页中添加 Live2D 看板娘。兼容 Cubism 2 与 Cubism 3/4/5 模型。

<details>
<summary>简体中文 | <a href="README.en.md">English</a></summary>
</details>

![](demo/screenshots/screenshot-2.png)

## 特性

- **零 SDK 依赖**：Cubism 5 运行时为自研实现，仅依赖外部加载的 `live2dcubismcore.min.js`（与 Cubism 2 依赖 `live2d.min.js` 的方式一致），不再捆绑 CubismSdkForWeb。
- **可编程 API**：`initWidget()` 返回 Widget 实例，可触发消息、动作、表情，切换模型与皮肤，监听事件等。
- **双格式产物**：浏览器版（IIFE，挂载 `window.Live2DWidgets`）与 ES Module 版。
- **完整功能**：渲染（含遮罩裁剪、加法/乘法混合）、动作、表情、物理、Pose、眨眼、呼吸、口型同步（动作配音）、点击/悬停检测、拖拽跟随。
- Vite 构建，TypeScript 全量类型。

## 快速开始

### 方式一：CDN 一键加载（浏览器版）

```html
<script src="https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/autoload.js"></script>
```

`autoload.js` 会自动加载样式表与浏览器版脚本，并调用 `initWidget()`。可参考 `dist/autoload.js` 源码修改 `live2d_path` 与配置项。

### 方式二：ES Module

```html
<link rel="stylesheet" href="https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/live2d-widgets.css">
<script type="module">
import { initWidget } from 'https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/live2d-widgets.es.js';

const widget = await initWidget({
  waifuPath: 'https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/waifu-tips.json',
  cubism2Path: 'https://fastly.jsdelivr.net/npm/live2d-widgets@2.0.0/dist/live2d.min.js',
  cubism5Path: 'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js',
});

widget.showMessage('你好！');
</script>
```

### 方式三：npm 包

```bash
npm install live2d-widgets
```

```js
import { initWidget } from 'live2d-widgets';
import 'live2d-widgets/dist/live2d-widgets.css';

const widget = await initWidget({ /* 配置 */ });
```

### 自托管

下载仓库 `dist/` 目录部署到服务器，将 `autoload.js` 中的 `live2d_path` 改为你的 `dist/` 目录 URL 即可。

## 配置项

`initWidget(config)` 的 `config` 支持以下字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `waifuPath` | `string` | 提示词配置文件（waifu-tips.json）路径，包含文案与本地模型列表 |
| `cdnPath` | `string` | CDN 根路径（提供 `model_list.json`），与 `waifuPath` 的 models 二选一 |
| `apiPath` | `string` | `cdnPath` 的旧称，已废弃 |
| `cubism2Path` | `string` | Cubism 2 核心脚本 `live2d.min.js` 路径（加载 Cubism 2 模型必需） |
| `cubism5Path` | `string` | Cubism 核心脚本 `live2dcubismcore.min.js` 路径（加载 Cubism 3+ 模型必需） |
| `modelId` | `number` | 初始模型序号 |
| `drag` | `boolean` | 是否允许拖拽看板娘 |
| `logLevel` | `string` | 日志等级：`error` / `warn` / `info` / `trace` |
| `motionVolume` | `number` | 动作配音（口型同步）音量，0~1 |

返回值：`Promise<Widget | null>`。当用户曾调用 `widget.disable()` 永久关闭看板娘时返回 `null`。

## Widget API

```js
const widget = await initWidget(config);
```

| 方法 | 说明 |
| --- | --- |
| `widget.showMessage(text, opts?)` | 显示气泡消息。`opts`: `{ timeout, priority, override }` |
| `widget.motion(group?, index?, priority?)` | 触发动作。`priority`: `'idle' \| 'normal' \| 'force'`；省略 group/index 时随机 |
| `widget.expression(name?)` | 触发表情；省略时随机 |
| `widget.setModel(idOrPath, opts?)` | 切换模型：列表序号或 model.json / model3.json 路径 |
| `widget.nextModel(opts?)` | 切换到下一个模型 |
| `widget.setTexture(idOrPath, opts?)` | 切换皮肤（纹理）：序号或配置文件路径 |
| `widget.randomTexture(opts?)` | 随机切换皮肤 |
| `widget.getModelInfo()` | 当前状态：`{ modelId, textureId, version, modelCount, motionGroups, expressions, settingPath }` |
| `widget.on(event, handler)` / `off` / `once` | 订阅事件，`on` 返回退订函数 |
| `widget.adjustScale(factor)` | 缩放视图（如 1.1 放大） |
| `widget.setDrag(x, y)` / `lookFront()` | 设置/复位视线跟随目标（-1~1） |
| `widget.hitTest(name, x, y)` | 命中检测（client 坐标），区域名如 `'head'`、`'body'` |
| `widget.photo(opts?)` | 导出当前帧 PNG dataURL |
| `widget.hide(opts?)` / `show()` | 隐藏（播放告别动画并显示恢复按钮）/ 显示 |
| `widget.disable()` | 永久关闭（写入 localStorage） |
| `widget.destroy()` | 销毁实例：停止渲染、移除 DOM 与监听器 |

`opts.silent = true` 可跳过内置提示文案（换装成功/失败、拍照、告别等）。

### 事件

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `tapBody` | - | 点击模型身体 |
| `tapHead` | - | 点击模型头部 |
| `hoverBody` | - | 鼠标悬停模型身体 |
| `motionFinished` | `{ group? }` | 动作播放结束 |
| `modelChanged` | `{ modelId, textureId, settingPath, version }` | 模型切换完成 |
| `textureChanged` | `{ modelId, textureId, settingPath }` | 皮肤切换完成 |
| `messageShown` | `{ text }` | 气泡消息显示 |
| `hidden` / `destroyed` | - | 隐藏 / 销毁 |

浏览器版同时保留旧版 `window` 事件 `live2d:tapbody`、`live2d:hoverbody` 以兼容第三方脚本。

## 从 v1 迁移

v2 为破坏性更新：

| v1 | v2 |
| --- | --- |
| `<script src=".../waifu-tips.js">` 后调用全局 `initWidget(config)` | `autoload.js` 或 `live2d-widgets.iife.js`，全局对象为 `window.Live2DWidgets.initWidget(config)`，返回 `Promise<Widget>` |
| `dist/waifu-tips.js` / `dist/waifu.css` | `dist/live2d-widgets.iife.js` / `dist/live2d-widgets.es.js` / `dist/live2d-widgets.css` |
| 工具栏按钮（`tools` 配置：hitokoto、photo、quit 等） | 已移除；等价能力通过 Widget API 自行实现（`widget.photo()`、`widget.hide()`、`widget.nextModel()`、`widget.randomTexture()` 等） |
| 无返回值 | `initWidget` 返回 Widget 实例，暴露全部能力 |

`waifu-tips.json` 中的 `changeSuccess` / `changeFail` / `goodbye` / `photo` 文案仍由对应的 API 调用触发。

## 开发

```bash
npm install
npm run dev        # Vite 开发服务器，打开 /demo/dev.html（源码直跑）或 /demo/local.html（本地模型）
npm run build      # 产出 dist/（ES + IIFE + CSS + d.ts + 静态资源）
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
```

- `demo/dev.html`：直接从 `src/` 运行（HMR）。
- `demo/local.html`：使用 `demo/models/` 下的本地模型（需自行下载，不入库）。
- `demo/api.html`：ES 产物 + Widget API 按钮演示。
- `demo/iife.html`：浏览器（IIFE）产物演示。
- `demo/demo.html`：与线上一致的 autoload 用法。

## 许可

代码部分采用 [GPL-3.0](LICENSE)。注意：Live2D 核心库（`live2d.min.js`、`live2dcubismcore.min.js`）与模型资源受 Live2D  proprietary 许可约束，请自行确认使用资格。
