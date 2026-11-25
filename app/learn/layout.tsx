import Link from "next/link"
import { Suspense } from "react"
import { Loading } from "@/components/dash"
import { buttonVariants } from "@/components/ui/button"
import { getTenantProfile } from "@/lib/catalog"
import { ScopeProvider, type Scope } from "./_lib/scope"

const LINKS = [
  { href: "/library", label: "My library" },
  { href: "/learn/notes", label: "Study notes" },
  { href: "/learn/bundles", label: "Bundles" },
  { href: "/learn/orders", label: "Orders" },
]

export default async function LearnLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await getTenantProfile()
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
      <nav className="mb-4 flex flex-wrap gap-1">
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
    </ScopeProvider>
  )
}
