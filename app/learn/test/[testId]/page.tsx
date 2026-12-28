"use client"

import { ChevronLeft, CircleCheck, ClipboardList } from "lucide-react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import {
  Empty,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  date,
} from "@/components/dash"
import { FolderList, itemsIn } from "@/components/site/folder-list"
import { TONES } from "@/components/site/tone"
import { Badge } from "@/components/ui/badge"
import { studentApi } from "@/lib/client"
import { folderTree, type Folder } from "@/lib/folders"
import { hasEnded } from "@/lib/plans"
import { cn } from "@/lib/utils"
import { AccessNote } from "../../_components/access-note"
import { ProgressBar } from "../../_components/cards"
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
  const hasResult = t.completedAttemptsCount > 0
  // One button fits beside the title on a phone; more go under it.
  const stacked = opensLater || hasResult
  const { paper, ink } = TONES[t.isCompleted ? "notes" : "test"]
  const Icon = t.isCompleted ? CircleCheck : ClipboardList
  return (
    <li
      className={cn(
        "flex items-center gap-3 p-3 sm:gap-4 sm:p-4",
        stacked && "max-sm:flex-wrap"
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg sm:size-10",
          paper,
          ink
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="text-[0.9375rem] leading-snug font-semibold sm:text-base">
          {t.title}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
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
      {(opensLater || !ended) && (
        <div
          className={cn(
            "flex shrink-0 flex-wrap items-center gap-2",
            stacked && "max-sm:w-full max-sm:ps-12"
          )}
        >
          {opensLater && (
            <Badge variant="outline">Opens {date(t.scheduledDate)}</Badge>
          )}
          {!ended && hasResult && (
            <LinkButton href={`/learn/results/${t.id}`}>Result</LinkButton>
          )}
          {!ended && (
            <LinkButton href={`/learn/item/${t.id}?series=${seriesId}`}>
              Open
            </LinkButton>
          )}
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
      <Link
        href="/learn/tests"
        className="-mb-2 flex w-fit items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <ChevronLeft className="size-4" aria-hidden />
        All test series
      </Link>
      <PageTitle
        note={
          <div className="flex max-w-md flex-col gap-2">
            <p>
              {data.completedItems} of {data.totalItems} tests done
              {data.averageScore != null &&
                `, average score ${Math.round(data.averageScore)}`}
            </p>
            <ProgressBar value={data.progressPercentage} />
          </div>
        }
      >
        {data.title}
      </PageTitle>
      <div className="-mt-4 flex flex-col gap-3 empty:hidden">
        <AccessNote expiresAt={data.accessExpiresAt} storeHref={storeHref} />
        {reviewing && data.completedItems === 0 && (
          <p className="text-sm">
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
