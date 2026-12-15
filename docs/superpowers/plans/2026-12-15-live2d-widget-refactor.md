# Live2D Widget 精简重构实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将看板娘重构为单实例精简组件，支持 v2/v5 模型按需加载、浏览器触发动作/自定义消息、保留配置驱动的消息规则和拖动。

**Architecture:** 控制器统一初始化并管理消息、模型与浏览器接口；v2/v5 适配层实现同一运行时契约，Core 脚本单独按需加载；消息拆成展示器与规则调度器，保留原配置规则但去掉工具栏、换模型和换装。

**Tech Stack:** TypeScript、Rollup、Vitest + jsdom、浏览器端 WebGL/Live2D Cubism 2/5、Cubism SDK for Web 5-r.4（仅构建输入）。

**Spec:** `docs/superpowers/specs/2026-12-15-live2d-widget-refactor-design.md`

## Global Constraints

- 运行时 v5 SDK 只加载 `live2dcubismcore.min.js`，v5 框架随组件打包。
- 一个页面一个实例；公开接口只有 `ready`、`showMessage`、`triggerAction`。
- 页面自定义消息始终替换当前消息并按纯文本渲染。
- 不保留工具栏、换模型/换装、退出按钮、点击身体反馈和旧配置兼容。
- 保留自动消息、时间/季节问候、页面悬停/点击、复制和切回页面消息。
- 拖动使用指针事件，位置约束在视口内。

## Review Focus

- 模型 JSON 请求失败、非 JSON 或结构错误时，初始化应失败且清理空画布，不悬挂 Promise。
- Core 脚本已由页面加载、重复地址、请求失败后重试时，不重复注入且不误判就绪。
- 动作分组存在但序号越界、表情缺失、动作名未配置时，返回对应失败码而不是抛错。
- 页面消息显示中或 `duration: 0` 时，自动消息不能覆盖；清除后自动消息可恢复。
- 配置文件缺失或规则部分缺省时，不阻断模型、动作和页面自定义消息。

---

### Task 1: 测试工具与配置/错误/动作基础

**Files:** `package.json`, `vitest.config.ts`, `src/errors.ts`, `src/config.ts`, `src/actions.ts`, `tests/config.test.ts`, `tests/actions.test.ts`

- [ ] 安装 `vitest`、`jsdom`，添加 `test` 脚本与 jsdom 配置。
- [ ] 测试配置校验：必填模型、动作结构、默认拖动、日志级别；无效输入抛 `TypeError`。
- [ ] 定义 `WidgetError`、公开类型与 `normalizeConfig`。
- [ ] 测试动作解析：未知业务名、动作分组缺失、序号越界、表情缺失、正常调用适配层；实现 `runAction`。
- [ ] 运行 `npm test` 并提交。

### Task 2: 模型版本、Core 加载与消息配置解析

**Files:** `src/model/version.ts`, `src/model/core.ts`, `src/message/config.ts`, `tests/model-version.test.ts`, `tests/core-loader.test.ts`, `tests/message-config.test.ts`

- [ ] 测试 v2/v5 内容识别（含扩展名误导）及能力表提取，实现 `detectModelVersion`、`capabilitiesFromModelJson`。
- [ ] 测试 Core 已存在跳过请求、同地址去重、脚本加载成功/失败/超时、加载后仍缺全局对象、失败后重试；实现 `CoreLoader`。
- [ ] 测试消息配置归一化与缺省容错；实现 `normalizeMessageConfig`。
- [ ] 运行 `npm test` 并提交。

### Task 3: 消息展示、规则与模板

**Files:** `src/message/format.ts`, `src/message/presenter.ts`, `src/message/system.ts`, `tests/message-presenter.test.ts`, `tests/message-format.test.ts`, `tests/message-system.test.ts`

- [ ] 测试消息展示：纯文本/HTML、优先级替换、同优先级替换、定时消失、`duration: 0`、清除后恢复、销毁清理计时器。
- [ ] 测试模板与时间/季节/来源问候，实现 `formatTemplate`、`pickWelcomeMessage`、`seasonalMessages`。
- [ ] 测试规则调度：空闲周期与活动重置、悬停/点击选择器与 `{text}`、重复悬停抑制、复制、切回页面、页面消息阻断自动消息；实现 `MessageSystem` 与清理。
- [ ] 运行 `npm test` 并提交。

### Task 4: 拖动与页面外壳

**Files:** `src/drag.ts`, `src/ui.ts`, `tests/drag.test.ts`

- [ ] 测试指针拖动、非画布目标忽略、右/次按钮忽略、边界约束、窗口缩放约束、销毁后不再响应。实现 `registerDrag`。
- [ ] 实现页面外壳，只创建 `#waifu`、`#waifu-tips`、`#waifu-canvas`，去掉工具/退出节点。
- [ ] 运行 `npm test` 并提交。

### Task 5: v2/v5 适配、控制器与浏览器接口

**Files:** `src/model/runtime.ts`, `src/model/source.ts`, `src/model/cubism2.ts`, `src/model/cubism5.ts`, `src/cubism5/index.js`, `src/widget.ts`, `src/waifu-tips.ts`, `src/index.ts`, `src/types/window.d.ts`, `tests/widget.test.ts`

- [ ] 定义 `ModelRuntime` 契约与模型 JSON 请求，错误包装为 `WidgetError`。
- [ ] 封装 v2：创建画布、复用现有运行时、暴露动作/表情/能力与销毁，关闭点击身体随机反馈。
- [ ] 封装 v5：为现有 `AppDelegate` 增加动作/表情查询与播放、尺寸处理与释放；Core 未加载前不初始化框架。
- [ ] 测试控制器：加载顺序（模型→版本→Core→运行时）、能力校验后触发动作、初始化失败清理、失败 Promise 拒绝、页面消息接口等待就绪。
- [ ] 测试浏览器单例入口：同步返回并挂载 `window.live2dWidget`、重复调用返回同对象、无效配置同步报错。
- [ ] 用临时本地 Core 脚本验证 v5 只注入 `live2dcubismcore.min.js`，不注入其他 SDK 脚本。
- [ ] 运行 `npm test` 并提交。

### Task 6: 构建、演示、样式与文档清理

**Files:** `src/tools.ts`, `src/icons.ts`, `src/model.ts`, `src/message.ts`, `src/utils.ts`, `src/waifu-tips.ts`, `demo/*`, `dist/*`, `README.md`, `README.en.md`, `package.json`

- [ ] 删除被替代的旧模块与依赖，更新包导出和类型声明。
- [ ] 下载 Cubism SDK 到忽略目录 `src/CubismSdkForWeb-5-r.4/` 供构建，确认不提交 SDK 源码。
- [ ] 运行 `npm run build`、类型检查、ESLint；确认构建成功且 `dist` 产物不包含额外外部 SDK 请求。
- [ ] 更新演示页与精简后的消息配置，演示 v2/v5 加载、动作、自定义消息和自动消息。
- [ ] 精简 `waifu.css` 中工具/退出样式，更新中英文 README 说明新配置和三个接口。
- [ ] 浏览器冒烟/网络验证，修复问题；运行全部测试与构建并提交。

## 验证命令

- `npm test`
- `npm run build`
- `npm run eslint`
