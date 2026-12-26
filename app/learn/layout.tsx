import type { Metadata } from "next"
import { cookies } from "next/headers"
import { getStoreProfile, shelvesOf } from "@/lib/catalog"
import { flags } from "@/lib/flags"
import { getUser } from "@/lib/session"
import { LearnShell } from "./_components/shell"
import { ScopeProvider, type Scope } from "./_lib/scope"

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default async function LearnLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [profile, user, jar] = await Promise.all([
    getStoreProfile(),
    getUser(),
    cookies(),
  ])
  const scope: Scope = {
    teacherId: profile.teacher.id,
    teacherName: profile.teacher.displayName,
    courseIds: profile.courses.map((c) => c.id),
    testIds: profile.tests.map((t) => t.id),
    liveIds: profile.liveTests.map((t) => t.id),
    productIds: profile.products.map((p) => p.id),
    bundleIds: profile.bundles ? profile.bundles.map((b) => b.id) : null,
    series: profile.tests.map(({ id, slug, title, totalTests }) => ({
      id,
      slug,
      title,
      totalTests,
    })),
    liveTitles: profile.liveTests.map((t) => t.title),
  }

  return (
    <ScopeProvider scope={scope}>
      <LearnShell
        brand={profile.store}
        userName={user?.displayName ?? null}
        kinds={shelvesOf(profile).map((s) => s.kind)}
        classes={flags.oneOnOne}
        defaultOpen={jar.get("sidebar_state")?.value !== "false"}
      >
        {children}
      </LearnShell>
    </ScopeProvider>
  )
}
