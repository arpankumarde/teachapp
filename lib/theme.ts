// Store themes. Pure, so proxy.ts, pages and client components share it.
//
// To add one: name it here, give it a [data-theme="..."] block in app/globals.css,
// and add its pieces to components/themes/index.tsx (header, footer, home) and
// components/site/product-card.tsx and page-header.tsx. TypeScript lists what is missing.

export const THEMES = {
  playful: "Playful",
  classic: "Classic",
} as const

export type Theme = keyof typeof THEMES

export const DEFAULT_THEME: Theme = "playful"

// Development only: /?theme=classic remembers a theme here until the browser closes.
export const THEME_PREVIEW_COOKIE = "ta_theme"

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && Object.hasOwn(THEMES, value)
}

// Saved by Testkart in stores.branding.theme. Null until the teacher picks one.
export function themeOf(branding: unknown): Theme | null {
  const theme = (branding as { theme?: unknown } | null)?.theme
  return isTheme(theme) ? theme : null
}
