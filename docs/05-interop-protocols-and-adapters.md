# Step 5：Interop Protocols 与可选 Adapter

## 目标

不要把 `web-responsive` 做成一个官方逐个适配所有框架和样式引擎的库。

更好的方式是定义稳定的 interop protocols，让各种框架和样式系统可以通过协议自然接入。

核心原则：

```txt
Core 不适配世界，Core 输出标准协议，世界来消费协议。
```

---

## 为什么不要一个个适配

如果官方维护所有 adapter，会很快变成高维护成本：

框架侧：

- Vue
- React
- Solid
- Svelte
- Angular
- Lit
- Qwik
- Preact
- Astro

样式侧：

- Emotion
- styled-components
- JSS
- Stitches
- Panda
- vanilla-extract
- Linaria
- UnoCSS
- Tailwind plugin
- 自研 CSS-in-JS

这些生态变化很快，不适合全部进入 core。

---

## 框架侧协议：External Store

Step 3 的 observer 本身就是框架互操作协议。

```ts
interface ResponsiveStore<TSnapshot> {
  getSnapshot(): TSnapshot
  getServerSnapshot(): TSnapshot
  subscribe(listener: () => void): () => void
}
```

只要框架能消费 subscribe/snapshot 模型，就能接入。

---

## React 接入

React 可以直接用 `useSyncExternalStore`：

```ts
function useResponsive(observer) {
  return useSyncExternalStore(
    observer.subscribe,
    observer.getSnapshot,
    observer.getServerSnapshot,
  )
}
```

---

## Vue 接入

Vue 可以用 `shallowRef`：

```ts
function useResponsive(observer) {
  const state = shallowRef(observer.getSnapshot())

  onMounted(() => {
    return observer.subscribe(() => {
      state.value = observer.getSnapshot()
    })
  })

  return state
}
```

---

## Solid 接入

Solid 可以用 signal：

```ts
function useResponsive(observer) {
  const [state, setState] = createSignal(observer.getSnapshot())

  onMount(() => observer.subscribe(() => {
    setState(observer.getSnapshot())
  }))

  return state
}
```

---

## Svelte 接入

Svelte 可以转成 readable store：

```ts
function toSvelteStore(observer) {
  return {
    subscribe(run) {
      run(observer.getSnapshot())
      return observer.subscribe(() => {
        run(observer.getSnapshot())
      })
    },
  }
}
```

---

## 官方 adapter 策略

官方可以提供少数 convenience adapter，但不应该把它们视为核心能力。

推荐策略：

- core 必须稳定
- adapter 必须很薄
- adapter 不包含断点逻辑
- adapter 只是协议转换
- 先用文档说明如何接入，后续根据实际需求增加官方 adapter

---

## 样式侧协议

样式侧主要依赖 Step 2 的标准输出：

```ts
responsive.object(...)
responsive.rules(...)
responsive.css(...)
```

这些输出本身就是 interop protocol。

---

## CSS Object Protocol

大多数 CSS-in-JS 可以消费或转换 CSS object：

```ts
const style = responsive.object({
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

Emotion、JSS、自研 object style 引擎都可以直接或间接消费。

---

## Rules Protocol

`responsive.rules(...)` 输出结构化中间表示：

```ts
[
  {
    type: 'base',
    style: { padding: 12 },
  },
  {
    type: 'media',
    mode: 'up',
    breakpoint: 'md',
    query: '@media (min-width: 768px)',
    style: { padding: 24 },
  },
]
```

这适合：

- 编译器
- 高级样式引擎
- 自定义 transformer
- 调试工具
- 原子化 CSS 生成器

---

## CSS String Protocol

`responsive.css(...)` 可以输出原生 CSS 字符串。

适合：

- 生成 style tag
- 构建期 CSS 文件
- 简单无框架场景

---

## Style Adapter Contract

高级场景可以使用 adapter contract：

```ts
interface StyleAdapter<TInput, TOutput> {
  rule(query: string, style: TInput): TOutput
  merge(parts: TOutput[]): TOutput
}
```

然后：

```ts
const responsiveStyle = createResponsiveStyle(responsive, adapter)
```

adapter 应该是可选增强，而不是核心路径。

---

## antdv-style 的接入方式

`antdv-style` 最推荐通过 CSS object protocol 接入。

例如：

```ts
const styleObject = responsive.object({
  base: {
    padding: 12,
  },
  up: {
    md: {
      padding: 24,
    },
  },
})

engine.css(styleObject)
```

这样可以避免绑定 Emotion 特定 cache 行为。

`antdv-style` 自己可以提供更贴近现有 DX 的封装，例如兼容：

```ts
responsive.md
responsive({ md: { color: 'red' } })
```

但这些兼容层应该属于 `antdv-style` 集成，而不是污染 `web-responsive` core。

---

## 可选官方 adapter

如果后续确实有高频需求，可以考虑官方提供：

- `web-responsive/vue`
- `web-responsive/react`
- `web-responsive/solid`
- `web-responsive/emotion`

但这些应满足：

- 独立入口
- 可 tree-shaking
- 不进入 core
- 不影响无框架使用
- 不包含断点算法

---

## 验收标准

完成 Step 5 后，应满足：

- 文档明确 external store 协议
- 文档明确 CSS object / rules / css string 协议
- 提供可选 StyleAdapter contract
- 不需要官方逐个适配所有框架
- 任意框架都可以通过 observer store 接入
- 任意样式引擎都可以通过 object/rules/css/adapter 接入
- `antdv-style` 可以通过 CSS object protocol 无缝接入
