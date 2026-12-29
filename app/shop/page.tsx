import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Catalogue } from "@/components/site/catalogue"
import { PageHeader } from "@/components/site/page-header"
import { CONTAINER } from "@/components/site/shell"
import { getStoreProfile, shelvesOf } from "@/lib/catalog"
import { cn } from "@/lib/utils"

export async function generateMetadata(): Promise<Metadata> {
  const { store } = await getStoreProfile()
  return {
    title: "Everything in the store",
    description: `Every test, course and set of notes from ${store.name}.`,
    alternates: { canonical: "/shop" },
  }
}

// The whole store on one page, and where the store-wide search lands (/shop?q=...).
export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const { q, exam, subject, language } = await searchParams
  const shelves = shelvesOf(await getStoreProfile())
  if (!shelves.length) notFound()

  return (
    <>
      <PageHeader
        compact
        title="Everything in the store"
        tone="bundle"
        lede="Search by title, exam or subject, or browse section by section."
      />
      <div className={cn(CONTAINER, "pt-4")}>
        <Catalogue
          key={[q, exam, subject, language].join("|")}
          shelves={shelves}
          sortable
          initialExam={typeof exam === "string" ? exam : null}
          initialSubject={typeof subject === "string" ? subject : null}
          initialLanguage={typeof language === "string" ? language : null}
          initialQuery={typeof q === "string" ? q.slice(0, 100) : ""}
        />
      </div>
    </>
  )
}
