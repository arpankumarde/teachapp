"use client"

import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  date,
  ErrorText,
  Field,
  Loading,
  PageTitle,
  Section,
  Select,
  Textarea,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { toast } from "@/components/ui/toast"
import { KIND_LABEL, Pager, Stat, StatGrid } from "../sales/_components/kit"

type ReviewKind = "mock_test" | "course" | "digital_product"

type Review = {
  id: number
  rating: number
  reviewText: string | null
  reviewerName: string
  createdAt: string | null
  kind: ReviewKind
  itemId: number
  itemTitle: string
  testItemTitle: string | null
  teacherReply: string | null
  teacherRepliedAt: string | null
}

type ReviewList = {
  reviews: Review[]
  total: number
  page: number
  pageSize: number
  summary: {
    count: number
    average: number
    distribution: Record<string, number>
    written: number
    unreplied: number
    latestAt: string | null
  }
  items: { kind: ReviewKind; id: number; title: string; count: number }[]
}

const REPLY_MAX = 1000

function ReplyDialog({
  review,
  onClose,
  onSaved,
}: {
  review: Review | null
  onClose: () => void
  onSaved: (r: Review) => void
}) {
  const [text, setText] = useState("")
  const [forId, setForId] = useState<number | null>(null)
  const { busy, error, run, setError } = useAction()

  if (review && forId !== review.id) {
    setForId(review.id)
    setText(review.teacherReply ?? "")
    setError(null)
  }

  const save = async (reply: string | null) => {
    if (!review) return
    const res = await run(() =>
      teacherApi<{
        reviewId: number
        teacherReply: string | null
        teacherRepliedAt: string | null
      }>("teacher/reviews/reply", { reviewId: review.id, reply })
    )
    if (res) {
      onSaved({
        ...review,
        teacherReply: res.teacherReply,
        teacherRepliedAt: res.teacherRepliedAt,
      })
      toast.add({ title: reply ? "Reply saved" : "Reply removed" })
      onClose()
    }
  }

  return (
    <Dialog open={!!review} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Reply to {review?.reviewerName}</DialogTitle>
          <DialogDescription>
            Your reply is shown publicly under the review.
          </DialogDescription>
        </DialogHeader>
        {review?.reviewText && (
          <p className="rounded-2xl bg-muted p-3 text-sm">
            {review.reviewText}
          </p>
        )}
        <Field label="Reply" hint={`${text.length} / ${REPLY_MAX}`}>
          <Textarea
            value={text}
            maxLength={REPLY_MAX}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        <ErrorText>{error}</ErrorText>
        <DialogFooter>
          {review?.teacherReply && (
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Remove your reply?")) save(null)
              }}
            >
              Remove reply
            </Button>
          )}
          <Button
            disabled={busy || !text.trim()}
            onClick={() => save(text.trim())}
          >
            {busy ? "Saving..." : "Save reply"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function ReviewsPage() {
  const [kind, setKind] = useState("")
  const [item, setItem] = useState("")
  const [rating, setRating] = useState("")
  const [replied, setReplied] = useState("all")
  const [sort, setSort] = useState("newest")
  const [page, setPage] = useState(1)
  const [replying, setReplying] = useState<Review | null>(null)

  const itemId = item ? Number(item.split(":")[1]) : undefined
  const itemKind = item ? item.split(":")[0] : kind
  const { data, error, loading, setData } = useLoad(
    () =>
      teacherApi<ReviewList>(
        "teacher/reviews/list" +
          qs({ kind: itemKind, itemId, rating, replied, sort, page })
      ),
    [itemKind, itemId, rating, replied, sort, page]
  )

  const reset = (fn: () => void) => {
    fn()
    setPage(1)
  }

  return (
    <div>
      <PageTitle>Reviews</PageTitle>

      {data && (
        <Section>
          <StatGrid>
            <Stat label="Reviews" value={data.summary.count} />
            <Stat label="Average" value={data.summary.average.toFixed(2)} />
            <Stat label="With text" value={data.summary.written} />
            <Stat label="Awaiting reply" value={data.summary.unreplied} />
          </StatGrid>
          <p className="text-sm text-muted-foreground">
            {[5, 4, 3, 2, 1]
              .map((s) => `${s} star: ${data.summary.distribution[s] ?? 0}`)
              .join(" | ")}
          </p>
        </Section>
      )}

      <Section>
        <div className="grid gap-2 md:grid-cols-5">
          <Select
            aria-label="Type"
            value={kind}
            onChange={(e) =>
              reset(() => {
                setKind(e.target.value)
                setItem("")
              })
            }
            options={[
              { value: "", label: "All types" },
              { value: "mock_test", label: "Test series" },
              { value: "course", label: "Courses" },
              { value: "digital_product", label: "Study notes" },
            ]}
          />
          <Select
            aria-label="Item"
            value={item}
            onChange={(e) => reset(() => setItem(e.target.value))}
            options={[
              { value: "", label: "All items" },
              ...(data?.items ?? [])
                .filter((i) => !kind || i.kind === kind)
                .map((i) => ({
                  value: `${i.kind}:${i.id}`,
                  label: `${i.title} (${i.count})`,
                })),
            ]}
          />
          <Select
            aria-label="Rating"
            value={rating}
            onChange={(e) => reset(() => setRating(e.target.value))}
            options={[
              { value: "", label: "Any rating" },
              ...[5, 4, 3, 2, 1].map((s) => ({ value: s, label: `${s} star` })),
            ]}
          />
          <Select
            aria-label="Reply status"
            value={replied}
            onChange={(e) => reset(() => setReplied(e.target.value))}
            options={[
              { value: "all", label: "All" },
              { value: "unreplied", label: "Not replied" },
              { value: "replied", label: "Replied" },
            ]}
          />
          <Select
            aria-label="Sort"
            value={sort}
            onChange={(e) => reset(() => setSort(e.target.value))}
            options={[
              { value: "newest", label: "Newest" },
              { value: "oldest", label: "Oldest" },
              { value: "highest", label: "Highest" },
              { value: "lowest", label: "Lowest" },
            ]}
          />
        </div>

        <ErrorText>{error}</ErrorText>
        {loading && !data && <Loading />}
        {data && !data.reviews.length && (
          <p className="text-sm text-muted-foreground">No reviews match.</p>
        )}
        {data && (
          <ItemGroup className="gap-2">
            {data.reviews.map((r) => (
              <Item key={r.id} variant="outline">
                <ItemContent>
                  <ItemTitle>
                    <Badge>{r.rating} / 5</Badge> {r.reviewerName}
                  </ItemTitle>
                  <ItemDescription>
                    {KIND_LABEL[r.kind]}: {r.itemTitle}
                    {r.testItemTitle ? ` - ${r.testItemTitle}` : ""} -{" "}
                    {date(r.createdAt)}
                  </ItemDescription>
                  {r.reviewText && <p className="text-sm">{r.reviewText}</p>}
                  {r.teacherReply && (
                    <div className="mt-2 rounded-2xl bg-muted p-3 text-sm">
                      <p className="font-medium">
                        Your reply ({date(r.teacherRepliedAt)})
                      </p>
                      <p>{r.teacherReply}</p>
                    </div>
                  )}
                </ItemContent>
                <ItemActions>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setReplying(r)}
                  >
                    {r.teacherReply ? "Edit reply" : "Reply"}
                  </Button>
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        )}
        {data && (
          <Pager
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={setPage}
          />
        )}
      </Section>

      <ReplyDialog
        review={replying}
        onClose={() => setReplying(null)}
        onSaved={(updated) =>
          setData((d) =>
            d
              ? {
                  ...d,
                  reviews: d.reviews.map((x) =>
                    x.id === updated.id ? updated : x
                  ),
                }
              : d
          )
        }
      />
    </div>
  )
}
