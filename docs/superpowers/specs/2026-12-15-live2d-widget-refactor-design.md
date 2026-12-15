# Live2D Widget 精简重构设计

日期：2026-12-15
分支：`refactor/minimal-live2d-widget`

## 目标

一个页面显示一个看板娘，支持：

- 根据模型 JSON 自动加载 Cubism 2（v2）或 Cubism 3 及以上（v5）模型；
- 从浏览器触发按业务名配置的模型动作或表情；
- 从浏览器显示自定义消息；
- 拖动看板娘并在窗口范围内约束位置；
- 保留配置驱动的自动消息、时间/季节问候、页面悬停/点击消息、复制和切回页面消息。

v5 在运行时额外加载的 SDK 脚本只有用户配置的 `live2dcubismcore.min.js`。v5 框架随看板娘代码打包并按需启用；v2 同理，运行时核心是 `live2d.min.js`。

## 非目标

- 工具栏及所有工具（一言、小游戏、拍照、信息、退出等）；
- 模型列表、CDN 模型目录、运行时换模型或换装；
- 退出/重新显示按钮、禁用状态及模型选择的本地存储；
- 点击模型身体的互动反馈；
- 一个页面多个看板娘实例；
- 跨窗口控制、消息队列、HTML 自定义消息。

本重构不保留旧配置兼容层。

## 页面配置

```js
const widget = initWidget({
  model: 'https://example.com/models/haru/haru.model3.json',
  cubism2Core: 'https://example.com/core/live2d.min.js',
  cubism5Core: 'https://example.com/core/live2dcubismcore.min.js',
  actions: {
    greet: { motion: 'Greeting' },
    wave: { motion: 'Greeting', index: 1 },
    shy: { expression: 'F01' },
  },
  waifuPath: '/waifu-tips.json',
  drag: true,
  logLevel: 'warn',
});
```

- `model` 必填，是模型 JSON 地址；资源相对路径由模型运行时解析。
- `cubism2Core` / `cubism5Core` 是完整 URL，只在实际加载对应版本时请求。
- `actions` 可选。业务名映射到 `{ motion: 分组, index?: 序号 }` 或 `{ expression: 名称 }`。`motion` 省略 `index` 时在该分组内随机选择。
- `waifuPath` 可选，指向消息配置文件；缺省或加载失败时禁用自动消息，不影响模型、动作和页面自定义消息。
- `drag` 默认 `true`。
- `actions` 直接写在初始化配置里；消息文案和规则放在 `waifuPath` 指向的 JSON 中。

## 浏览器接口

`initWidget(config)` 同步返回控制器，并把同一个对象挂到 `window.live2dWidget`。同一页面重复调用时返回已有实例并发出警告。无效配置同步抛出 `TypeError`，不插入 DOM。

```ts
interface Live2DWidget {
  readonly ready: Promise<void>;
  showMessage(text: string, options?: { duration?: number }): Promise<void>;
  triggerAction(name: string): Promise<ActionResult>;
}

type ActionResult =
  | { ok: true }
  | { ok: false; code: 'ACTION_NOT_FOUND' | 'MOTION_NOT_FOUND' | 'EXPRESSION_NOT_FOUND' };
```

- `showMessage` 和 `triggerAction` 自动等待 `ready`。初始化或资源加载失败时，`ready` 和这些方法返回的 Promise 拒绝，错误带可读信息。
- 页面消息按纯文本渲染。默认显示 4000 ms；`duration: 0` 保持到下一次消息或空字符串清除。空字符串清除当前消息；后到的页面消息总是替换当前消息。
- `triggerAction` 执行配置中的动作。动作名未配置、分组不存在或表情不存在时返回 `{ ok: false, code }`，不抛异常；新动作不排队。
- 只有 `showMessage`、`triggerAction` 和 `ready` 属于公开接口。

## 模型加载

1. 请求 `model` 并解析 JSON；以内容识别版本：含 `FileReferences` 或 `Version === 3` 为 v5，否则为 v2。
2. 确认对应 Core 地址已配置；若页面已有对应全局对象（v5 为 `Live2DCubismCore`）则直接使用，否则注入脚本并按 URL 去重。
3. Core 就绪后启用对应懒加载适配模块。v5 适配模块内含构建时从 Cubism SDK 编译的框架代码，不请求其他 SDK 脚本。
4. 适配层创建并拥有自己的画布，加载模型，返回动作分组与表情能力。
5. 失败时销毁已创建的运行时、画布和定时器，清理脚本失败缓存后拒绝 `ready`。

模型运行时公共契约：

```ts
interface ModelRuntime {
  load(host: HTMLElement, modelUrl: string, modelJson: unknown): Promise<ModelCapabilities>;
  playMotion(group: string, index?: number): 'started' | 'motion-not-found';
  setExpression(name: string): 'started' | 'expression-not-found';
  destroy(): void;
}

interface ModelCapabilities {
  motions: Record<string, number>; // 分组 -> 动作数量
  expressions: string[];
}
```

v2 和 v5 的适配层分别包装现有运行时，动作表、控制器和消息系统不判断模型版本。动作查找在能力表完成后进行；适配层对不存在的能力返回明确的失败结果。

## 消息系统

### 来源

- **页面消息**：浏览器接口调用，纯文本，始终替换当前消息。
- **问候**：初始化完成后显示。首页按 `time` 时段选择问候语；跨站来源按 `referrer` 模板添加来源问候；支持现有 `$1` 模板。
- **自动消息**：页面空闲后周期显示 `message.default` 加当前季节文案（替换 `{year}`，不修改原始数组）。
- **悬停/点击消息**：页面级事件委托匹配 `mouseover` / `click` 规则，替换 `{text}`。
- **复制消息**：页面 `copy` 事件。
- **切回页面消息**：`visibilitychange` 且页面可见。

配置沿用旧 `waifu-tips.json` 的消息结构，去掉 `models` 和工具/身体点击专用字段（`changeSuccess`、`changeFail`、`photo`、`goodbye`、`hitokoto`、`hoverBody`、`tapBody`）。配置文案可保留 HTML；页面接口文字只用纯文本。

### 优先级与计时

- 问候：10
- 自动、复制、切回页面：9
- 悬停、点击：8
- 页面消息：始终替换当前消息，显示期间不被自动消息覆盖。

自动消息只有优先级不低于当前自动消息时才替换；被忽略的消息不排队、不补播。同一时间只有一个消息计时器。状态保存在消息系统实例中，不再使用 `sessionStorage`。

## 内部结构

- 控制器：校验配置、管理初始化与状态、提供公开方法。
- 页面外壳：根节点、画布宿主、提示框；不再有工具栏或退出节点。
- `model/`：Core 加载、模型版本识别、运行时契约、两个适配层。
- `message/`：消息展示与优先级、规则调度、配置解析、时间/季节/模板辅助。
- `drag.ts`：指针事件拖动，位置限制在视口内，窗口缩放后重新约束。
- 保留 `cubism2/` 与 `cubism5/` 底层实现并收窄对外接口；日志按需保留。

## 验证

- 单元测试：版本识别、配置校验、动作解析、Core 加载与失败、消息优先级/计时、时间/季节/来源、选择器与模板、复制/可见性、拖动边界。
- 浏览器验证：v2、v5 模型都能显示、执行动作/表情、显示和清除消息、拖动；v5 网络请求只包含看板娘自身文件、模型资源和 `live2dcubismcore.min.js`。
- 演示页面展示自定义消息、动作和自动消息；构建与类型检查通过。
