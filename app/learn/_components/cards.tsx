import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { ErrorText } from "@/components/dash"
import { fitsBubbles, ProgressBubbles } from "@/components/site/bubbles"
import { Cover } from "@/components/site/product"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { accessDate, hasEnded } from "@/lib/plans"
import type { Kind } from "@/lib/product"
import { cn } from "@/lib/utils"
import type {
  EnrolledCourse,
  EnrolledLiveTest,
  EnrolledTest,
  Owned,
} from "../_lib/library"
import type { Purchase } from "../_lib/types"

export type LearnCardProps = {
  href: string
  kind: Kind
  title: string
  image: string | null
  status?: { label: string; strong?: boolean }
  meta?: string
  progress?: number
  // Shown as bubbles when the series is short enough.
  steps?: { done: number; total: number }
  action: string
  // Set when the purchase has an end date.
  access?: string
  ended?: boolean
}

function withAccess(
  card: LearnCardProps,
  { accessExpiresAt, storeHref }: Owned
): LearnCardProps {
  if (!accessExpiresAt) return card
  const day = accessDate(accessExpiresAt)
  if (!hasEnded(accessExpiresAt))
    return { ...card, access: `Access until ${day}` }
  return {
    ...card,
    ended: true,
    status: { label: `Access ended ${day}` },
    href: storeHref ? `${storeHref}#buy` : card.href,
    action: storeHref ? "Renew access" : "View details",
  }
}

function istTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  })
}

function progressAction(percent: number, done: string) {
  return percent >= 100 ? done : percent > 0 ? "Continue" : "Start"
}

export function testCard(t: EnrolledTest): LearnCardProps {
  const score =
    t.averageScore == null ? "" : `, average ${Math.round(t.averageScore)}%`
  return withAccess(
    {
      href: `/learn/test/${t.id}`,
      kind: "test",
      title: t.title,
      image: t.thumbnailUrl,
      meta: `${t.completedItems} of ${t.totalItems} tests done${score}`,
      progress: t.progressPercentage,
      steps: { done: t.completedItems, total: t.totalItems },
      action: progressAction(t.progressPercentage, "View results"),
    },
    t
  )
}

export function courseCard(c: EnrolledCourse): LearnCardProps {
  const percent = Number(c.completionPercentage ?? 0)
  return withAccess(
    {
      href: `/learn/course/${c.id}`,
      kind: "course",
      title: c.title,
      image: c.thumbnailImageUrl,
      meta: `${Math.round(percent)}% done`,
      progress: percent,
      action: progressAction(percent, "Watch again"),
    },
    c
  )
}

export function liveCard(t: EnrolledLiveTest): LearnCardProps {
  const base = {
    href: `/learn/live/${encodeURIComponent(t.slug)}`,
    kind: "live" as const,
    title: t.title,
    image: t.thumbnailUrl,
  }
  if (t.status === "ended")
    return {
      ...base,
      status: { label: t.hasAttempted ? "Attempted" : "Missed" },
      meta: `Ended ${istTime(t.endTime)}`,
      action: t.hasAttempted ? "View result" : "View leaderboard",
    }
  if (t.status === "live")
    return {
      ...base,
      status: { label: "Live now", strong: true },
      meta: `Ends ${istTime(t.endTime)}`,
      action: t.hasAttempted ? "View details" : "Join now",
    }
  return {
    ...base,
    status: { label: "Upcoming" },
    meta: t.startTime
      ? `Starts ${istTime(t.startTime)}`
      : "Start time to be announced",
    action: "View details",
  }
}

export function noteCard(p: Purchase & Owned): LearnCardProps {
  return withAccess(
    {
      href: `/learn/notes/${p.productId}`,
      kind: "notes",
      title: p.title,
      image: p.thumbnailUrl,
      meta:
        p.fileCount > 1
          ? `${p.fileCount} files, ${p.allowDownload ? "can be downloaded" : "read online"}`
          : p.allowDownload
            ? "Can be downloaded"
            : "Read online",
      action: "Read",
    },
    p
  )
}

export function CardProgress({ card }: { card: LearnCardProps }) {
  const { progress, steps, meta } = card
  if (progress == null) return null
  if (steps && fitsBubbles(steps.total))
    return (
      <ProgressBubbles
        done={steps.done}
        total={steps.total}
        label={meta ?? "Progress"}
      />
    )
  return (
    <Progress
      value={Math.min(100, Math.round(progress))}
      aria-label="Progress"
    />
  )
}

function LearnCard(card: LearnCardProps) {
  return (
    <Link
      href={card.href}
      className="group flex flex-col overflow-hidden rounded-2xl bg-card shadow-card transition-shadow outline-none hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring"
    >
      <Cover
        kind={card.kind}
        item={{ title: card.title, thumbnailUrl: card.image }}
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        {card.status && (
          <Badge variant={card.status.strong ? "default" : "secondary"}>
            {card.status.label}
          </Badge>
        )}
        <h3 className="line-clamp-2 text-lg leading-tight font-semibold">
          {card.title}
        </h3>
        {card.meta && (
          <p className="text-[0.9375rem] text-muted-foreground">{card.meta}</p>
        )}
        {card.access && (
          <p className="text-[0.9375rem] font-medium">{card.access}</p>
        )}
        <div className="mt-auto flex flex-col gap-3 pt-1">
          <CardProgress card={card} />
          <span className="flex items-center gap-1 text-base font-semibold text-primary group-hover:underline">
            {card.action}
            <ChevronRight className="size-4" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  )
}

// `cards` is null when the list could not be loaded.
export function CardGrid({
  cards,
  empty,
  browse,
}: {
  cards: LearnCardProps[] | null
  empty: string
  browse: { href: string; label: string }
}) {
  if (!cards)
    return (
      <ErrorText>Could not load this list. Please refresh the page.</ErrorText>
    )
  if (!cards.length)
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-lg bg-tint p-4">
        <p className="me-auto text-base font-medium">{empty}</p>
        <Link
          href={browse.href}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          {browse.label}
        </Link>
      </div>
    )
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((c) => (
        <LearnCard key={c.href} {...c} />
      ))}
    </div>
  )
}
