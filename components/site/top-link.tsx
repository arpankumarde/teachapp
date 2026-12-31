"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ComponentProps } from "react"

// Next keeps the scroll position when a link leads to the page already open, so a
// click in the footer seems to do nothing. This one goes back to the top instead.
export function TopLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string
}) {
  const pathname = usePathname()
  return (
    <Link
      href={href}
      onNavigate={() => {
        if (href === pathname) window.scrollTo(0, 0)
      }}
      {...props}
    />
  )
}
