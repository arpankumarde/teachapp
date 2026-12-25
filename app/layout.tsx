import type { Metadata, Viewport } from "next"
import {
  Anek_Bangla,
  Anek_Devanagari,
  Anek_Gujarati,
  Anek_Gurmukhi,
  Anek_Kannada,
  Anek_Latin,
  Anek_Malayalam,
  Anek_Odia,
  Anek_Tamil,
  Anek_Telugu,
  Geist_Mono,
} from "next/font/google"

import "./globals.css"
import { ClientContext } from "@/components/client-context"
import { SiteChrome } from "@/components/site/chrome"
import {
  SiteFooter,
  SiteHeader,
  type Brand,
  type NavItem,
} from "@/components/site/shell"
import { StoreTrackers } from "@/components/site/store-trackers"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { readCart } from "@/lib/cart"
import { freeShelvesOf, getProfile, shelvesOf } from "@/lib/catalog"
import { getStorePages } from "@/lib/policies"
import { getPosts } from "@/lib/posts"
import { getUser } from "@/lib/session"
import { socialLinks } from "@/lib/social-links"
import { getStore } from "@/lib/store"
import { cn } from "@/lib/utils"

// One family for every script a teacher writes in. Only Latin is preloaded; the
// browser fetches the others when a page has text in them.
const fontLatin = Anek_Latin({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-latin",
})
const fontDevanagari = Anek_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-devanagari",
  preload: false,
  adjustFontFallback: false,
})
const fontTelugu = Anek_Telugu({
  subsets: ["telugu"],
  variable: "--font-telugu",
  preload: false,
  adjustFontFallback: false,
})
const fontTamil = Anek_Tamil({
  subsets: ["tamil"],
  variable: "--font-tamil",
  preload: false,
  adjustFontFallback: false,
})
const fontKannada = Anek_Kannada({
  subsets: ["kannada"],
  variable: "--font-kannada",
  preload: false,
  adjustFontFallback: false,
})
const fontBangla = Anek_Bangla({
  subsets: ["bengali"],
  variable: "--font-bangla",
  preload: false,
  adjustFontFallback: false,
})
const fontGujarati = Anek_Gujarati({
  subsets: ["gujarati"],
  variable: "--font-gujarati",
  preload: false,
  adjustFontFallback: false,
})
const fontGurmukhi = Anek_Gurmukhi({
  subsets: ["gurmukhi"],
  variable: "--font-gurmukhi",
  preload: false,
  adjustFontFallback: false,
})
const fontMalayalam = Anek_Malayalam({
  subsets: ["malayalam"],
  variable: "--font-malayalam",
  preload: false,
  adjustFontFallback: false,
})
const fontOdia = Anek_Odia({
  subsets: ["oriya"],
  variable: "--font-odia",
  preload: false,
  adjustFontFallback: false,
})

const FONT_VARIABLES = [
  fontLatin,
  fontDevanagari,
  fontTelugu,
  fontTamil,
  fontKannada,
  fontBangla,
  fontGujarati,
  fontGurmukhi,
  fontMalayalam,
  fontOdia,
].map((f) => f.variable)

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

async function getSite() {
  const store = await getStore()
  if (!store) return null
  const [profile, pages, posts] = await Promise.all([
    getProfile(store.teacherSlug).catch(() => null),
    getStorePages(store.id),
    getPosts(store.id),
  ])
  return { store, profile, pages, hasBlog: posts.length > 0 }
}

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite()
  if (!site) return { title: "TeachApp", robots: { index: false } }
  const { store } = site
  return {
    metadataBase: new URL(store.origin),
    title: { default: store.name, template: `%s | ${store.name}` },
    description: store.tagline ?? undefined,
    applicationName: store.name,
    openGraph: {
      siteName: store.name,
      type: "website",
      locale: "en_IN",
      images: store.avatarUrl ? [{ url: store.avatarUrl }] : undefined,
    },
    twitter: { card: "summary" },
    ...(store.avatarUrl ? { icons: { icon: store.avatarUrl } } : {}),
  }
}

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#ffffff",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [site, user] = await Promise.all([getSite(), getUser()])
  const cart = site?.profile ? await readCart(site.profile) : []
  const brand: Brand = {
    name: site?.store.name ?? "TeachApp",
    avatarUrl: site?.store.avatarUrl ?? null,
    tagline: site?.store.tagline ?? null,
  }

  const shelves = site?.profile ? shelvesOf(site.profile) : []
  const browse: NavItem[] = site?.profile
    ? [
        ...shelves.map((s) => ({
          href: `/${s.path}`,
          label: s.label,
        })),
        ...(freeShelvesOf(site.profile).length
          ? [{ href: "/free", label: "Free" }]
          : []),
      ]
    : []
  if (site?.hasBlog) browse.push({ href: "/blog", label: "Blog" })
  const policies: NavItem[] = site
    ? site.pages.map((p) => ({ href: p.path, label: p.title }))
    : []

  return (
    <html
      lang="en"
      className={cn(
        "antialiased",
        FONT_VARIABLES,
        fontMono.variable,
        "font-sans"
      )}
    >
      <body className="min-h-dvh">
        <ClientContext />
        {site?.store.tracking && (
          <StoreTrackers tracking={site.store.tracking} />
        )}
        <TooltipProvider>
          <Toaster>
            <SiteChrome
              header={
                <SiteHeader
                  brand={brand}
                  nav={browse}
                  signedIn={!!user}
                  showCart={!site?.profile || shelves.length > 0}
                  cartCount={cart.length}
                />
              }
              footer={
                <SiteFooter
                  brand={brand}
                  browse={browse}
                  policies={policies}
                  socials={socialLinks(site?.profile?.teacher.socialLinks)}
                  host={site ? new URL(site.store.origin).host : "teachapp"}
                  signedIn={!!user}
                />
              }
            >
              {children}
            </SiteChrome>
          </Toaster>
        </TooltipProvider>
      </body>
    </html>
  )
}
