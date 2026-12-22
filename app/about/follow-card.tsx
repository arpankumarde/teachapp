"use client"

import { Check, Plus } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState, useTransition } from "react"
import { TONES } from "@/components/site/tone"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { setFollowing } from "./actions"
import { FOLLOW_SIGN_IN, MIN_FOLLOWERS } from "./follow"

export function FollowCard({
  storeName,
  signedIn,
  following: initialFollowing,
  followers: initialFollowers,
}: {
  storeName: string
  signedIn: boolean
  following: boolean
  followers: number
}) {
  const [following, setState] = useState(initialFollowing)
  const [followers, setFollowers] = useState(initialFollowers)
  const [error, setError] = useState<string | null>(null)
  const [busy, start] = useTransition()
  const card = useRef<HTMLDivElement>(null)

  // The redirect after sign-in keeps #follow in the address but does not scroll to it.
  useEffect(() => {
    if (window.location.hash === "#follow")
      card.current?.scrollIntoView({ block: "center" })
  }, [])

  function toggle() {
    start(async () => {
      setError(null)
      try {
        const res = await setFollowing(!following)
        if ("error" in res) return setError(res.error)
        setState(res.following)
        setFollowers(res.followers)
      } catch {
        setError("Could not reach the store. Please try again.")
      }
    })
  }

  return (
    <div
      id="follow"
      ref={card}
      className={cn(
        "flex h-full min-w-0 scroll-mt-32 flex-col justify-center gap-2 rounded-2xl p-5 sm:p-6",
        TONES.course.paper,
        TONES.course.ink
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {followers >= MIN_FOLLOWERS ? (
          <div className="flex flex-col gap-1">
            <p className="text-3xl leading-tight font-bold tracking-tight tabular-nums sm:text-4xl">
              {followers.toLocaleString("en-IN")}
            </p>
            <p className="text-base leading-snug">followers</p>
          </div>
        ) : (
          <p className="min-w-0 text-lg leading-snug font-semibold wrap-anywhere">
            Follow {storeName}
          </p>
        )}
        {signedIn ? (
          <Button
            size="lg"
            variant={following ? "outline" : "default"}
            aria-pressed={following}
            aria-label={`Follow ${storeName}`}
            disabled={busy}
            onClick={toggle}
          >
            {following ? <Check aria-hidden /> : <Plus aria-hidden />}
            {following ? "Following" : "Follow"}
          </Button>
        ) : (
          <Link
            href={FOLLOW_SIGN_IN}
            aria-label={`Sign in to follow ${storeName}`}
            className={buttonVariants({ size: "lg" })}
          >
            <Plus aria-hidden />
            Follow
          </Link>
        )}
      </div>
      <p role="status" className="text-sm font-medium empty:hidden">
        {error}
      </p>
    </div>
  )
}
