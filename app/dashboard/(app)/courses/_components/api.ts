"use client"

import { ClientApiError, qs, teacherApi } from "@/lib/client"

export type CourseLevel = "beginner" | "intermediate" | "advanced"
export type CourseStatus = "draft" | "published" | "archived"
export type Visibility = "public" | "unlisted"
export type LessonType = "video" | "pdf" | "text" | "quiz"

export const LEVELS: { value: CourseLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
]

export const LESSON_TYPES: { value: LessonType; label: string }[] = [
  { value: "video", label: "Video" },
  { value: "pdf", label: "PDF" },
  { value: "text", label: "Text" },
  { value: "quiz", label: "Quiz" },
]

export type Rejection = { reason: string | null; rejectedAt: string | null }

export type Course = {
  id: number
  title: string
  slug: string
  description: string
  level: CourseLevel
  status: CourseStatus
  visibility: Visibility
  price: number
  discountPrice: number | null
  thumbnailImageUrl: string | null
  thumbnailImageFileId: string | null
  introVideoUrl: string | null
  introVideoFileId: string | null
  language: string | null
  languages: string[]
  examName: string | null
  exams: { examId: number | null; examName: string }[]
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  sectionsCount: number
  lessonsCount: number
  inReview: boolean
  rejection?: Rejection | null
}

export type Lesson = {
  id: number
  sectionId: number
  title: string
  description: string | null
  contentType: LessonType
  contentUrl: string | null
  contentFileId: string | null
  textContent: string | null
  durationMinutes: number | null
  isPreview: boolean
  orderIndex: number
  gumletStatus: string | null
  gumletError: string | null
}

export type CourseSection = {
  id: number
  courseId: number
  title: string
  description: string | null
  orderIndex: number
  lessons: Lesson[]
}

export type CourseDetails = Course & { sections: CourseSection[] }

export type PublicationStatus =
  | "draft"
  | "in_review"
  | "rejected"
  | "published"
  | "unlisted"
  | "public_pending"
  | "public_rejected"

export type VisibilityStatus = {
  visibility: Visibility
  publicationStatus: PublicationStatus
  live: boolean
  inReview: boolean
  publicPath: string | null
  publicRequestRejection: Rejection | null
}

export type ExpiryStatus = {
  expiryDay: string | null
  expiresAt: string | null
  expiredAt: string | null
  expired: boolean
  status: string
  relistVisibility: Visibility
  canRelist: boolean
  live: boolean
  visibility: Visibility
  title: string
}

export type CourseInput = {
  title: string
  description?: string
  level: CourseLevel
  price: number
  discountPrice?: number | null
  thumbnailImageUrl?: string | null
  thumbnailImageFileId?: string | null
  introVideoUrl?: string | null
  introVideoFileId?: string | null
  languages?: string[]
  examName?: string | null
  examNames?: string[]
  visibility?: Visibility
}

export type LessonInput = {
  title: string
  contentType: LessonType
  contentUrl: string | null
  contentFileId: string | null
  textContent: string | null
  durationMinutes: number | null
  isPreview: boolean
  description: string | null
}

export const PUBLICATION_LABELS: Record<PublicationStatus, string> = {
  draft: "Draft",
  in_review: "In review",
  rejected: "Rejected",
  published: "Published",
  unlisted: "Live (unlisted)",
  public_pending: "Live (unlisted), public request in review",
  public_rejected: "Live (unlisted), public request rejected",
}

export function courseStatusLabel(c: Course) {
  if (c.status === "published") {
    return c.visibility === "unlisted" ? "Live (unlisted)" : "Published"
  }
  if (c.inReview) return "In review"
  if (c.rejection) return "Rejected"
  return c.status === "archived" ? "Archived" : "Draft"
}

const ref = (courseId: number) => ({
  contentType: "course",
  contentId: courseId,
})

export const coursesApi = {
  list: () => teacherApi<Course[]>("teacher/courses/list"),
  details: (courseId: number) =>
    teacherApi<CourseDetails>("teacher/courses/details" + qs({ courseId })),
  create: (input: CourseInput) =>
    teacherApi<Course>("teacher/courses/create", input),
  update: (courseId: number, input: CourseInput) =>
    teacherApi<Course>("teacher/courses/update", { ...input, courseId }),
  remove: (courseId: number) =>
    teacherApi<{ success: boolean }>("teacher/courses/delete", { courseId }),
  publish: (courseId: number) =>
    teacherApi<{ success: boolean; published: boolean; message: string }>(
      "teacher/courses/publish",
      { courseId }
    ),
  unpublishRaw: (courseId: number, confirmBundleUnpublish?: boolean) =>
    teacherApi<{ unpublishedBundles: { id: number; title: string }[] }>(
      "teacher/courses/unpublish",
      { courseId, confirmBundleUnpublish }
    ),

  createSection: (courseId: number, title: string, description: string) =>
    teacherApi("teacher/course-sections/create", {
      courseId,
      title,
      description: description || null,
    }),
  updateSection: (sectionId: number, title: string, description: string) =>
    teacherApi("teacher/course-sections/update", {
      sectionId,
      title,
      description: description || null,
    }),
  deleteSection: (sectionId: number) =>
    teacherApi("teacher/course-sections/delete", { sectionId }),
  reorderSections: (courseId: number, orderedSectionIds: number[]) =>
    teacherApi("teacher/course-sections/reorder", {
      courseId,
      orderedSectionIds,
    }),

  createLesson: (sectionId: number, input: LessonInput) =>
    teacherApi<Lesson>("teacher/course-lessons/create", {
      ...input,
      sectionId,
    }),
  updateLesson: (lessonId: number, input: LessonInput) =>
    teacherApi<Lesson>("teacher/course-lessons/update", {
      ...input,
      lessonId,
    }),
  deleteLesson: (lessonId: number) =>
    teacherApi("teacher/course-lessons/delete", { lessonId }),
  reorderLessons: (sectionId: number, orderedLessonIds: number[]) =>
    teacherApi("teacher/course-lessons/reorder", {
      sectionId,
      orderedLessonIds,
    }),

  visibilityStatus: (courseId: number) =>
    teacherApi<VisibilityStatus>(
      "teacher/content-visibility/status" + qs(ref(courseId))
    ),
  setVisibility: (courseId: number, visibility: Visibility) =>
    teacherApi<{ title: string; message: string }>(
      "teacher/content-visibility/update",
      { ...ref(courseId), visibility }
    ),
  expiryStatus: (courseId: number) =>
    teacherApi<ExpiryStatus>(
      "teacher/content-expiry/status" + qs(ref(courseId))
    ),
  setExpiry: (courseId: number, expiryDay: string | null) =>
    teacherApi<ExpiryStatus>("teacher/content-expiry/update", {
      ...ref(courseId),
      expiryDay,
    }),
  relist: (courseId: number) =>
    teacherApi<ExpiryStatus>("teacher/content-expiry/relist", ref(courseId)),
  rejection: (courseId: number) =>
    teacherApi<{ rejection: Rejection | null }>(
      "teacher/content-reviews/rejection" + qs(ref(courseId))
    ),
  withdrawReview: (courseId: number) =>
    teacherApi<{ success: boolean; message: string }>(
      "teacher/content-reviews/withdraw",
      ref(courseId)
    ),

  examNames: async () => {
    const res = await teacherApi<{
      categories: { exams: { examName: string }[] }[]
    }>("exams/list")
    const names = new Set<string>()
    for (const c of res.categories)
      for (const e of c.exams) names.add(e.examName)
    return [...names].sort((a, b) => a.localeCompare(b))
  },
}

// Unpublishing a course held by a published bundle answers 409 until the
// teacher confirms that the bundle goes down with it; that message comes back
// as `confirm` so the caller can ask and retry with `confirmed`.
export async function unpublishCourse(
  courseId: number,
  confirmed = false
): Promise<{ done: true } | { confirm: string }> {
  try {
    await coursesApi.unpublishRaw(courseId, confirmed || undefined)
    return { done: true }
  } catch (e) {
    if (!confirmed && e instanceof ClientApiError && e.status === 409) {
      return { confirm: e.message }
    }
    throw e
  }
}

// Images inside rich text go through Testkart's editor image upload URL.
export async function uploadEditorImage(file: File) {
  const res = await teacherApi<{
    uploadUrl: string
    headers: Record<string, string>
    url: string
  }>("teacher/editor-images/upload-url", {
    contentType: file.type,
    sizeBytes: file.size,
  })
  const put = await fetch(res.uploadUrl, {
    method: "PUT",
    headers: res.headers,
    body: file,
  })
  if (!put.ok) throw new Error(`Image upload failed (${put.status})`)
  return res.url
}
