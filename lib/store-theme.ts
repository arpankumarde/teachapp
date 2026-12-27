import { cookies } from "next/headers"
import { cache } from "react"
import { getStore } from "./store"
import {
  DEFAULT_THEME,
  isTheme,
  THEME_PREVIEW_COOKIE,
  type Theme,
} from "./theme"

// The theme this request is drawn in: the store's own choice, or the default.
export const getTheme = cache(async (): Promise<Theme> => {
  if (process.env.NODE_ENV !== "production") {
    const preview = (await cookies()).get(THEME_PREVIEW_COOKIE)?.value
    if (isTheme(preview)) return preview
    if (isTheme(process.env.DEV_STORE_THEME)) return process.env.DEV_STORE_THEME
  }
  return (await getStore())?.theme ?? DEFAULT_THEME
})
