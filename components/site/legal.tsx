import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getStorePolicies, POLICIES, type PolicyKind } from "@/lib/policies"
import { richText } from "@/lib/rich-text"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { CONTAINER } from "./shell"

const PROSE =
  "max-w-[70ch] text-[1.0625rem] leading-[1.75] text-foreground/90 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:leading-snug [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:font-semibold [&_li]:mb-1.5 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:ps-6 [&_p]:mb-4 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:ps-6"

function policyOf(kind: PolicyKind) {
  return POLICIES.find((p) => p.kind === kind)!
}

export function policyMetadata(kind: PolicyKind): Metadata {
  const p = policyOf(kind)
  return { title: p.title, alternates: { canonical: p.path } }
}

// The teacher's own published text. A store that has not published one has no page.
export async function PolicyPage({ kind }: { kind: PolicyKind }) {
  const store = await requireStore()
  const policy = (await getStorePolicies(store.id))[kind]
  if (!policy) notFound()
  const { title } = policyOf(kind)

  return (
    <article className={cn(CONTAINER, "pt-10 sm:pt-14")}>
      <header className="max-w-[70ch] border-b pb-6">
        <h1 className="text-[clamp(2rem,4.5vw,2.75rem)] leading-tight font-bold tracking-tight">
          {title}
        </h1>
        <p className="mt-3 text-[0.9375rem] text-foreground/70">
          {store.name}. Last updated{" "}
          {new Date(policy.updatedAt)
            .toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" })
            .replace(/\//g, "-")}
        </p>
      </header>
      <div
        className={cn(PROSE, "pt-6")}
        dangerouslySetInnerHTML={{ __html: richText(policy.content) }}
      />
    </article>
  )
}
