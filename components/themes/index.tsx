import type { ComponentType } from "react"
import type { PageHeaderProps } from "@/components/site/page-header"
import {
  SiteFooter,
  SiteHeader,
  type SiteFooterProps,
  type SiteHeaderProps,
} from "@/components/site/shell"
import type { Theme } from "@/lib/theme"
import { ClassicHome } from "./classic/home"
import { ClassicPageHeader } from "./classic/page-header"
import type { HomeData } from "./home-data"
import { PlayfulFooter } from "./playful/footer"
import { PlayfulHeader } from "./playful/header"
import { PlayfulHome } from "./playful/home"
import { PlayfulPageHeader } from "./playful/page-header"

type Parts = {
  Header: ComponentType<SiteHeaderProps>
  Footer: ComponentType<SiteFooterProps>
  Home: ComponentType<HomeData>
  PageHeader: ComponentType<PageHeaderProps>
}

// The server-rendered pieces of each theme. Product cards also appear in client
// lists, so they are chosen in components/site/product-card.tsx.
export const THEME_PARTS: Record<Theme, Parts> = {
  playful: {
    Header: PlayfulHeader,
    Footer: PlayfulFooter,
    Home: PlayfulHome,
    PageHeader: PlayfulPageHeader,
  },
  classic: {
    Header: SiteHeader,
    Footer: SiteFooter,
    Home: ClassicHome,
    PageHeader: ClassicPageHeader,
  },
}
