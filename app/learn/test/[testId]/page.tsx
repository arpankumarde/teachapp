"use client"

import { useParams, useSearchParams } from "next/navigation"
import { Bubble, fitsBubbles } from "@/components/site/bubbles"
import {
  Empty,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  date,
} from "@/components/dash"
import { FolderList, itemsIn } from "@/components/site/folder-list"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { studentApi } from "@/lib/client"
import { folderTree, type Folder } from "@/lib/folders"
import { hasEnded } from "@/lib/plans"
import { AccessNote } from "../../_components/access-note"
import { ReviewButton } from "../../_components/review"
import { useScope } from "../../_lib/scope"
import { storeSeriesHref } from "../../_lib/series"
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

type Folders = {
  folders: Folder[]
  items: { id: number; folderId: number | null }[]
}

type EnrolledTest = {
  id: number
  title: string
  testItems: TestItem[]
  totalItems: number
  completedItems: number
  progressPercentage: number
  averageScore: number | null
  accessExpiresAt: string | null
  hasReviewed: boolean
}

function details(t: TestItem) {
  const time = t.durationMinutes ? `${t.durationMinutes} min` : "no time limit"
  return `${t.totalQuestions ?? 0} questions, ${time}`
}

function TestRow({
  t,
  seriesId,
  ended,
}: {
  t: TestItem
  seriesId: number
  ended: boolean
}) {
  const opensLater = t.scheduledDate && new Date(t.scheduledDate) > new Date()
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3 sm:px-4">
      <Bubble filled={t.isCompleted} className="size-5" />
      <div className="min-w-0 flex-1">
        <h2 className="text-base leading-snug font-semibold">{t.title}</h2>
        <p className="text-sm text-muted-foreground">
          <span className="sr-only">
            {t.isCompleted ? "Attempted. " : "Not attempted. "}
          </span>
          {details(t)}
          {t.bestScore != null && (
            <span className="font-medium text-foreground">
              , best score {t.bestScore}
            </span>
          )}
        </p>
      </div>
      {opensLater && (
        <Badge variant="outline">Opens {date(t.scheduledDate)}</Badge>
      )}
      {!ended && (
        <div className="flex gap-2">
          {t.completedAttemptsCount > 0 && (
            <LinkButton href={`/learn/results/${t.id}`}>Result</LinkButton>
          )}
          <LinkButton href={`/learn/item/${t.id}?series=${seriesId}`}>
            Open
          </LinkButton>
        </div>
      )}
    </li>
  )
}

export default function TestSeriesPage() {
  const { testId } = useParams<{ testId: string }>()
  const id = Number(testId)
  const reviewing = useSearchParams().get("review") === "1"
  const storeHref = storeSeriesHref(useScope(), id)

  const { data, error, loading } = useStudentLoad(async () => {
    const [res, tree] = await Promise.all([
      studentApi<{ enrolledTests: EnrolledTest[] }>(
        "student/enrolled-tests?page=1&limit=100"
      ),
      // Without the folders the tests still show, in one list.
      studentApi<Folders>(
        "series-folders",
        { packageId: id, op: { kind: "read", edit: false } },
        { plain: true }
      ).catch((): Folders => ({ folders: [], items: [] })),
    ])
    const series = res.enrolledTests.find((t) => t.id === id)
    return series
      ? { ...series, folders: tree.folders, placed: tree.items }
      : null
  }, [id])

  if (loading) return <Loading />
  if (error) return <ErrorText>{error}</ErrorText>
  if (!data)
    return (
      <div className="flex flex-col items-start gap-4">
        <ErrorText>This test series is not in your account.</ErrorText>
        {storeHref && (
          <LinkButton href={storeHref}>See it in the store</LinkButton>
        )}
      </div>
    )

  const items = [...data.testItems].sort((a, b) => a.orderIndex - b.orderIndex)
  const folderOf = new Map(data.placed.map((i) => [i.id, i.folderId]))
  const ended = hasEnded(data.accessExpiresAt)

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{data.title}</PageTitle>
      <div className="-mt-4 flex flex-col gap-3">
        <p className="text-lg text-muted-foreground">
          {data.completedItems} of {data.totalItems} tests done
          {data.averageScore != null &&
            `, average score ${Math.round(data.averageScore)}`}
        </p>
        {!fitsBubbles(items.length) && (
          <Progress
            value={Math.round(data.progressPercentage)}
            aria-label="Progress"
          />
        )}
        <AccessNote expiresAt={data.accessExpiresAt} storeHref={storeHref} />
        {reviewing && data.completedItems === 0 && (
          <p className="text-base">
            Finish one test in this series and you can review it.
          </p>
        )}
        {data.completedItems > 0 && (
          <ReviewButton
            kind="test"
            id={data.id}
            title={data.title}
            given={data.hasReviewed ? { rating: null, text: null } : null}
          />
        )}
      </div>
      {items.length === 0 ? (
        <Empty>No tests in this series yet.</Empty>
      ) : (
        <FolderList
          tree={folderTree(data.folders, items, (t) => folderOf.get(t.id))}
          note={(f) => {
            const inside = itemsIn(f)
            const done = inside.filter((t) => t.isCompleted).length
            return `${done} of ${inside.length} done`
          }}
          items={(list) => (
            <ul className="divide-y">
              {list.map((t) => (
                <TestRow key={t.id} t={t} seriesId={data.id} ended={ended} />
              ))}
            </ul>
          )}
        />
      )}
    </div>
  )
}
