import type { Metadata } from "next"
import { PageTitle } from "@/components/dash"
import { CardGrid, testCard } from "../_components/cards"
import { getTests } from "../_lib/library"

export const metadata: Metadata = { title: "Test series" }

export default async function MyTestsPage() {
  const rows = await getTests("/learn/tests")
  return (
    <>
      <PageTitle>Test series</PageTitle>
      <CardGrid
        cards={rows?.map(testCard) ?? null}
        empty="Test series you join show up here."
        browse={{ href: "/test-series", label: "Browse the store" }}
      />
    </>
  )
}
