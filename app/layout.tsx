import type { Metadata, Viewport } from "next"
import { Eczar, Geist_Mono, Mukta } from "next/font/google"

import "./globals.css"
import { SiteChrome } from "@/components/site/chrome"
import { SiteFooter, SiteHeader, type Brand } from "@/components/site/shell"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { getProfile } from "@/lib/catalog"
import { getUser } from "@/lib/session"
import { getTenantSlug } from "@/lib/tenant"
import { cn } from "@/lib/utils"

// Eczar and Mukta both ship Devanagari, so Hindi titles render in the same face.
const fontSans = Mukta({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
})

const fontDisplay = Eczar({
  subsets: ["latin", "devanagari"],
  variable: "--font-display",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

async function getSite() {
  const slug = await getTenantSlug()
  if (!slug) return null
  try {
    const { teacher } = await getProfile(slug)
    return teacher
  } catch {
    return null
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const teacher = await getSite()
  if (!teacher) return { title: "TeachApp" }
  const name = teacher.academyName || teacher.displayName
  return {
    title: { default: name, template: `%s | ${name}` },
    description: teacher.tagline ?? undefined,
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
  const [teacher, user] = await Promise.all([getSite(), getUser()])
  const brand: Brand = {
    name: teacher ? teacher.academyName || teacher.displayName : "TeachApp",
    avatarUrl: teacher?.avatarUrl ?? null,
    tagline: teacher?.tagline ?? null,
  }

  return (
    <html
      lang="en"
      className={cn(
        "antialiased",
        fontSans.variable,
        fontDisplay.variable,
        fontMono.variable,
        "font-sans"
      )}
    >
      <body className="min-h-dvh">
        <TooltipProvider>
          <Toaster>
            <SiteChrome
              header={<SiteHeader brand={brand} signedIn={!!user} />}
              footer={<SiteFooter brand={brand} signedIn={!!user} />}
            >
              {children}
            </SiteChrome>
          </Toaster>
        </TooltipProvider>
      </body>
    </html>
  )
}
