import type { Metadata } from "next"
import Link from "next/link"
import { Catalogue } from "@/components/site/catalogue"
import { PageHeader } from "@/components/site/page-header"
import { SectionBadge } from "@/components/site/section-icon"
import { CONTAINER } from "@/components/site/shell"
import { buttonVariants } from "@/components/ui/button"
import { freeShelvesOf, getStoreProfile } from "@/lib/catalog"

export async function generateMetadata(): Promise<Metadata> {
  const { store } = await getStoreProfile()
  return {
    title: "Free to try",
    description: `Free tests and study material from ${store.name}.`,
    alternates: { canonical: "/free" },
  }
}

export default async function FreePage() {
  const profile = await getStoreProfile()
  const shelves = freeShelvesOf(profile)
  const total = shelves.reduce((n, s) => n + s.items.length, 0)

  return (
    <>
      <PageHeader
        title="Free to try"
        icon={<SectionBadge kind="free" className="size-10" />}
        lede="Sign in once and these open in your dashboard at no cost. A good way to see how the paid tests and notes are made."
        meta={total ? `${total} free ${total === 1 ? "product" : "products"}` : null}
      />
      <div className={CONTAINER}>
        {shelves.length ? (
          <Catalogue shelves={shelves} />
        ) : (
          <div className="flex flex-col items-start gap-4 rounded-2xl border bg-tint px-6 py-10">
            <p className="text-lg">There is nothing free here right now.</p>
            <Link href="/" className={buttonVariants()}>
              See everything in the store
            </Link>
          </div>
        )}
      </div>
    </>
  )
}
