import type { Metadata } from "next"
import { PageTitle } from "@/components/dash"
import { CardGrid, courseCard } from "../_components/cards"
import { getCourses } from "../_lib/library"

export const metadata: Metadata = { title: "Courses" }

export default async function MyCoursesPage() {
  const rows = await getCourses("/learn/courses")
  return (
    <>
      <PageTitle>Courses</PageTitle>
      <CardGrid
        cards={rows?.map(courseCard) ?? null}
        empty="Courses you join show up here."
        browse={{ href: "/courses", label: "Browse the store" }}
      />
    </>
  )
}
