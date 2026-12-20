import type { Metadata } from "next"
import { PageTitle } from "@/components/dash"
import { CardGrid, noteCard } from "../_components/cards"
import { getNotes } from "../_lib/library"

export const metadata: Metadata = { title: "Study notes" }

export default async function MyNotesPage() {
  const rows = await getNotes("/learn/notes")
  return (
    <>
      <PageTitle>Study notes</PageTitle>
      <CardGrid
        cards={rows?.map(noteCard) ?? null}
        empty="Study notes you get show up here."
        browse={{ href: "/study-notes", label: "Browse the store" }}
      />
    </>
  )
}
