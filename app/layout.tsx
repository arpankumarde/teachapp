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
  Inter,
  Plus_Jakarta_Sans,
} from "next/font/google"

import "./globals.css"
import { ClientContext } from "@/components/client-context"
import { SiteChrome } from "@/components/site/chrome"
import { EventsHeadline } from "@/components/site/events-headline"
import type { Brand } from "@/components/site/shell"
import { StoreTrackers } from "@/components/site/store-trackers"
import { ThemeProvider } from "@/components/site/theme-context"
import { THEME_PARTS } from "@/components/themes"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { DEFAULT_APPEARANCE, shownColumns, shownLinks } from "@/lib/appearance"
import { readCart } from "@/lib/cart"
import { getProfile, shelvesOf } from "@/lib/catalog"
import { getEvents, openInvites } from "@/lib/events"
import { getStorePages } from "@/lib/policies"
import { getPosts } from "@/lib/posts"
import { getUser } from "@/lib/session"
import { browseDestinations, footerDestinations } from "@/lib/site-links"
import { socialLinks } from "@/lib/social-links"
import { getStore } from "@/lib/store"
import { getTheme } from "@/lib/store-theme"
import { cn } from "@/lib/utils"

// One family for every script a teacher writes in. Only the default theme's Latin
// fonts are preloaded; the browser fetches the others when a page has text in them.
const fontInter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const fontJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
})
const fontLatin = Anek_Latin({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-latin",
  preload: false,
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
  fontInter,
  fontJakarta,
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
  const [profile, pages, posts, events] = await Promise.all([
    getProfile(store.teacherSlug).catch(() => null),
    getStorePages(store.id),
    getPosts(store.id),
    getEvents(store.id),
  ])
  return {
    store,
    profile,
    pages,
    destinations: browseDestinations({
      profile,
      posts,
      ownTypes: store.postTypes,
      hasEvents: events.length > 0,
    }),
    invites: openInvites(events),
  }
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
  const [site, user, theme] = await Promise.all([
    getSite(),
    getUser(),
    getTheme(),
  ])
  const { Header, Footer } = THEME_PARTS[theme]
  const cart = site?.profile ? await readCart(site.profile) : []
  const brand: Brand = {
    name: site?.store.name ?? "TeachApp",
    avatarUrl: site?.store.avatarUrl ?? null,
    tagline: site?.store.tagline ?? null,
  }

  const shelves = site?.profile ? shelvesOf(site.profile) : []
  const appearance = site?.store.appearance ?? DEFAULT_APPEARANCE
  const destinations = site?.destinations ?? []
  const footerLinks = footerDestinations(
    destinations,
    site?.pages ?? [],
    !!user
  )
  const socials = socialLinks(site?.profile?.teacher.socialLinks)

  return (
    <html
      lang="en"
      data-theme={theme}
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
        <ThemeProvider value={theme}>
          <TooltipProvider>
            <Toaster>
              <SiteChrome
                header={
                  <div className="sticky top-0 z-40">
                    <Header
                      brand={brand}
                      nav={shownLinks(destinations, appearance.nav?.items)}
                      info={
                        appearance.nav
                          ? []
                          : destinations.filter(
                              (d) => d.id === "about" || d.id === "contact"
                            )
                      }
                      signedIn={!!user}
                      showCart={!site?.profile || shelves.length > 0}
                      cartCount={cart.length}
                    />
                    <EventsHeadline events={site?.invites ?? []} />
                  </div>
                }
                footer={
                  <Footer
                    brand={
                      appearance.footer?.showTagline === false
                        ? { ...brand, tagline: null }
                        : brand
                    }
                    columns={shownColumns(footerLinks, appearance)}
                    socials={
                      appearance.footer?.showSocials === false ? [] : socials
                    }
                    host={site ? new URL(site.store.origin).host : "teachapp"}
                    hasShop={shelves.length > 0}
                  />
                }
              >
                {children}
              </SiteChrome>
            </Toaster>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
