import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Catalogue } from "@/components/site/catalogue"
import { PageHeader } from "@/components/site/page-header"
import { CONTAINER } from "@/components/site/shell"
import { getStoreProfile, itemsOf, sectionByPath } from "@/lib/catalog"
import { cn } from "@/lib/utils"

// Listing pages: /courses, /test-series, /live-tests, /study-notes, /bundles.
// The segment shares its name with /[kind]/[slug], where it holds the item kind.
async function load(params: PageProps<"/[kind]">["params"]) {
  const section = sectionByPath((await params).kind)
  if (!section) notFound()
  const profile = await getStoreProfile()
  return { section, profile, items: itemsOf(profile, section.kind) }
}

export async function generateMetadata({
  params,
}: PageProps<"/[kind]">): Promise<Metadata> {
  const { section, profile } = await load(params)
  return {
    title: section.label,
    description: `${section.label} by ${profile.store.name}. ${section.blurb}`,
    alternates: { canonical: `/${section.path}` },
  }
}

export default async function SectionPage({
  params,
  searchParams,
}: PageProps<"/[kind]">) {
  const { section, items } = await load(params)
  const { exam } = await searchParams
  if (!items.length) notFound()

  return (
    <>
      <PageHeader
        title={section.label}
        tone={section.kind}
        lede={section.blurb}
      />
      <div className={cn(CONTAINER, "pt-8")}>
        <Catalogue
          key={String(exam ?? "")}
          shelves={[
            {
              kind: section.kind,
              label: section.label,
              path: section.path,
              items,
            },
          ]}
          sortable
          initialExam={typeof exam === "string" ? exam : null}
        />
      </div>
    </>
  )
}
