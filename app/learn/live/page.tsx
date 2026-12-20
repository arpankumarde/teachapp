import type { Metadata } from "next"
import { PageTitle } from "@/components/dash"
import { CardGrid, liveCard } from "../_components/cards"
import { getLiveTests } from "../_lib/library"

export const metadata: Metadata = { title: "Live tests" }

export default async function MyLiveTestsPage() {
  const rows = await getLiveTests("/learn/live")
  return (
    <>
      <PageTitle>Live tests</PageTitle>
      <CardGrid
        cards={rows?.map(liveCard) ?? null}
        empty="Live tests you join show up here."
        browse={{ href: "/live-tests", label: "Browse the store" }}
      />
    </>
  )
}
