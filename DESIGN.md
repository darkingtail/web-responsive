# web-responsive 设计文档

## 1. 项目定位

`web-responsive` 是一个面向 Web UI 的响应式系统基础库。

它的目标不是绑定某一个框架，也不是绑定某一个样式引擎，而是提供一套可配置、可组合、可适配的响应式能力：

- 断点配置
- media query 生成
- container query 预留
- matchMedia observer
- 样式引擎适配协议
- Vue / React / Solid 等框架适配层
- `antdv-style` 的无缝集成能力

一句话定位：

> A framework-agnostic responsive system for Web UI.

需要强调的是，`web-responsive` 是 **运行时无关**，不是 **平台无关**。

它不绑定：

- Vue
- React
- Solid
- Emotion
- styled-components
- antdv-style
- antdv-next

但它主要服务 Web 平台，因此会围绕这些 Web 能力设计：

- CSS media query
- CSS container query
- `window.matchMedia`
- CSS object / CSS-in-JS
- SSR hydration

---

## 2. 核心目标

### 2.1 框架无关

核心模块不能依赖任何 UI 框架。

Vue、React、Solid 等框架只作为非常薄的 adapter 存在。

### 2.2 样式引擎无关

核心模块不能依赖 Emotion、styled-components、JSS 或其它 CSS-in-JS 方案。

样式引擎通过 adapter 协议接入。

### 2.3 断点可自定义

断点配置是第一等能力。

用户应可以这样创建响应式实例：

```ts
import { createResponsive } from '@antdv-style/web-responsive'

const responsive = createResponsive({
  breakpoints: {
    mobile: 0,
    tablet: 768,
    laptop: 1024,
    desktop: 1280,
    wide: 1536,
  },
})
```

所有 query、observer、style adapter 都应基于这份断点配置派生。

### 2.4 支持 antdv-style 无缝接入

`antdv-style` 后续可以依赖 `web-responsive`，并将它作为底层 responsive 能力：

- 从 antdv token 提取默认断点
- 通过 Emotion adapter 接入现有样式引擎
- 在 `createStyles` utils 中继续暴露 `responsive`
- 尽量兼容现有 `responsive.md` / `responsive({ md: ... })` 使用体验

---

## 3. 推荐包结构

第一阶段可以先做单包，但内部按照未来多入口拆分：

```txt
src/
├─ core/
│  ├─ breakpoints.ts
│  ├─ createResponsive.ts
│  ├─ query.ts
│  ├─ range.ts
│  └─ types.ts
│
├─ observer/
│  ├─ createResponsiveObserver.ts
│  └─ types.ts
│
├─ style/
│  ├─ createResponsiveStyle.ts
│  ├─ createStyleObject.ts
│  ├─ adapters/
│  │  └─ emotion.ts
│  └─ types.ts
│
├─ framework/
│  ├─ vue/
│  ├─ react/
│  └─ solid/
│
├─ presets/
│  ├─ antd.ts
│  ├─ material.ts
│  ├─ tailwind.ts
│  └─ bootstrap.ts
│
└─ index.ts
```

后续包入口可以设计为：

```txt
@antdv-style/web-responsive
@antdv-style/web-responsive/core
@antdv-style/web-responsive/observer
@antdv-style/web-responsive/style
@antdv-style/web-responsive/vue
@antdv-style/web-responsive/react
@antdv-style/web-responsive/solid
```

---

## 4. 分层设计

### 4.1 Core 层

Core 层只负责断点语义，不负责样式渲染，也不访问 DOM。

Core 应提供：

- 默认断点
- 自定义断点标准化
- 断点排序
- query 生成
- range 计算
- alias 解析

示例 API：

```ts
const responsive = createResponsive({
  breakpoints: {
    xs: 0,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1600,
  },
})

responsive.up('md')
responsive.down('lg')
responsive.only('sm')
responsive.between('sm', 'xl')
```

### 4.2 Observer 层

Observer 层负责 `matchMedia` 订阅，但仍然不绑定具体框架。

示例 API：

```ts
const observer = createResponsiveObserver(responsive)

const snapshot = observer.getSnapshot()

const unsubscribe = observer.subscribe((next) => {
  console.log(next)
})
```

Vue、React、Solid 适配层都可以基于这个 observer 实现。

### 4.3 Style 层

Style 层负责把 responsive query 和样式引擎接起来。

但它不能直接依赖具体样式引擎，而是通过 adapter 协议：

```ts
interface StyleAdapter<TStyle, TResult> {
  createRule(query: string, style: TStyle): TResult
  merge(rules: TResult[]): TResult
}
```

同时应提供一种更通用的 CSS object 输出：

```ts
responsive.object({
  base: {
    padding: 12,
  },
  up: {
    md: {
      padding: 24,
    },
  },
})
```

输出：

```ts
{
  padding: 12,
  '@media (min-width: 768px)': {
    padding: 24,
  },
}
```

这种形式对 Emotion、JSS、vanilla CSS object 等样式系统更友好。

### 4.4 Framework Adapter 层

框架层只做响应式状态消费，不包含断点逻辑。

Vue 示例：

```ts
export function useResponsive(observer) {
  const state = reactive(observer.getSnapshot())

  onMounted(() => {
    return observer.subscribe((next) => Object.assign(state, next))
  })

  return state
}
```

React 示例：

```ts
export function useResponsive(observer) {
  return useSyncExternalStore(
    observer.subscribe,
    observer.getSnapshot,
    observer.getServerSnapshot,
  )
}
```

Solid 示例：

```ts
export function useResponsive(observer) {
  const [state, setState] = createSignal(observer.getSnapshot())

  onMount(() => observer.subscribe(setState))

  return state
}
```

---

## 5. 断点配置设计

### 5.1 断点只存 min-width

推荐 core 只接受 min-width 断点：

```ts
{
  xs: 0,
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
}
```

不建议让用户同时配置：

```ts
{
  md: 768,
  mdMax: 991,
}
```

`max-width` 应由 core 根据下一个断点自动推导。

### 5.2 自动排序

用户传入的断点对象不应依赖声明顺序：

```ts
createResponsive({
  breakpoints: {
    desktop: 1280,
    mobile: 0,
    tablet: 768,
  },
})
```

内部应标准化为：

```ts
[
  ['mobile', 0],
  ['tablet', 768],
  ['desktop', 1280],
]
```

### 5.3 默认断点

通用默认断点建议采用 mobile-first 语义：

```ts
export const defaultBreakpoints = {
  xs: 0,
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
  xxl: 1600,
} as const
```

antd/antdv 断点作为 preset 单独提供，避免污染通用 core 语义：

```ts
export const antdBreakpoints = {
  xs: 480,
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
  xxl: 1600,
  xxxl: 1920,
} as const
```

### 5.4 alias 支持

别名不应硬编码。

推荐支持：

```ts
createResponsive({
  breakpoints: {
    xs: 0,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
  },
  aliases: {
    mobile: { down: 'sm' },
    tablet: { between: ['md', 'lg'] },
    laptop: { between: ['lg', 'xl'] },
    desktop: { up: 'xl' },
  },
})
```

---

## 6. Query API 设计

### 6.1 方法式 API

```ts
responsive.up('md')
// '@media (min-width: 768px)'

responsive.down('md')
// '@media (max-width: 991px)'，表示 md 及以下

responsive.below('md')
// '@media (max-width: 767px)'，表示 md 以下，不含 md

responsive.only('md')
// '@media (min-width: 768px) and (max-width: 991px)'

responsive.between('sm', 'lg')
// 具体边界语义需在实现中固定
```

### 6.2 对象式 API

为了获得更好的 DX，可以同时支持：

```ts
responsive.up.md
responsive.down.md
responsive.only.md
```

自定义断点也应有类型提示：

```ts
const responsive = createResponsive({
  breakpoints: {
    compact: 0,
    regular: 768,
    wide: 1200,
  },
} as const)

responsive.up.regular // ok
responsive.up.md      // type error
```

### 6.3 边界语义

需要明确几个关键语义：

- `up(key)`：当前断点及以上
- `down(key)`：当前断点区间及以下，即 `< next(key)`
- `below(key)`：小于当前断点，即 `< key`
- `only(key)`：当前断点区间
- `between(start, end)`：建议定义为 `>= start && < end`，或提供配置

`down('md')` 的语义尤其重要。为了兼容 antdv-style 当前体验，建议 `down('md')` 表示 **md 及以下**，也就是 `max-width: next(md) - step`。

---

## 7. 单位与精度

### 7.1 unit

不要只支持 px。

推荐：

```ts
createResponsive({
  unit: 'px',
})
```

并预留：

```ts
unit: 'em'
unit: 'rem'
unit: (value: number) => `${value / 16}em`
```

### 7.2 step

`max-width` 的边界应可配置。

antd 风格：

```ts
step: 1
```

输出：

```ts
down('md') // max-width: 991px
```

小数风格：

```ts
step: 0.02
```

输出：

```ts
down('md') // max-width: 991.98px
```

---

## 8. Observer 状态设计

Observer 状态需要区分两类语义：

1. `matches`：累积匹配状态，例如 viewport >= md
2. `current`：当前所处断点区间

推荐结构：

```ts
{
  matches: {
    xs: true,
    sm: true,
    md: true,
    lg: false,
    xl: false,
  },
  only: {
    xs: false,
    sm: false,
    md: true,
    lg: false,
    xl: false,
  },
  current: 'md',
  aliases: {
    mobile: false,
    tablet: true,
    desktop: false,
  },
}
```

这样可以避免把 antd 的 cumulative responsiveObserver 语义和当前区间语义混在一起。

### 8.1 SSR 行为

Observer 应提供：

```ts
observer.getServerSnapshot()
```

默认返回稳定结果，避免 SSR 报错。

也可以支持：

```ts
createResponsiveObserver(responsive, {
  ssr: {
    width: 1024,
  },
})
```

通过 SSR 宽度推导初始状态。

### 8.2 环境注入

不要写死 `window.matchMedia`。

推荐支持：

```ts
createResponsiveObserver(responsive, {
  matchMedia: customMatchMedia,
})
```

这有利于：

- SSR
- 测试
- iframe
- 非标准浏览器环境

---

## 9. 样式引擎接入

### 9.1 不强制输出 CSS string

不同样式引擎的模型不同：

- Emotion 可以接受 CSS object
- styled-components 偏向 css fragment
- JSS 接受 object
- 原生场景可能需要 CSS string

因此 style adapter 不应该强制所有结果都是 string。

推荐协议：

```ts
interface StyleAdapter<TStyle, TResult> {
  createRule(query: string, style: TStyle): TResult
  merge(rules: TResult[]): TResult
}
```

### 9.2 style object 优先

建议核心提供 style object 生成能力：

```ts
responsive.object({
  base: {
    display: 'block',
  },
  up: {
    md: {
      display: 'flex',
    },
  },
})
```

输出：

```ts
{
  display: 'block',
  '@media (min-width: 768px)': {
    display: 'flex',
  },
}
```

这对 `antdv-style` 的 Emotion 集成尤其友好。

### 9.3 输出顺序

响应式样式输出应按断点从小到大排序，保证 mobile-first 覆盖关系稳定。

例如：

```css
@media (min-width: 768px) {}
@media (min-width: 992px) {}
@media (min-width: 1200px) {}
```

---

## 10. Container Query 预留

第一阶段可以不实现 container query，但设计上应预留入口。

未来 API 可以是：

```ts
responsive.container.up('md')
responsive.container.down('lg')
```

输出：

```css
@container (min-width: 768px)
```

命名容器：

```ts
responsive.container('card').up('md')
```

输出：

```css
@container card (min-width: 768px)
```

---

## 11. 其它媒体特性预留

后续可以扩展：

```ts
responsive.orientation('portrait')
responsive.orientation('landscape')
responsive.colorScheme('dark')
responsive.colorScheme('light')
responsive.motion('reduce')
responsive.hover('hover')
responsive.pointer('coarse')
```

这些不是第一阶段必须实现，但 API 命名应避免冲突。

---

## 12. TypeScript 体验

TypeScript 是核心体验之一。

目标：

```ts
const responsive = createResponsive({
  breakpoints: {
    compact: 0,
    regular: 768,
    wide: 1200,
  },
} as const)

responsive.up('regular') // ok
responsive.up('md')      // type error

responsive.up.regular    // ok
responsive.up.md         // type error
```

style API 也应支持断点名推导：

```ts
responsive.object({
  up: {
    regular: {},
    wide: {},
    md: {}, // type error
  },
})
```

---

## 13. 保留字段

如果支持对象式 API，需要防止断点名和内部 API 冲突。

建议保留字段：

```txt
up
down
below
only
between
not
query
object
style
container
observer
current
matches
aliases
subscribe
getSnapshot
getServerSnapshot
```

创建实例时如果发现冲突，建议直接 throw。

---

## 14. antdv-style 集成方案

### 14.1 集成原则

`antdv-style` 不再拥有 responsive 底层实现，而是消费 `web-responsive`：

```txt
antdv-style
  └─ depends on web-responsive
```

### 14.2 token 映射

`antdv-style` 可以在自身集成层从 antdv token 中提取断点：

```ts
{
  xs: token.screenXS,
  sm: token.screenSM,
  md: token.screenMD,
  lg: token.screenLG,
  xl: token.screenXL,
  xxl: token.screenXXL,
}
```

但这属于 `antdv-style` 的外部集成逻辑，不应该进入 `web-responsive` core。

### 14.3 配置优先级

建议优先级：

```txt
ThemeProvider responsive options
  > createInstance responsive options
  > antv-style generated preset from antdv token
  > web-responsive library defaults
```

其中 generated preset 由 `antdv-style` 自己用 `defineResponsivePreset` 创建，`web-responsive` 不内置 antd preset。

### 14.4 现有 API 兼容

当前 `antdv-style` 已有：

```ts
responsive.md
responsive({ md: { color: 'red' } })
```

未来推荐新 API：

```ts
responsive.up.md
responsive.down.md
responsive.only.md
responsive.object(...)
```

但为了兼容，旧 API 可以保留为 shortcut 或 legacy alias。

---

## 15. 第一阶段建议范围

第一阶段建议只做核心闭环：

1. `createResponsive`
2. 自定义断点
3. `up / down / below / only / between`
4. `responsive.up.md` 这种对象式 API
5. `responsive.object(...)`
6. `createResponsiveObserver`
7. SSR-safe observer
8. matchMedia 注入
9. `defineResponsivePreset` 与 preset 合并机制
10. 基础测试与类型测试

暂缓：

- React adapter
- Solid adapter
- styled-components adapter
- container query
- orientation / colorScheme / motion 等高级媒体特性

---

## 16. 后续演进路线

### Phase 1：Core + Object Style + Observer

先完成独立核心能力，不绑定任何框架。

### Phase 2：antdv-style 集成

将 `antdv-style` 的 responsive 实现替换为 `web-responsive`。

### Phase 3：Vue Adapter

从 `antdv-style` 当前 `useResponsive` 抽象出 Vue adapter。

### Phase 4：React / Solid Adapter

基于通用 observer 实现框架接入。

### Phase 5：Container Query 和媒体特性扩展

扩展现代 CSS responsive 能力。

---

## 17. 测试重点

至少覆盖：

- 自定义断点排序
- 默认断点
- preset 机制与用户配置覆盖
- `up / down / below / only / between` 边界
- 最小断点和最大断点
- `unit`
- `step`
- alias
- 保留字段冲突
- `responsive.object(...)` 输出顺序
- observer subscribe / unsubscribe
- SSR snapshot
- matchMedia 注入
- 类型推导
- antdv-style token 映射

---

## 18. 当前结论

`web-responsive` 应该被设计为：

> 一个面向 Web UI 的 framework-agnostic responsive core，提供可自定义断点、media query 生成、运行时 observer、样式引擎 adapter 协议，并能被 `antdv-style` 无缝消费。

它的核心价值是把 responsive 能力从具体框架和样式引擎里抽离出来，让：

- Vue 可以用
- React 可以用
- Solid 可以用
- Emotion 可以接
- 其它 CSS-in-JS 可以接
- `antdv-style` 可以默认集成
- 用户也可以单独只使用 responsive 系统
