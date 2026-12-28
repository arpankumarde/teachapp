import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { ErrorText } from "@/components/dash"
import { SectionIcon } from "@/components/site/section-icon"
import { TONES } from "@/components/site/tone"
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

// The artwork, or the icon of its type where there is none. The title is always
// next to it, so it is not repeated on the picture.
export function CardThumb({
  card,
  className,
}: {
  card: LearnCardProps
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex aspect-video shrink-0 items-center justify-center overflow-hidden",
        TONES[card.kind].paper,
        TONES[card.kind].ink,
        className
      )}
    >
      {card.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={card.image}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        <SectionIcon kind={card.kind} className="size-7" />
      )}
    </div>
  )
}

export function CardProgress({ card }: { card: LearnCardProps }) {
  return card.progress == null ? null : <ProgressBar value={card.progress} />
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <Progress
      value={Math.min(100, Math.round(value))}
      aria-label="Progress"
      className="**:data-[slot=progress-indicator]:bg-ring **:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:bg-border"
    />
  )
}

// A row with a small picture on phones, a card with the picture on top from sm up.
function LearnCard(card: LearnCardProps) {
  return (
    <Link
      href={card.href}
      className="group flex gap-3 overflow-hidden rounded-xl border bg-card p-3 transition-shadow outline-none hover:shadow-card focus-visible:ring-3 focus-visible:ring-ring sm:flex-col sm:gap-0 sm:p-0"
    >
      <CardThumb
        card={card}
        className="w-28 self-start rounded-md sm:w-full sm:rounded-none"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:p-4">
        {card.status && (
          <Badge variant={card.status.strong ? "default" : "secondary"}>
            {card.status.label}
          </Badge>
        )}
        <h3 className="line-clamp-2 text-[0.9375rem] leading-snug font-semibold sm:text-base">
          {card.title}
        </h3>
        {card.meta && (
          <p className="text-sm text-muted-foreground">{card.meta}</p>
        )}
        {card.access && <p className="text-sm font-medium">{card.access}</p>}
        <div className="mt-auto flex flex-col gap-2 pt-1 sm:gap-3 sm:pt-2">
          <CardProgress card={card} />
          <span className="flex items-center gap-1 text-sm font-semibold text-primary group-hover:underline">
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
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed p-4">
        <p className="me-auto text-sm text-muted-foreground">{empty}</p>
        <Link
          href={browse.href}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          {browse.label}
        </Link>
      </div>
    )
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
      {cards.map((c) => (
        <LearnCard key={c.href} {...c} />
      ))}
    </div>
  )
}
