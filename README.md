# Live2D 看板娘使用文档

本项目在网页上显示一个可拖动的 Live2D 看板娘，同时支持 Cubism 2（v2）和 Cubism 3 及以上（v5）模型。

页面只需要关心两件事：**让看板娘做动作**、**让看板娘显示消息**。其余能力（自动消息、问候、悬停/点击提示、复制和切回页面提示）由一份可选的消息配置文件驱动。

## 目录

- [功能概览](#功能概览)
- [快速开始](#快速开始)
- [配置项](#配置项)
- [配置动作](#配置动作)
- [浏览器接口](#浏览器接口)
- [消息配置](#消息配置)
- [界面与拖动](#界面与拖动)
- [本地演示](#本地演示)
- [构建与测试](#构建与测试)
- [从 1.0 迁移](#从-10-迁移)
- [常见问题](#常见问题)
- [目录结构](#目录结构)
- [许可](#许可)

## 功能概览

- 一个页面只显示一个看板娘，初始化时指定模型，不在运行时换模型或换装。
- 根据模型 JSON 内容自动识别 v2 / v5，并只在实际加载对应版本时请求对应 Core。
- v5 运行时额外请求的 SDK 脚本只有配置的 `live2dcubismcore.min.js`；v5 框架代码随本组件打包并按需加载。
- 浏览器接口只有 `ready`、`showMessage`、`triggerAction`。
- 使用指针事件拖动，支持鼠标和触摸，位置限制在窗口内。
- 保留配置驱动的自动消息、时间/季节问候、页面悬停/点击消息、复制和切回页面消息。
- 不包含工具栏、退出按钮、点击模型身体的反馈、模型列表与换装逻辑。

## 快速开始

页面引入样式和脚本：

```html
<link rel="stylesheet" href="/dist/waifu.css">
<script type="module" src="/dist/waifu-tips.js"></script>
```

初始化看板娘：

```js
const widget = window.initWidget({
  model: 'https://example.com/models/haru/haru.model3.json',

  // Core 只在加载对应版本时才请求，可以换成自己部署的地址
  cubism2Core: 'https://example.com/core/live2d.min.js',
  cubism5Core: 'https://example.com/core/live2dcubismcore.min.js',

  // 页面业务动作名 → 模型自己的动作分组或表情
  actions: {
    greet: { motion: 'Tap' },
    wave: { motion: 'Tap', index: 0 },
    shy: { expression: 'F01' },
  },

  // 可选：自动消息和页面提示规则
  waifuPath: '/waifu-tips.json',

  drag: true,
  logLevel: 'info',
});
```

初始化行为：

- `initWidget` 同步返回控制器，并把同一个对象挂到 `window.live2dWidget`。
- 同一页面重复调用 `initWidget` 不会创建第二个看板娘，而是打印警告并返回已有实例。
- 无效配置会同步抛出 `TypeError`，不会插入任何 DOM。
- 初始化异步进行，完成后会显示看板娘；模型、Core 和消息配置就绪前就可以调用浏览器接口，它们会自动等待初始化完成。

## 配置项

`initWidget(config)` 接收一个对象：

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `model` | `string` | 是 | — | 模型 JSON 的地址，例如 `.model.json`（v2）或 `.model3.json`（v5） |
| `cubism2Core` | `string` | 按需 | — | v2 Core（`live2d.min.js`）的完整 URL；加载 v2 模型时必填 |
| `cubism5Core` | `string` | 按需 | — | v5 Core（`live2dcubismcore.min.js`）的完整 URL；加载 v5 模型时必填 |
| `actions` | `object` | 否 | `{}` | 业务动作名到模型动作或表情的映射，见下文 |
| `waifuPath` | `string` | 否 | — | 消息配置文件 URL；不填时只保留页面主动调用的消息 |
| `drag` | `boolean` | 否 | `true` | 是否允许拖动看板娘 |
| `logLevel` | `string` | 否 | `'info'` | 日志级别：`error`、`warn`、`info`、`trace` |

注意：

- 模型和资源地址需要页面可以访问；跨域时对方需要允许 CORS（模型 JSON、Core、贴图、动作等资源都会由浏览器直接请求）。
- 模型版本由 JSON 内容判断：包含 `FileReferences` 或 `Version` 为 `3` 时按 v5 处理，否则按 v2 处理，不依赖文件扩展名。
- Core 地址只在实际加载该版本模型时使用；对应 Core 脚本已被页面提前加载（页面存在全局变量 `Live2D` 或 `Live2DCubismCore`）时不会重复请求。
- `waifuPath` 请求失败或内容无效时只记录警告并禁用自动消息，不影响模型、动作和页面自定义消息。

## 配置动作

`actions` 的键是页面使用的业务动作名，值是模型上的动作或表情：

```js
actions: {
  // 在模型的动作分组 Greeting 中随机播放一个动作
  greet: { motion: 'Greeting' },

  // 播放分组 Greeting 中序号为 1 的动作（从 0 开始）
  wave: { motion: 'Greeting', index: 1 },

  // 切换表情
  shy: { expression: 'F01' },
}
```

- `motion` 填模型配置里的动作分组名（v2 是模型 JSON 的 `motions` 键；v5 是 `FileReferences.Motions` 键）。
- `index` 可省略；省略时在该分组内随机选一个动作。填写时必须是非负整数且在分组动作数量范围内。
- `expression` 填模型配置里的表情名称（v2 的 `expressions[].name`；v5 的 `FileReferences.Expressions[].Name`）。
- 一个动作名只能配置 `motion` 或 `expression` 其中一种；配置不合法时 `initWidget` 会同步抛出 `TypeError`。

## 浏览器接口

`initWidget` 返回的对象以及 `window.live2dWidget` 暴露以下三个成员：

### `ready`

模型、Core 和运行时完成初始化后兑现的 Promise。

```js
await window.live2dWidget.ready;
```

初始化失败时 `ready` 会拒绝，错误对象是带 `code` 的 `Error`。

### `showMessage(text, options?)`

显示一段自定义消息，返回 Promise。文字始终按纯文本渲染（不会解析 HTML）。

```js
await live2dWidget.showMessage('保存成功');
await live2dWidget.showMessage('处理中，请稍候', { duration: 0 });
await live2dWidget.showMessage(''); // 清除当前消息，交还给自动消息
```

- `duration` 默认 `4000` 毫秒；传 `0` 表示保持显示，直到被下一条消息替换或调用空字符串清除。
- 后到的页面消息总是替换当前消息，包括正在显示的问候或自动消息。
- 页面消息显示期间，自动消息不会覆盖它；消息消失或清除后自动消息会按原有节奏继续。
- 传入空字符串会清除当前消息；`text` 不是字符串或 `duration` 不是非负数字时会拒绝并抛出 `TypeError`。
- 调用会等待 `ready`；初始化失败时 Promise 会以同样的错误拒绝。

### `triggerAction(name)`

触发 `actions` 中配置的动作，返回 Promise，结果为 `ActionResult`：

```js
const result = await live2dWidget.triggerAction('greet');

if (result.ok) {
  console.log('动作已开始');
} else {
  console.warn(result.code);
}
```

可能的返回值：

| 返回值 | 说明 |
| --- | --- |
| `{ ok: true }` | 动作或表情已触发 |
| `{ ok: false, code: 'ACTION_NOT_FOUND' }` | `actions` 中没有这个业务动作名 |
| `{ ok: false, code: 'MOTION_NOT_FOUND' }` | 模型没有该动作分组、序号越界，或运行时未能开始播放 |
| `{ ok: false, code: 'EXPRESSION_NOT_FOUND' }` | 模型没有该表情，或运行时未能切换 |

触发新动作不会排队，直接交给当前模型处理。调用会等待 `ready`；初始化失败时 Promise 会拒绝。

### 初始化失败时的错误码

`ready` 以及等待 `ready` 的接口会以带 `code` 的错误拒绝，常见错误码：

| `code` | 含义 |
| --- | --- |
| `MODEL_FETCH_FAILED` | 模型 JSON 请求失败（网络错误或非 2xx 状态） |
| `MODEL_JSON_INVALID` | 模型 JSON 解析失败或不是对象 |
| `CORE_PATH_MISSING` | 当前模型版本没有配置对应的 Core 地址 |
| `CORE_LOAD_FAILED` | Core 脚本请求失败或加载超时（默认 15 秒） |
| `CORE_GLOBAL_MISSING` | Core 脚本加载完成但没有提供 `Live2D` 或 `Live2DCubismCore` |
| `RUNTIME_UNAVAILABLE` | 对应版本的运行时模块加载失败，或初始化过程中出现未归类的错误 |
| `MODEL_LOAD_FAILED` | 模型运行时加载模型资源失败 |
| `WEBGL_UNAVAILABLE` | 浏览器无法为模型创建所需的 WebGL 上下文 |

## 消息配置

`waifuPath` 指向的 JSON 是可选的。示例文件见 [`dist/waifu-tips.json`](dist/waifu-tips.json)。

```json
{
  "message": {
    "default": ["今天也要加油呀～", "休息一下，看看远处吧。"],
    "welcome": "欢迎来到 $1",
    "referrer": "你从 $1 来到这里",
    "copy": "复制成功，记得注明出处哦～",
    "visibilitychange": "欢迎回来！"
  },
  "time": [
    { "hour": "0-5", "text": "夜深了，早点休息吧。" },
    { "hour": "6-11", "text": "早上好，新的一天开始了！" },
    { "hour": "12-17", "text": "下午好，记得补充水分。" },
    { "hour": "18-23", "text": "晚上好，今天辛苦了。" }
  ],
  "seasons": [
    { "date": "3/1-5/31", "text": "{year} 年的春天来了。" },
    { "date": "6/1-8/31", "text": "夏天到了，注意防晒和补水。" },
    { "date": "9/1-11/30", "text": "秋天到了，很适合散步。" },
    { "date": "12/1-2/28", "text": "冬天到了，记得多穿一点。" }
  ],
  "mouseover": [
    { "selector": "button, a", "text": ["要试试「{text}」吗？", "这个「{text}」好像不错。"] }
  ],
  "click": [
    { "selector": "button", "text": "你点击了「{text}」" }
  ]
}
```

各字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `message.default` | `string \| string[]` | 空闲自动消息池；字符串会当作单元素数组 |
| `message.welcome` | `string` | 欢迎语模板，支持 `$1`、`$2` 等参数；`$1` 是页面标题 |
| `message.referrer` | `string` | 跨站来源模板，支持 `$1`；`$1` 是来源域名。与欢迎语一起显示 |
| `message.copy` | `string` | 用户复制页面内容时显示的消息 |
| `message.visibilitychange` | `string` | 页面切回可见时显示的消息 |
| `time` | `{ hour, text }[]` | 首页按时间段问候。`hour` 格式为 `开始-结束`（小时，包含两端） |
| `seasons` | `{ date, text }[]` | 当前日期命中 `date` 时加入自动消息池；`text` 可用 `{year}`，替换为当前年份。`date` 格式为 `月/日-月/日`，支持跨年范围（如 `12/1-2/28`） |
| `mouseover` | `{ selector, text }[]` | 指针进入匹配元素时显示；`text` 可用 `{text}`，替换为目标元素文字 |
| `click` | `{ selector, text }[]` | 点击匹配元素时显示；`text` 可用 `{text}` |

消息规则：

- **问候**：配置文件加载并完成初始化后显示。在首页（路径为 `/`）时优先匹配 `time` 中的时间段文案；其他页面使用 `welcome` 模板；来源为其他站点时用 `referrer` 模板加上来源问候。
- **自动消息**：页面空闲 20 秒后显示 `message.default` 和当前季节文案，之后空闲期间每 20 秒显示一次。鼠标移动或键盘操作会重新开始 20 秒计时。自动消息池为空时不显示。
- **悬停 / 点击**：使用页面级事件委托匹配 `selector`，不需要给页面元素单独绑定事件。一个事件只匹配第一条命中的规则；重复停留在同一选择器匹配的元素上不会反复提示。
- **复制**：页面触发 `copy` 事件时显示 `message.copy`。
- **切回页面**：页面从后台变为可见（`visibilitychange` 且未隐藏）时显示 `message.visibilitychange`。
- **优先级**：问候 > 自动 / 复制 / 切回页面 > 悬停 / 点击。低优先级消息不会打断高优先级消息；同优先级后到的消息替换当前消息；被忽略的消息不排队、不补播。页面接口 `showMessage` 的消息优先级最高，始终替换当前消息，显示期间不会被自动消息覆盖。
- 配置里的文案会作为 HTML 写入提示框，请只使用可信的配置；浏览器接口传入的文字始终按纯文本渲染。
- 配置文件请求失败、不是有效 JSON 或结构不符合要求时会记录警告，并当作没有自动消息处理。

## 界面与拖动

- 看板娘由页面外壳 `#waifu`、提示框 `#waifu-tips` 和画布容器 `#waifu-canvas` 组成，画布由运行时动态创建。
- 默认开启拖动：从画布上按下并拖动即可移动整个看板娘，位置会被限制在当前浏览器窗口内；窗口缩小时会自动收回到可见范围。
- 拖动使用指针事件，支持鼠标和触摸；在画布上按下时不会选中文字。
- 不提供工具栏、退出/重新显示按钮或点击模型身体的互动；提示框不拦截拖动。

## 本地演示

先完成构建（见下一节），然后在仓库根目录启动任意静态文件服务，例如：

```bash
npx http-server . -p 8080
```

打开：

- v5 模型：<http://127.0.0.1:8080/demo/demo.html?version=5>
- v2 模型：<http://127.0.0.1:8080/demo/demo.html?version=2>

演示页提供三个按钮：触发 `greet`、触发 `shy`、显示自定义消息；也可以直接拖动看板娘或在控制台调用 `live2dWidget`。演示模型从 jsDelivr 加载，v5 Core 从 Live2D 官方地址加载，v2 Core 使用 `dist/live2d.min.js`。

## 构建与测试

需要 Node.js 和 npm。

```bash
npm install
```

构建 v5 支持需要 **Cubism SDK for Web 5-r.4** 作为构建输入：

1. 从 Live2D 官方下载 `CubismSdkForWeb-5-r.4.zip`；
2. 解压到 `src/CubismSdkForWeb-5-r.4`，确保其中包含 `Framework`、`Samples` 和 `Core` 目录。

该 SDK 目录已被 `.gitignore` 忽略，也不会随 npm 包发布。v5 框架代码在构建时打进看板娘的懒加载产物，运行时不会请求除 `live2dcubismcore.min.js` 之外的 SDK 脚本。

常用命令：

```bash
npm run build   # 清理旧产物，编译 TypeScript 并打包到 build/ 和 dist/
npm test        # 运行 Vitest 单元测试
npm run eslint  # 检查 src/ 代码风格
```

产物说明：

- `dist/waifu-tips.js`：浏览器入口，会加载 `dist/chunk/` 下的按需代码。
- `dist/waifu.css`：看板娘样式。
- `dist/waifu-tips.json`：消息配置示例，可复制后自行修改。
- `dist/live2d.min.js`：Cubism 2 Core 示例副本，不会打进 `waifu-tips.js`。
- `build/`：TypeScript 编译结果和类型声明，供从 npm 引用的使用方使用。

## 从 1.0 迁移

重构后的版本不保留旧配置兼容层：

- 移除配置项：`apiPath`、`cdnPath`、`modelId`、`modelTexturesId`、`tools`、`showToggleAfterQuit`。
- 新增配置项：`model`（必填，模型 JSON 地址）、`cubism2Core`、`cubism5Core`、`actions`。
- `waifuPath` 仍指向消息配置 JSON，但配置结构已精简：不再读取模型列表，也不再使用 `changeSuccess`、`changeFail`、`photo`、`goodbye`、`hitokoto`、`hoverBody`、`tapBody`、`message.console` 等字段。
- 浏览器接口从只暴露 `initWidget` 变为 `window.initWidget` 加 `window.live2dWidget`，后者提供 `ready`、`showMessage`、`triggerAction`。
- 工具栏、退出/重新显示按钮、换模型、换装、点击模型身体反馈以及对应的本地存储均已移除。
- 提示框消息状态不再写入 `sessionStorage`，改为保存在看板娘内部；页面主动消息支持 `duration` 参数。

## 常见问题

**模型加载失败，提示 `MODEL_FETCH_FAILED` 或 `MODEL_JSON_INVALID`**
检查 `model` 地址是否可以从浏览器直接访问、是否返回 2xx JSON，跨域时目标服务器是否允许 CORS。

**提示 `CORE_PATH_MISSING`**
根据模型版本配置 `cubism2Core` 或 `cubism5Core`。两个地址可以都配置，也可以只配置当前模型使用的版本。

**提示 `CORE_LOAD_FAILED` / `CORE_GLOBAL_MISSING`**
确认 Core 脚本 URL 可访问且内容正确。v2 的 `live2d.min.js` 加载后会提供全局 `Live2D`；v5 的 `live2dcubismcore.min.js` 会提供全局 `Live2DCubismCore`。Core 脚本加载超时时间为 15 秒。

**模型不显示或贴图缺失**
确认浏览器支持 WebGL2，模型 JSON 中引用的贴图、动作、物理等相对路径都正确，并且跨域资源开启 CORS。

**动作返回 `MOTION_NOT_FOUND` / `EXPRESSION_NOT_FOUND`**
查看模型 JSON 中实际的动作分组名（及该分组下有几个动作）、表情名称，确认与 `actions` 里的配置一致；`index` 从 0 开始。

**没有自动消息**
检查 `waifuPath` 是否配置且可以请求；只保留页面接口消息时可以把 `waifuPath` 留空。自动消息需要页面空闲满 20 秒，期间鼠标移动或键盘输入会重置计时。

**提示框文案里出现 HTML**
消息配置文件中的文案允许 HTML（仅使用可信配置）；如果希望原样显示，请使用 `live2dWidget.showMessage()` 从页面传入。

## 目录结构

- `src/cubism2/`、`src/cubism5/`：v2 和 v5 运行时实现。
- `src/model/`：版本识别、Core 加载、模型来源与两个版本的适配层。
- `src/message/`：消息展示、优先级、模板与规则调度。
- `src/config.ts`、`src/actions.ts`、`src/types.ts`、`src/errors.ts`：配置、动作与类型/错误定义。
- `src/widget.ts`：看板娘控制器与初始化流程。
- `src/waifu-tips.ts`：浏览器入口和单实例封装。
- `src/ui.ts`、`src/drag.ts`：页面外壳与拖动。
- `tests/`：Vitest 单元测试。
- `demo/demo.html`：v2 / v5 演示页。
- `scripts/clean.mjs`：构建前清理脚本。

## 许可

本项目使用 GPL-3.0-or-later。Cubism SDK for Web 和 Live2D Cubism Core 的使用受 Live2D 相应许可协议约束；本仓库不包含 Cubism SDK 源码或任何模型资源。
