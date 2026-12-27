import type { Metadata } from "next"
import Link from "next/link"
import { Catalogue } from "@/components/site/catalogue"
import { PageHeader } from "@/components/site/page-header"
import { CONTAINER } from "@/components/site/shell"
import { buttonVariants } from "@/components/ui/button"
import { freeShelvesOf, getStoreProfile } from "@/lib/catalog"
import { cn } from "@/lib/utils"

export async function generateMetadata(): Promise<Metadata> {
  const { store } = await getStoreProfile()
  return {
    title: "Free to try",
    description: `Free tests and study material from ${store.name}.`,
    alternates: { canonical: "/free" },
  }
}

export default async function FreePage({ searchParams }: PageProps<"/free">) {
  const { exam } = await searchParams
  const profile = await getStoreProfile()
  const shelves = freeShelvesOf(profile)

  return (
    <>
      <PageHeader
        compact
        title="Free to try"
        tone="free"
        lede="Sign in once and these open in your dashboard at no cost. A good way to see how the paid tests and notes are made."
      />
      <div className={cn(CONTAINER, "pt-4")}>
        {shelves.length ? (
          <Catalogue
            key={String(exam ?? "")}
            shelves={shelves}
            initialExam={typeof exam === "string" ? exam : null}
          />
        ) : (
          <div className="flex flex-col items-start gap-4 rounded-lg bg-tint px-6 py-10">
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
