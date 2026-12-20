import type { Metadata, Viewport } from "next"
import { Geist_Mono, Noto_Sans } from "next/font/google"

import "./globals.css"
import { SiteChrome } from "@/components/site/chrome"
import {
  SiteFooter,
  SiteHeader,
  type Brand,
  type NavItem,
} from "@/components/site/shell"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { freeShelvesOf, getProfile, shelvesOf } from "@/lib/catalog"
import { getStorePolicies, POLICIES } from "@/lib/policies"
import { getUser } from "@/lib/session"
import { getStore } from "@/lib/store"
import { cn } from "@/lib/utils"

// One plain face for everything. Noto Sans ships Devanagari, so Hindi titles match.
const fontSans = Noto_Sans({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

async function getSite() {
  const store = await getStore()
  if (!store) return null
  const [profile, policies] = await Promise.all([
    getProfile(store.teacherSlug).catch(() => null),
    getStorePolicies(store.id),
  ])
  return { store, profile, policies }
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
  const brand: Brand = {
    name: site?.store.name ?? "TeachApp",
    avatarUrl: site?.store.avatarUrl ?? null,
    tagline: site?.store.tagline ?? null,
  }

  const browse: NavItem[] = site?.profile
    ? [
        ...shelvesOf(site.profile).map((s) => ({
          href: `/${s.path}`,
          label: s.label,
        })),
        ...(freeShelvesOf(site.profile).length
          ? [{ href: "/free", label: "Free" }]
          : []),
      ]
    : []
  const policies: NavItem[] = site
    ? POLICIES.filter((p) => site.policies[p.kind]).map((p) => ({
        href: p.path,
        label: p.title,
      }))
    : []

  return (
    <html
      lang="en"
      className={cn(
        "antialiased",
        fontSans.variable,
        fontMono.variable,
        "font-sans"
      )}
    >
      <body className="min-h-dvh">
        <TooltipProvider>
          <Toaster>
            <SiteChrome
              header={<SiteHeader brand={brand} nav={browse} signedIn={!!user} />}
              footer={
                <SiteFooter
                  brand={brand}
                  browse={browse}
                  policies={policies}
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
