"use client"

import { createContext, useContext } from "react"
import { DEFAULT_THEME, type Theme } from "@/lib/theme"

const ThemeContext = createContext<Theme>(DEFAULT_THEME)

export const ThemeProvider = ThemeContext.Provider

export function useStoreTheme() {
  return useContext(ThemeContext)
}
