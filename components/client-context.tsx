"use client"

import { useEffect } from "react"
import { CLIENT_CONTEXT_COOKIE } from "@/lib/client-context"

type Hints = { model?: string; platformVersion?: string }

type HintsNavigator = Navigator & {
  userAgentData?: { getHighEntropyValues?: (h: string[]) => Promise<Hints> }
}

function write(context: Record<string, string | number | undefined>) {
  const secure = window.location.protocol === "https:" ? "; Secure" : ""
  const value = encodeURIComponent(JSON.stringify(context))
  document.cookie = `${CLIENT_CONTEXT_COOKIE}=${value}; Path=/; Max-Age=86400; SameSite=Lax${secure}`
}

// Lets an order record the device it was placed from.
export function ClientContext() {
  useEffect(() => {
    const dpr = window.devicePixelRatio || 1
    const width = Math.round(window.screen.width * dpr)
    const height = Math.round(window.screen.height * dpr)
    const context = {
      s: width && height ? `${width}x${height}` : undefined,
      tp: navigator.maxTouchPoints || 0,
    }
    write(context)
    ;(navigator as HintsNavigator).userAgentData
      ?.getHighEntropyValues?.(["model", "platformVersion"])
      .then(({ model, platformVersion }) =>
        write({
          ...context,
          m: model?.trim().slice(0, 60) || undefined,
          pv: platformVersion?.trim().slice(0, 20) || undefined,
        })
      )
      .catch(() => {})
  }, [])
  return null
}
