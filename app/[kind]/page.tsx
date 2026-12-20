import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Catalogue } from "@/components/site/catalogue"
import { PageHeader } from "@/components/site/page-header"
import { SectionBadge } from "@/components/site/section-icon"
import { CONTAINER } from "@/components/site/shell"
import { getStoreProfile, itemsOf, sectionByPath } from "@/lib/catalog"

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

export default async function SectionPage({ params }: PageProps<"/[kind]">) {
  const { section, items } = await load(params)
  if (!items.length) notFound()

  return (
    <>
      <PageHeader
        title={section.label}
        icon={<SectionBadge kind={section.kind} className="size-10" />}
        lede={section.blurb}
      />
      <div className={CONTAINER}>
        <Catalogue
          shelves={[
            {
              kind: section.kind,
              label: section.label,
              path: section.path,
              items,
            },
          ]}
          sortable
        />
      </div>
    </>
  )
}
