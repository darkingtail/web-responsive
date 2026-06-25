# Step 1：Core 断点与 Query 系统

## 目标

建立 `web-responsive` 的核心断点系统。

这一层必须完全独立于框架和样式引擎，只负责：

- 接收断点配置
- 标准化断点
- 排序断点
- 校验断点名
- 生成 media query
- 定义清晰的断点边界语义

Core 层不应该依赖：

- Vue
- React
- Solid
- Emotion
- styled-components
- antdv-style
- antdv-next
- DOM
- `window.matchMedia`

---

## 基础 API

```ts
import { createResponsive } from 'web-responsive'

const responsive = createResponsive({
  breakpoints: {
    mobile: 0,
    tablet: 768,
    desktop: 1280,
  },
})

responsive.up('tablet')
responsive.down('tablet')
responsive.below('tablet')
responsive.only('tablet')
responsive.between('tablet', 'desktop')
```

同时支持对象式 API：

```ts
responsive.up.tablet
responsive.down.tablet
responsive.only.tablet
```

---

## 断点配置

### 只存 min-width

Core 建议只接受 min-width 断点：

```ts
{
  mobile: 0,
  tablet: 768,
  desktop: 1280,
}
```

不建议让用户同时配置：

```ts
{
  tablet: 768,
  tabletMax: 1279,
}
```

`max-width` 应由 core 根据下一个断点自动推导。

这样可以避免用户配置出不一致的断点区间。

---

## 断点排序

用户传入的对象顺序不应该影响最终行为。

例如：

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

后续所有 query 和 style 输出都基于排序后的断点。

---

## Query 语义

### `up(key)`

表示当前断点及以上：

```ts
responsive.up('tablet')
// @media (min-width: 768px)
```

### `down(key)`

表示当前断点区间及以下，即小于下一个断点：

```ts
responsive.down('tablet')
// @media (max-width: 1279px)
```

假设：

```ts
{
  mobile: 0,
  tablet: 768,
  desktop: 1280,
}
```

`down('tablet')` 覆盖 `mobile + tablet` 区间，不覆盖 `desktop`。

### `below(key)`

表示小于当前断点，不包含当前断点：

```ts
responsive.below('tablet')
// @media (max-width: 767px)
```

### `only(key)`

表示当前断点区间：

```ts
responsive.only('tablet')
// @media (min-width: 768px) and (max-width: 1279px)
```

### `between(start, end)`

建议定义为：

```txt
>= start && < end
```

例如：

```ts
responsive.between('tablet', 'desktop')
// @media (min-width: 768px) and (max-width: 1279px)
```

这样语义与 `only(start)` 保持一致。

---

## `unit`

不要只支持 `px`。

推荐配置：

```ts
createResponsive({
  breakpoints,
  unit: 'px',
})
```

未来可以支持：

```ts
unit: 'em'
unit: 'rem'
unit: (value: number) => `${value / 16}em`
```

---

## `step`

`step` 用于计算 max-width 边界。

默认可以是：

```ts
step: 1
```

例如：

```ts
next = 1280
max = next - step
// 1279px
```

也允许用户使用小数边界：

```ts
step: 0.02
```

输出：

```ts
max-width: 1279.98px
```

---

## 保留字段

如果支持对象式 API，需要避免用户断点名和内部 API 冲突。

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
rules
css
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

发现冲突时建议直接 throw，而不是静默覆盖。

---

## TypeScript 目标

自定义断点应被完整推导：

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

---

## 验收标准

完成 Step 1 后，应满足：

- 可以创建自定义断点 responsive 实例
- 断点自动按数值排序
- 保留字段冲突会报错
- `up / down / below / only / between` 边界稳定
- 支持 `unit`
- 支持 `step`
- 方法式和对象式 API 都可用
- TypeScript 能推导自定义断点名
