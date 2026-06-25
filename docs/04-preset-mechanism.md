# Step 4：Preset 机制

## 目标

支持 preset，但不内置任何生态 preset。

`web-responsive` 应该提供 preset 协议和合并机制，而不是内置 antd、tailwind、bootstrap、material 等具体设计系统配置。

核心原则：

```txt
支持 preset ≠ 内置 preset
```

---

## 为什么不内置生态 preset

如果 core 内置具体生态 preset，会让项目心智变得不够中立：

- 内置 antd，会让用户以为它主要服务 antd
- 内置 tailwind，会引入另一个生态心智
- 内置 material/bootstrap，也会增加维护成本

更好的方式是：

- `web-responsive` 只定义 preset 协议
- 用户或上层库自己定义 preset
- `antdv-style` 自己维护 antdv-style 需要的 preset
- 第三方生态可以自己发布 preset 包

---

## Preset API

推荐提供：

```ts
const preset = defineResponsivePreset({
  name: 'app',
  breakpoints: {
    compact: 0,
    regular: 768,
    wide: 1200,
  },
  step: 1,
})

const responsive = createResponsive({
  preset,
})
```

---

## Preset 类型

```ts
interface ResponsivePreset<TBreakpoints extends BreakpointMap = BreakpointMap> {
  name: string
  breakpoints: TBreakpoints
  aliases?: ResponsiveAliases<TBreakpoints>
  unit?: ResponsiveUnit
  step?: number
  strategy?: ResponsiveStrategy
}
```

其中：

- `name` 用于调试和文档
- `breakpoints` 是断点配置
- `aliases` 是别名配置
- `unit` 是单位配置
- `step` 是 max-width 边界步长
- `strategy` 是未来扩展项

---

## 用户自定义 preset

用户可以自己定义任意设计系统 preset：

```ts
const appPreset = defineResponsivePreset({
  name: 'my-app',
  breakpoints: {
    mobile: 0,
    tablet: 768,
    laptop: 1024,
    desktop: 1280,
  },
  aliases: {
    touch: { below: 'laptop' },
    largeScreen: { up: 'desktop' },
  },
  unit: 'px',
  step: 1,
})
```

使用：

```ts
const responsive = createResponsive({
  preset: appPreset,
})
```

---

## Preset 覆盖策略

preset 不应该是不可覆盖的黑盒。

用户配置应能覆盖 preset：

```ts
const responsive = createResponsive({
  preset: appPreset,
  step: 0.02,
  breakpoints: {
    mobile: 0,
    tablet: 800,
    laptop: 1100,
    desktop: 1440,
  },
})
```

推荐优先级：

```txt
user options > preset > library defaults
```

更具体：

```txt
options.breakpoints > preset.breakpoints > defaults.breakpoints
options.aliases > preset.aliases > defaults.aliases
options.unit > preset.unit > defaults.unit
options.step > preset.step > defaults.step
```

---

## Library Defaults

虽然不内置生态 preset，但库仍然可以有最小默认值，让 `createResponsive()` 能工作。

这个默认值应被描述为 library default，而不是某个设计系统 preset。

例如：

```ts
const defaultOptions = {
  breakpoints: {
    xs: 0,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1600,
  },
  unit: 'px',
  step: 1,
}
```

注意：这不是内置 `bootstrapPreset` 或 `antdPreset`，只是没有配置时的默认行为。

---

## antdv-style 如何使用 preset

`antdv-style` 可以自己定义 preset，而不是让 `web-responsive` 内置 antd preset。

示例：

```ts
import { createResponsive, defineResponsivePreset } from 'web-responsive'

function createAntdvStyleResponsive(token, options) {
  const preset = defineResponsivePreset({
    name: 'antdv-style',
    breakpoints: {
      xs: token.screenXS,
      sm: token.screenSM,
      md: token.screenMD,
      lg: token.screenLG,
      xl: token.screenXL,
      xxl: token.screenXXL,
    },
    step: 1,
  })

  return createResponsive({
    preset,
    ...options,
  })
}
```

这样：

- `web-responsive` 不知道 antd
- `antdv-style` 可以无缝接入
- 用户仍然可以覆盖断点

---

## 第三方 preset 包

未来生态可以自己发布：

```txt
@someone/web-responsive-preset-tailwind
@someone/web-responsive-preset-antd
@someone/web-responsive-preset-material
```

这些都不需要进入 core。

---

## TypeScript 目标

preset 应保留断点名推导：

```ts
const preset = defineResponsivePreset({
  name: 'app',
  breakpoints: {
    compact: 0,
    regular: 768,
    wide: 1200,
  },
} as const)

const responsive = createResponsive({ preset })

responsive.up('regular') // ok
responsive.up('md')      // type error
```

如果用户覆盖 breakpoints，则以最终 options 的 breakpoints 为准。

---

## 验收标准

完成 Step 4 后，应满足：

- 提供 `defineResponsivePreset`
- `createResponsive({ preset })` 可用
- 支持 user options 覆盖 preset
- 保留断点名类型推导
- 不内置 antd / tailwind / bootstrap / material preset
- `antdv-style` 能在自身内部定义 preset 后接入
