"use client"

import { Maximize, Minimize } from "lucide-react"
import { useEffect, useState, useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"

function subscribe(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange)
  return () => document.removeEventListener("fullscreenchange", onChange)
}

// Not offered where the browser cannot do it, such as Safari on an iPhone.
export function FullScreenButton() {
  const full = useSyncExternalStore(
    subscribe,
    () => !!document.fullscreenElement,
    () => false
  )
  const can = useSyncExternalStore(
    subscribe,
    () => document.fullscreenEnabled === true,
    () => false
  )
  const [failed, setFailed] = useState(false)

  // Leaving the test leaves full screen too.
  useEffect(
    () => () => {
      if (document.fullscreenElement)
        void document.exitFullscreen().catch(() => {})
    },
    []
  )

  if (!can) return null
  const Icon = full ? Minimize : Maximize
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() =>
        (full
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
        ).then(
          () => setFailed(false),
          () => setFailed(true)
        )
      }
    >
      <Icon aria-hidden />
      {failed
        ? "Full screen is blocked"
        : full
          ? "Exit full screen"
          : "Full screen"}
    </Button>
  )
}
