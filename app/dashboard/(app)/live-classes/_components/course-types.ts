export type CourseClass = {
  id: string
  title: string
  startTime: string
  durationMinutes: number
  status: "scheduled" | "cancelled" | "completed"
  missed: boolean
  topicId: string | null
  cancellationReason: string | null
}

export type CourseModule = {
  id: string
  title: string
  topics: { id: string; title: string }[]
}

export type CourseDetail = {
  id: string
  slug: string
  title: string
  description: string
  thumbnailUrl: string | null
  thumbnailFileId: string | null
  examId: number | null
  examName: string | null
  languages: string[]
  level: "beginner" | "intermediate" | "advanced"
  price: number
  originalPrice: number | null
  seatLimit: number
  enrolledCount: number
  registrationDeadline: string | null
  startsOn: string | null
  endsOn: string | null
  status: "draft" | "published" | "cancelled" | "completed"
  classCount: number
  defaultClassMinutes: number
  publishedAt: string | null
  cancelledAt: string | null
  cancellationReason: string | null
  modules: CourseModule[]
  classes: CourseClass[]
}

export type CourseResponse = {
  course: CourseDetail
  refundClosesAt: string | null
  earnings: {
    platformFeePercentage: number
    perClassPerStudent: number
    perStudent: number
    fixed: boolean
    cancelRefundPerStudent: number
  }
}
