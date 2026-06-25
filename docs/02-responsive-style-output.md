# Step 2：Responsive Style 标准输出

## 目标

让 responsive 系统可以服务样式场景，但不绑定任何具体样式引擎。

这一层的重点不是适配 Emotion、styled-components、JSS 等具体库，而是提供稳定的标准输出格式，让不同样式系统可以自然消费。

推荐的三个标准输出是：

- `responsive.object(...)`
- `responsive.rules(...)`
- `responsive.css(...)`

其中第一优先级是 CSS object，第二优先级是 structured rules。

---

## 为什么先做标准输出，而不是直接做 adapter

如果直接为每个样式引擎写 adapter，会出现维护压力：

- Emotion
- styled-components
- JSS
- Stitches
- Panda
- vanilla-extract
- Linaria
- 自研 CSS-in-JS

更好的方式是先输出通用协议：

- 能吃 CSS object 的引擎，直接消费 `responsive.object`
- 需要二次转换的引擎，消费 `responsive.rules`
- 原生 CSS 场景，消费 `responsive.css`
- 高级场景再实现 adapter contract

---

## `responsive.object(...)`

这是最重要的样式输出。

示例：

```ts
responsive.object({
  base: {
    padding: 12,
  },
  up: {
    tablet: {
      padding: 24,
    },
    desktop: {
      padding: 32,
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
  '@media (min-width: 1280px)': {
    padding: 32,
  },
}
```

这种格式可以被很多 CSS-in-JS 或 object style 系统直接使用。

---

## 支持的输入结构

建议支持：

```ts
responsive.object({
  base: {},
  up: {
    tablet: {},
  },
  down: {
    tablet: {},
  },
  below: {
    tablet: {},
  },
  only: {
    tablet: {},
  },
  between: [
    {
      from: 'tablet',
      to: 'desktop',
      style: {},
    },
  ],
})
```

其中：

- `base` 是基础样式
- `up/down/below/only` 按断点名组织
- `between` 用数组表达，避免对象 key 拼接带来的类型和解析问题

---

## 输出顺序

响应式样式输出必须稳定排序。

对于 mobile-first 的 `up` 样式，应按断点从小到大输出：

```css
@media (min-width: 768px) {}
@media (min-width: 1280px) {}
```

这样可以保证后面的更大断点自然覆盖前面的较小断点。

`down` 样式也应该有明确排序规则。可以按断点从大到小输出，避免较宽范围覆盖较窄范围。

关键是：输出顺序不能依赖用户对象书写顺序。

---

## `responsive.rules(...)`

`rules` 是结构化中间表示，适合高级样式引擎或编译器消费。

示例输入：

```ts
responsive.rules({
  base: {
    padding: 12,
  },
  up: {
    tablet: {
      padding: 24,
    },
  },
})
```

输出：

```ts
[
  {
    type: 'base',
    style: { padding: 12 },
  },
  {
    type: 'media',
    mode: 'up',
    breakpoint: 'tablet',
    query: '@media (min-width: 768px)',
    style: { padding: 24 },
  },
]
```

`rules` 的价值是：

- 不绑定 CSS object
- 不绑定 CSS string
- 可以被任意 adapter 二次转换
- 适合调试和测试

---

## `responsive.css(...)`

`css` 输出原生 CSS 字符串。

示例：

```ts
responsive.css({
  selector: '.card',
  base: {
    padding: '12px',
  },
  up: {
    tablet: {
      padding: '24px',
    },
  },
})
```

输出：

```css
.card {
  padding: 12px;
}

@media (min-width: 768px) {
  .card {
    padding: 24px;
  }
}
```

这个能力可以放在第二优先级，因为 CSS object 和 rules 更通用。

---

## Style Adapter Contract

高级场景可以提供 adapter contract：

```ts
interface StyleAdapter<TInput, TOutput> {
  rule(query: string, style: TInput): TOutput
  merge(parts: TOutput[]): TOutput
}
```

然后：

```ts
createResponsiveStyle(responsive, adapter)
```

但 adapter 不是第一阶段必须能力。

核心应该先稳定：

- object
- rules
- css

---

## 与 antdv-style 的关系

`antdv-style` 底层使用 Emotion，而 Emotion 可以接受 CSS object。

因此未来 `antdv-style` 不一定需要复杂的 Emotion adapter。

可以直接：

```ts
engine.css(
  responsive.object({
    base: {},
    up: {
      md: {},
    },
  }),
)
```

这比从 Emotion cache 反查 CSS text 更干净。

---

## TypeScript 目标

自定义断点应该贯穿 style 输入：

```ts
const responsive = createResponsive({
  breakpoints: {
    compact: 0,
    regular: 768,
    wide: 1200,
  },
} as const)

responsive.object({
  up: {
    regular: {}, // ok
    md: {},      // type error
  },
})
```

---

## 验收标准

完成 Step 2 后，应满足：

- 支持 `responsive.object(...)`
- 支持 `responsive.rules(...)`
- 可选支持 `responsive.css(...)`
- 输出顺序稳定，不依赖对象书写顺序
- 自定义断点名在样式输入中有类型提示
- 不依赖任何具体样式引擎
- `antdv-style` 可以直接通过 object 输出接入 Emotion
