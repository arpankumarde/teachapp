"use client"

import { useParams } from "next/navigation"
import {
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  useLoad,
} from "@/components/dash"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { coursesApi } from "../_components/api"
import { ContentManager } from "../_components/content-manager"
import { DetailsForm } from "../_components/details-form"
import { CourseStatusBadge } from "../_components/publish-controls"
import { PublishingPanel } from "../_components/publishing-panel"

export default function CourseEditorPage() {
  const params = useParams<{ id: string }>()
  const courseId = Number(params.id)
  const course = useLoad(() => coursesApi.details(courseId), [courseId])

  if (!Number.isInteger(courseId) || courseId <= 0) {
    return <ErrorText>Invalid course id.</ErrorText>
  }
  if (course.loading && !course.data) return <Loading />
  if (!course.data) {
    return (
      <div className="flex flex-col gap-3">
        <ErrorText>{course.error ?? "Course not found."}</ErrorText>
        <div>
          <LinkButton href="/dashboard/courses">Back to courses</LinkButton>
        </div>
      </div>
    )
  }

  const c = course.data
  return (
    <div>
      <PageTitle
        actions={
          <>
            {c.status === "published" && (
              <LinkButton href={`/course/${c.slug}`}>View on site</LinkButton>
            )}
            <LinkButton href="/dashboard/courses">All courses</LinkButton>
          </>
        }
      >
        <span className="flex flex-wrap items-center gap-2">
          {c.title} <CourseStatusBadge course={c} />
        </span>
      </PageTitle>
      <ErrorText>{course.error}</ErrorText>
      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="content">
            Sections and lessons ({c.lessonsCount})
          </TabsTrigger>
          <TabsTrigger value="publishing">Publishing</TabsTrigger>
        </TabsList>
        <TabsContent value="details" keepMounted>
          <DetailsForm key={c.id} course={c} onSaved={course.reload} />
        </TabsContent>
        <TabsContent value="content">
          <ContentManager course={c} onChanged={course.reload} />
        </TabsContent>
        <TabsContent value="publishing">
          <PublishingPanel course={c} onChanged={course.reload} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
