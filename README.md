# Live2D Widget

在网页上显示一个可拖动的 Live2D 看板娘，同时支持 Cubism 2（v2）和 Cubism 3 及以上（v5）模型。页面可以在浏览器中触发模型动作、显示自定义消息；也支持配置驱动的自动消息、问候、页面悬停/点击提示、复制和切回页面提示。

## 特性

- 一个页面一个看板娘，模型在初始化时确定，不需要换模型或换装。
- 根据模型 JSON 内容自动识别 v2 / v5，并只在需要时加载对应的 Core。
- v5 运行时额外加载的 SDK 脚本只有配置的 `live2dcubismcore.min.js`；v5 框架代码随本组件打包并按需加载。
- 浏览器接口只有 `ready`、`showMessage`、`triggerAction`。
- 拖动使用指针事件，支持鼠标和触摸，位置限制在窗口内。
- 没有工具栏、退出按钮和点击模型身体的互动。

## 构建

```bash
git clone https://github.com/stevenjoezhang/live2d-widget.git
cd live2d-widget
npm install
```

加载 v5 模型需要 Cubism SDK for Web 5-r.4 作为**构建输入**。请从 Live2D 官方获取并解压到 `src/CubismSdkForWeb-5-r.4`，确保其中包含 `Framework`、`Samples` 和 `Core`。该目录已被 `.gitignore` 忽略；运行时不需要额外加载框架文件。

```bash
npm run build
npm test
npm run eslint
```

`src` 中的 TypeScript 编译到 `build`，再由 Rollup 打包到 `dist`。`dist/waifu-tips.js` 是浏览器入口，Core 脚本不会打进入口文件。

## 快速开始

页面引入样式和入口脚本：

```html
<link rel="stylesheet" href="/dist/waifu.css">
<script type="module" src="/dist/waifu-tips.js"></script>
```

初始化：

```js
const widget = window.initWidget({
  model: 'https://example.com/models/haru/haru.model3.json',

  // 只在实际加载对应版本时请求；可以换成自己部署的地址
  cubism2Core: 'https://example.com/core/live2d.min.js',
  cubism5Core: 'https://example.com/core/live2dcubismcore.min.js',

  // 页面业务动作名 → 模型自己的动作分组或表情
  actions: {
    greet: { motion: 'Tap' },                 // 分组内随机一个动作
    wave: { motion: 'Tap', index: 0 },         // 指定序号
    shy: { expression: 'F01' },                // 切换表情
  },

  // 可选：自动消息和页面提示规则
  waifuPath: '/waifu-tips.json',

  drag: true,          // 默认 true
  logLevel: 'info',    // error | warn | info | trace
});
```

`initWidget` 同步返回控制器，并把它挂到 `window.live2dWidget`。同一页面重复调用会返回已有实例。无效配置会同步抛出 `TypeError`。

模型地址、Core 地址和消息配置文件需要能被页面访问并满足跨域要求。模型自身的贴图、动作等资源由运行时按模型 JSON 中的相对路径加载。

## 浏览器接口

```js
const widget = window.live2dWidget;

// 等待模型和运行时准备好（可选）
await widget.ready;

// 显示自定义消息；文字按纯文本渲染
await widget.showMessage('保存成功');
await widget.showMessage('处理中…', { duration: 0 }); // 不自动消失
await widget.showMessage(''); // 清除当前消息

// 触发配置中的动作
const result = await widget.triggerAction('greet');
// { ok: true }
// 或 { ok: false, code: 'ACTION_NOT_FOUND' | 'MOTION_NOT_FOUND' | 'EXPRESSION_NOT_FOUND' }
```

- `showMessage` 默认显示 4000 ms，后到的页面消息总是替换当前消息，不会被自动消息覆盖；`duration: 0` 保留到下一次消息或清除。
- `showMessage` 和 `triggerAction` 会自动等待 `ready`。初始化失败时，`ready` 和这些方法返回的 Promise 会拒绝，错误对象带 `code` 和说明。
- `triggerAction` 中的未知动作、缺失分组、越界序号或缺失表情通过 `{ ok: false, code }` 返回，不抛异常。

## 消息配置

`waifuPath` 指向的 JSON 可选。缺省或加载失败时只禁用自动消息，模型、动作和页面自定义消息不受影响。示例见 [`dist/waifu-tips.json`](dist/waifu-tips.json)。

```json
{
  "message": {
    "default": ["默认自动消息"],
    "welcome": "欢迎来到 $1",
    "referrer": "你从 $1 来到这里",
    "copy": "复制成功",
    "visibilitychange": "欢迎回来！"
  },
  "time": [
    { "hour": "0-5", "text": "夜深了，早点休息吧。" }
  ],
  "seasons": [
    { "date": "12/1-2/28", "text": "{year} 年的冬天。" }
  ],
  "mouseover": [
    { "selector": "button, a", "text": ["要试试「{text}」吗？"] }
  ],
  "click": [
    { "selector": "button", "text": "你点击了「{text}」" }
  ]
}
```

保留的规则：

- 自动消息：页面空闲 20 秒后显示 `default` 和当前季节文案，之后空闲期间每 20 秒显示一次；鼠标移动或键盘操作会重新计时。
- 问候：初始化完成后，首页按 `time` 时段显示问候语；跨站来源使用 `referrer` 模板。支持 `$1` 等模板参数。
- 悬停 / 点击：通过页面级委托匹配 `selector`，`{text}` 替换为目标元素的文字。重复停留在同一类元素上不会反复提示。
- `copy` 与 `visibilitychange`：复制页面内容、切回页面时显示。
- 自动消息优先级：问候最高，自动/复制/切回页面次之，悬停/点击再次之；低优先级不打断高优先级，同优先级后到替换，不排队补播。页面主动调用的消息始终替换当前消息。
- 配置文案允许 HTML（请只使用可信配置）；浏览器接口传入的文字始终按纯文本渲染。

## 演示

构建后，在仓库根目录启动静态文件服务，然后打开 `/demo/demo.html`。演示页通过 `?version=2` 和 `?version=5` 分别加载 v2 与 v5 模型，并演示两个浏览器调用、悬停/点击消息。演示模型来自网络。

## 目录

- `src/cubism2`、`src/cubism5`：两个版本的运行时实现。
- `src/model`：版本识别、Core 加载、模型来源和 v2/v5 适配层。
- `src/message`：消息展示、优先级、模板与规则调度。
- `src/widget.ts`：控制器与初始化流程。
- `src/waifu-tips.ts`：浏览器入口和单实例封装。
- `tests`：Vitest 单元测试。

## 许可

本项目使用 GPL-3.0-or-later。Cubism SDK for Web 和 Live2D Cubism Core 的使用受 Live2D 相应许可协议约束，本仓库不包含 Cubism SDK 源码或任何模型资源。
