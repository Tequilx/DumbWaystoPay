// TypeScript mirror of design tokens in tokens.css.
// Owner: บอย (Design System).
// Use this in Canvas (cardRenderer.ts), GSAP animations, or dynamic inline styles where
// Tailwind classes cannot be used directly.

export const COLORS = {
  primary: '#5AD3E3',
  primaryHover: '#36C4D6',
  primaryPressed: '#10B4CA',

  secondary: '#FFFDF6',
  bg: '#FFFDF6',
  bgSecondary: '#5AD3E3',
  surface: '#FFFDF6',
  surfaceHover: '#EEEEEE',
  surfacePressed: '#E4E4E4',

  ink: '#323232',
  border: '#323232',

  deepblue: '#2B26FF',
  deepblueHover: '#1F1AE0',
  deepbluePressed: '#1511B8',

  orange: '#F98B3E',
  orangeHover: '#EC7829',
  orangePressed: '#DC6613',

  yellow: '#FFC94B',
  yellowHover: '#F3B930',
  yellowPressed: '#E0A315',

  pink: '#FF6FAD',
  pinkHover: '#F25599',
  pinkPressed: '#DF3D84',

  green: '#43D04B',
  success: '#43D04B',
  warning: '#F98B3E',

  disabledBg: '#E4E4E4',
  disabledText: '#A8A8A8',
  disabledBorder: '#D0D0D0',
} as const

export const FONTS = {
  body: "'Mali', ui-rounded, system-ui, sans-serif",
  logo: "'Fredoka', ui-rounded, system-ui, sans-serif",
} as const

/** Border widths in px per device (Figma Frame "Border" 1597:2). */
export const BORDERS = {
  ipad: { button: 3, text: 3, media: 4 },
  mobile: { button: 2, text: 2, media: 3 },
  tv: { button: 4, text: 4, media: 4 },
  admin: { button: 2, text: 2, media: 2 },
} as const

export const SHADOWS = {
  cartoon: '0 4px 0 0 #323232',
  cartoonMd: '0 6px 0 0 #323232',
  cartoonLg: '0 8px 0 0 #323232',
  card: '0 6px 3.2px -1px rgb(0 0 0 / 0.25)',
} as const

export const RADII = {
  pill: 9999,
  card: 39,
  cardSm: 24,
} as const

export const TYPOGRAPHY = {
  mobile: {
    hero: { size: 40, weight: 700 },
    h1: { size: 30, weight: 600 },
    h2: { size: 26, weight: 500 },
    h3: { size: 24, weight: 400 },
    body: { size: 16, weight: 400 },
    subtext: { size: 14, weight: 400 },
    caption: { size: 12, weight: 500 },
    btnLg: { size: 20, weight: 600 },
    btnMd: { size: 16, weight: 600 },
  },
  ipad: {
    hero: { size: 48, weight: 700 },
    h1: { size: 40, weight: 600 },
    h2: { size: 32, weight: 600 },
    h3: { size: 30, weight: 600 },
    body: { size: 26, weight: 500 },
    subtext: { size: 18, weight: 400 },
    caption: { size: 14, weight: 400 },
    btnLg: { size: 38, weight: 600 },
    btnMd: { size: 22, weight: 600 },
  },
  desktop: {
    hero: { size: 90, weight: 600 },
    h1: { size: 56, weight: 700 },
    h2: { size: 48, weight: 400 },
    h3: { size: 36, weight: 400 },
    body: { size: 24, weight: 400 },
    subtext: { size: 20, weight: 400 },
    caption: { size: 18, weight: 500 },
  },
} as const

export type ColorToken = keyof typeof COLORS
export type DeviceTarget = keyof typeof BORDERS
