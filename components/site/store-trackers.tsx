"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"
import {
  startTrackers,
  trackPageView,
  trackPurchase,
  type Purchase,
} from "@/lib/trackers"
import type { Tracking } from "@/lib/tracking"

// The services this store's teacher connected. The teacher's own dashboard is left out.
export function StoreTrackers({ tracking }: { tracking: Tracking }) {
  const pathname = usePathname()
  useEffect(() => {
    if (/^\/dashboard(\/|$)/.test(pathname)) return
    startTrackers(tracking)
    trackPageView(tracking)
  }, [pathname, tracking])
  return null
}

export function ReportPurchase({
  tracking,
  purchase,
}: {
  tracking: Tracking
  purchase: Purchase
}) {
  useEffect(() => trackPurchase(tracking, purchase), [tracking, purchase])
  return null
}
