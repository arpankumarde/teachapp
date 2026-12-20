import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { Loading } from "@/components/dash"
import { CONTAINER } from "@/components/site/shell"
import { buttonVariants } from "@/components/ui/button"
import { getStoreProfile } from "@/lib/catalog"
import { flags } from "@/lib/flags"
import { cn } from "@/lib/utils"
import { ScopeProvider, type Scope } from "./_lib/scope"

const LINKS = [
  { href: "/library", label: "My library" },
  { href: "/learn/notes", label: "Study notes" },
  { href: "/learn/bundles", label: "Bundles" },
  ...(flags.oneOnOne ? [{ href: "/learn/classes", label: "1:1 classes" }] : []),
  { href: "/learn/orders", label: "Orders" },
]

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default async function LearnLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await getStoreProfile()
  const scope: Scope = {
    teacherId: profile.teacher.id,
    teacherName: profile.teacher.displayName,
    courseIds: profile.courses.map((c) => c.id),
    testIds: profile.tests.map((t) => t.id),
    liveIds: profile.liveTests.map((t) => t.id),
    productIds: profile.products.map((p) => p.id),
    bundleIds: profile.bundles ? profile.bundles.map((b) => b.id) : null,
  }

  return (
    <ScopeProvider scope={scope}>
      <div className={cn(CONTAINER, "pt-6")}>
        <nav className="mb-6 flex flex-wrap gap-1 border-b pb-3">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Suspense fallback={<Loading />}>{children}</Suspense>
      </div>
    </ScopeProvider>
  )
}
