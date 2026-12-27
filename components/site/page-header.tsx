import type { ReactNode } from "react"
import { THEME_PARTS } from "@/components/themes"
import { getTheme } from "@/lib/store-theme"
import type { Tone } from "./tone"

export type PageHeaderProps = {
  title: string
  tone: Tone
  lede?: string | null
  // A slim strip for listing pages, so the products start near the top.
  compact?: boolean
  children?: ReactNode
}

export async function PageHeader(props: PageHeaderProps) {
  const { PageHeader: ThemePageHeader } = THEME_PARTS[await getTheme()]
  return <ThemePageHeader {...props} />
}
