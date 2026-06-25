# Step 3：Observer / External Store 协议

## 目标

提供框架无关的运行时响应式状态能力。

这一层负责监听 viewport 状态，但不绑定 Vue、React、Solid 或其它框架。

核心思路是输出一个通用的 external store：

```ts
interface ResponsiveStore<TSnapshot> {
  getSnapshot(): TSnapshot
  getServerSnapshot(): TSnapshot
  subscribe(listener: () => void): () => void
}
```

任何框架都可以基于这个协议做薄封装。

---

## 基础 API

```ts
const responsive = createResponsive({
  breakpoints: {
    mobile: 0,
    tablet: 768,
    desktop: 1280,
  },
})

const observer = createResponsiveObserver(responsive)

const snapshot = observer.getSnapshot()

const unsubscribe = observer.subscribe(() => {
  const next = observer.getSnapshot()
  console.log(next.current)
})
```

---

## Snapshot 结构

状态需要区分两类语义：

1. `matches`：累积匹配状态
2. `current`：当前所在断点区间

推荐结构：

```ts
{
  matches: {
    mobile: true,
    tablet: true,
    desktop: false,
  },
  only: {
    mobile: false,
    tablet: true,
    desktop: false,
  },
  current: 'tablet',
  aliases: {
    phone: false,
    pad: true,
  },
}
```

---

## `matches` 语义

`matches[key]` 表示当前 viewport 是否满足 `up(key)`。

例如：

```ts
{
  mobile: 0,
  tablet: 768,
  desktop: 1280,
}
```

当 viewport 是 1024 时：

```ts
matches.mobile  // true
matches.tablet  // true
matches.desktop // false
```

这是类似 antd responsiveObserver 的累积语义。

---

## `only` 语义

`only[key]` 表示当前 viewport 是否处在某个断点区间内。

当 viewport 是 1024 时：

```ts
only.mobile  // false
only.tablet  // true
only.desktop // false
```

---

## `current` 语义

`current` 是当前断点区间名。

当 viewport 是 1024 时：

```ts
current // 'tablet'
```

如果没有合适断点，可以返回：

```ts
undefined
```

但如果最小断点是 0，通常总能得到 current。

---

## SSR 安全

Observer 必须 SSR safe。

不能在模块初始化时访问：

```ts
window
window.matchMedia
document
```

应提供：

```ts
observer.getServerSnapshot()
```

默认 server snapshot 可以是稳定空状态：

```ts
{
  matches: {},
  only: {},
  current: undefined,
  aliases: {},
}
```

也可以支持 SSR 宽度：

```ts
createResponsiveObserver(responsive, {
  ssr: {
    width: 1024,
  },
})
```

通过宽度推导服务端 snapshot。

---

## matchMedia 注入

不要写死：

```ts
window.matchMedia
```

应该支持：

```ts
createResponsiveObserver(responsive, {
  matchMedia: customMatchMedia,
})
```

好处：

- 方便测试
- 支持 SSR mock
- 支持 iframe 或自定义 window 环境
- 非浏览器环境不会报错

---

## 订阅模型

Observer 应该维护内部订阅者集合：

```ts
const unsubscribe = observer.subscribe(listener)
```

要求：

- 首个订阅者出现时注册 matchMedia listener
- 最后一个订阅者取消时清理 listener
- 多个订阅者共享同一份监听
- listener 只通知“状态变化”，具体状态通过 `getSnapshot()` 获取

这种模型与 React `useSyncExternalStore` 完全兼容。

---

## 框架接入示例

### React

```ts
function useResponsive(observer) {
  return useSyncExternalStore(
    observer.subscribe,
    observer.getSnapshot,
    observer.getServerSnapshot,
  )
}
```

### Vue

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

### Solid

```ts
function useResponsive(observer) {
  const [state, setState] = createSignal(observer.getSnapshot())

  onMount(() => observer.subscribe(() => {
    setState(observer.getSnapshot())
  }))

  return state
}
```

### Svelte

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

这些都不需要把断点逻辑写进框架 adapter。

---

## Alias 状态

如果 core 支持 alias，observer 可以输出 alias 匹配状态。

例如：

```ts
createResponsive({
  breakpoints: {
    mobile: 0,
    tablet: 768,
    desktop: 1280,
  },
  aliases: {
    handheld: { below: 'tablet' },
    large: { up: 'desktop' },
  },
})
```

Snapshot：

```ts
{
  aliases: {
    handheld: false,
    large: false,
  },
}
```

---

## 验收标准

完成 Step 3 后，应满足：

- 提供 `createResponsiveObserver`
- 提供 `getSnapshot`
- 提供 `getServerSnapshot`
- 提供 `subscribe`
- SSR 不访问 DOM
- 支持注入 `matchMedia`
- `matches / only / current` 语义清楚
- 多订阅者共享监听
- 取消订阅后正确清理监听
- 可以被 React / Vue / Solid / Svelte 通过薄封装消费
