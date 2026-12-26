import type { Metadata } from "next"
import { PageTitle } from "@/components/dash"
import { SavedList } from "./list"

export const metadata: Metadata = { title: "Saved questions" }

export default function SavedQuestionsPage() {
  return (
    <>
      <PageTitle>Saved questions</PageTitle>
      <SavedList />
    </>
  )
}
