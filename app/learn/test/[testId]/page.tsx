"use client"

import { useParams } from "next/navigation"
import {
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Table,
  date,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { studentApi } from "@/lib/client"
import { useStudentLoad } from "../../_lib/student"

type TestItem = {
  id: number
  title: string
  durationMinutes: number | null
  totalQuestions: number | null
  orderIndex: number
  scheduledDate: string | null
  attemptsCount: number
  completedAttemptsCount: number
  bestScore: number | null
  isCompleted: boolean
}

type EnrolledTest = {
  id: number
  title: string
  testItems: TestItem[]
  totalItems: number
  completedItems: number
  progressPercentage: number
  averageScore: number | null
}

function details(t: TestItem) {
  const time = t.durationMinutes ? `${t.durationMinutes} min` : "no time limit"
  return `${t.totalQuestions ?? 0} questions, ${time}`
}

export default function TestSeriesPage() {
  const { testId } = useParams<{ testId: string }>()
  const id = Number(testId)

  const { data, error, loading } = useStudentLoad(async () => {
    const res = await studentApi<{ enrolledTests: EnrolledTest[] }>(
      "student/enrolled-tests?page=1&limit=100"
    )
    return res.enrolledTests.find((t) => t.id === id) ?? null
  }, [id])

  if (loading) return <Loading />
  if (error) return <ErrorText>{error}</ErrorText>
  if (!data)
    return <ErrorText>This test series is not in your account.</ErrorText>

  const items = [...data.testItems].sort((a, b) => a.orderIndex - b.orderIndex)
  const now = new Date()

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{data.title}</PageTitle>
      <Progress value={Math.round(data.progressPercentage)}>
        <span className="text-sm text-muted-foreground">
          {data.completedItems} of {data.totalItems} tests done
          {data.averageScore != null &&
            ` - average score ${Math.round(data.averageScore)}`}
        </span>
      </Progress>
      <Section title="Tests">
        <Table
          rows={items}
          rowKey={(t) => t.id}
          empty="No tests in this series yet."
          columns={[
            { label: "Test", render: (t) => t.title },
            { label: "Details", render: details },
            {
              label: "Status",
              render: (t) =>
                t.scheduledDate && new Date(t.scheduledDate) > now ? (
                  <Badge variant="outline">Opens {date(t.scheduledDate)}</Badge>
                ) : t.isCompleted ? (
                  <Badge>Attempted</Badge>
                ) : (
                  <Badge variant="secondary">Not attempted</Badge>
                ),
            },
            {
              label: "Best score",
              render: (t) => (t.bestScore == null ? "-" : t.bestScore),
            },
            {
              label: "Actions",
              render: (t) => (
                <div className="flex flex-wrap gap-2">
                  <LinkButton href={`/learn/item/${t.id}?series=${data.id}`}>
                    Open
                  </LinkButton>
                  {t.completedAttemptsCount > 0 && (
                    <LinkButton href={`/learn/results/${t.id}`}>
                      Result
                    </LinkButton>
                  )}
                </div>
              ),
            },
          ]}
        />
      </Section>
    </div>
  )
}
