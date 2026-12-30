import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getStorePages, type PolicyKind } from "@/lib/policies"
import { richText } from "@/lib/rich-text"
import { getStore, requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { PageHeader } from "./page-header"
import { TABLES } from "./prose"
import { CONTAINER } from "./shell"

const PROSE =
  "max-w-[70ch] text-[1.0625rem] leading-relaxed [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:leading-snug [&_h2]:font-bold [&_h2]:text-foreground [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:font-semibold [&_li]:mb-1.5 [&_li>p]:mb-0 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:ps-6 [&_p]:mb-4 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:ps-6"

const FIXED_KINDS: PolicyKind[] = ["terms", "privacy", "refunds"]

// The fixed pages have their own addresses, so /legal/terms is not a second copy of /terms.
async function findPage(storeId: number, kind: string, own: boolean) {
  if (own === FIXED_KINDS.includes(kind as PolicyKind)) return undefined
  return (await getStorePages(storeId)).find((p) => p.kind === kind)
}

export async function policyMetadata(
  kind: string,
  own = false
): Promise<Metadata> {
  const store = await getStore()
  const page = store && (await findPage(store.id, kind, own))
  return page
    ? { title: page.title, alternates: { canonical: page.path } }
    : {}
}

// The teacher's own published text. A store that has not published one has no page.
export async function PolicyPage({
  kind,
  own = false,
}: {
  kind: string
  own?: boolean
}) {
  const store = await requireStore()
  const page = await findPage(store.id, kind, own)
  if (!page) notFound()

  return (
    <article>
      <PageHeader title={page.title} tone="test">
        <p className="mt-3 text-lg">
          {store.name}. Last updated{" "}
          {new Date(page.updatedAt)
            .toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" })
            .replace(/\//g, "-")}
        </p>
      </PageHeader>
      <div className={cn(CONTAINER, "pt-10")}>
        <div
          className={cn(PROSE, TABLES)}
          dangerouslySetInnerHTML={{ __html: richText(page.content) }}
        />
      </div>
    </article>
  )
}
