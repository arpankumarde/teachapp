"use client"

import { usePathname } from "next/navigation"

// The dashboards have their own shells, so the storefront header and footer skip them.
export function SiteChrome({
  header,
  footer,
  children,
}: {
  header: React.ReactNode
  footer: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  if (/^\/(dashboard|learn)(\/|$)/.test(pathname)) return children
  return (
    <div className="flex min-h-dvh flex-col">
      {header}
      {/* A page that ends in a full-width band (data-flush) meets the footer directly. */}
      <main className="flex-1 pb-20 has-[>[data-flush]:last-child]:pb-0">
        {children}
      </main>
      {footer}
    </div>
  )
}
