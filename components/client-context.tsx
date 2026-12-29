"use client"

import { useEffect } from "react"
import {
  CLIENT_CONTEXT_COOKIE,
  sourceOf,
  type Source,
} from "@/lib/client-context"

type Hints = { model?: string; platformVersion?: string }

type HintsNavigator = Navigator & {
  userAgentData?: { getHighEntropyValues?: (h: string[]) => Promise<Hints> }
}

const SOURCE_KEY = "ta_source"

// The page this tab first landed on decides, so later pages do not turn a campaign visit into
// an internal one.
function readSource(): Source {
  try {
    const saved = window.sessionStorage.getItem(SOURCE_KEY)
    if (saved) return JSON.parse(saved) as Source
  } catch {}
  const source = sourceOf(new URL(window.location.href), document.referrer)
  try {
    window.sessionStorage.setItem(SOURCE_KEY, JSON.stringify(source))
  } catch {}
  return source
}

function write(context: Record<string, string | number | undefined>) {
  const secure = window.location.protocol === "https:" ? "; Secure" : ""
  const value = encodeURIComponent(JSON.stringify(context))
  document.cookie = `${CLIENT_CONTEXT_COOKIE}=${value}; Path=/; Max-Age=86400; SameSite=Lax${secure}`
}

// Lets an order, a form answer or an event registration record the device and visit it came from.
export function ClientContext() {
  useEffect(() => {
    const dpr = window.devicePixelRatio || 1
    const width = Math.round(window.screen.width * dpr)
    const height = Math.round(window.screen.height * dpr)
    const context = {
      s: width && height ? `${width}x${height}` : undefined,
      tp: navigator.maxTouchPoints || 0,
      ...readSource(),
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
