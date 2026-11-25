import type { Metadata } from "next"
import { Geist_Mono, Inter } from "next/font/google"
import Link from "next/link"

import "./globals.css"
import { logout } from "@/app/actions"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { getProfile } from "@/lib/catalog"
import { getUser } from "@/lib/session"
import { getTenantSlug } from "@/lib/tenant"
import { cn } from "@/lib/utils"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

async function siteName() {
  const slug = await getTenantSlug()
  if (!slug) return "TeachApp"
  try {
    const { teacher } = await getProfile(slug)
    return teacher.academyName || teacher.displayName
  } catch {
    return "TeachApp"
  }
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: await siteName() }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [name, user] = await Promise.all([siteName(), getUser()])

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        inter.variable
      )}
    >
      <body>
        <ThemeProvider>
          <TooltipProvider>
            <Toaster>
              <header className="border-b">
                <nav className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3 text-sm">
                  <Link href="/" className="mr-auto font-semibold">
                    {name}
                  </Link>
                  {user ? (
                    <>
                      <Link href="/library">My library</Link>
                      <form action={logout}>
                        <button type="submit" className="underline">
                          Sign out
                        </button>
                      </form>
                    </>
                  ) : (
                    <Link href="/login">Sign in</Link>
                  )}
                </nav>
              </header>
              <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
              <footer className="mx-auto max-w-5xl px-4 py-6 text-xs text-muted-foreground">
                Powered by TeachApp
              </footer>
            </Toaster>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
