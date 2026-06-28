import {
  createResponsive,
  createResponsiveStyle,
  defineResponsivePreset,
  type CSSObject,
  type ResponsiveStyleInput,
} from 'web-responsive'

export const productPreset = defineResponsivePreset({
  name: 'product',
  breakpoints: {
    mobile: 0,
    tablet: 768,
    laptop: 1024,
    desktop: 1280,
  },
  aliases: {
    handheld: { below: 'tablet' },
    content: { between: ['tablet', 'desktop'] },
    wide: { up: 'desktop' },
  },
  step: 1,
  unit: 'px',
} as const)

export const responsive = createResponsive({
  preset: productPreset,
})

export const remResponsive = createResponsive({
  breakpoints: {
    compact: 0,
    regular: 48,
    wide: 80,
  },
  unit: 'rem',
  step: 0.02,
} as const)

export const queryExamples = [
  ['up("tablet")', responsive.up('tablet')],
  ['up.tablet', responsive.up.tablet],
  ['down("laptop")', responsive.down('laptop')],
  ['below("tablet")', responsive.below('tablet')],
  ['only("tablet")', responsive.only('tablet')],
  ['between("tablet", "desktop")', responsive.between('tablet', 'desktop')],
  ['alias("handheld")', responsive.alias('handheld')],
  ['alias("content")', responsive.alias('content')],
  ['remResponsive.only("regular")', remResponsive.only('regular')],
] as const

export const responsiveCss = responsive.css({
  selector: '.demo-card',
  base: {
    borderColor: '#c9d2de',
    backgroundColor: '#ffffff',
    padding: 16,
  },
  up: {
    tablet: {
      padding: 24,
      borderColor: '#4f8a8b',
    },
    desktop: {
      padding: 32,
      borderColor: '#8b5cf6',
    },
  },
})

export const responsiveObject = responsive.object({
  base: {
    display: 'grid',
    gap: 12,
  },
  up: {
    tablet: {
      gridTemplateColumns: '1fr 1fr',
    },
    desktop: {
      gap: 20,
    },
  },
})

type DemoBreakpoints = typeof productPreset.breakpoints

export const styleInput: ResponsiveStyleInput<DemoBreakpoints, CSSObject> = {
  base: {
    color: '#172033',
    padding: 16,
  },
  up: {
    tablet: {
      padding: 24,
      display: 'grid',
    },
    desktop: {
      padding: 32,
      gap: 20,
    },
  },
  down: {
    laptop: {
      borderColor: '#4f8a8b',
    },
    tablet: {
      borderColor: '#c65d4f',
    },
  },
  below: {
    tablet: {
      fontSize: 14,
    },
  },
  only: {
    laptop: {
      maxWidth: 960,
    },
  },
  between: [
    {
      from: 'tablet',
      to: 'desktop',
      style: {
        backgroundColor: '#f4fbfa',
      },
    },
  ],
}

export const featureObject = responsive.object(styleInput)
export const featureRules = responsive.rules(styleInput)
export const featureCss = responsive.css({
  selector: '.feature-card',
  ...styleInput,
})

const responsiveStyle = createResponsiveStyle(responsive, {
  rule(query: string, style: string) {
    return `${query} { ${style} }`
  },
  merge(parts: string[]) {
    return parts.join('\n')
  },
})

export const adapterOutput = responsiveStyle({
  base: '.feature-card { color: #172033; }',
  up: {
    tablet: '.feature-card { display: grid; }',
    desktop: '.feature-card { gap: 20px; }',
  },
})
