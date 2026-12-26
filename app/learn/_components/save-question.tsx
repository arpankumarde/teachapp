"use client"

import { Bookmark } from "lucide-react"
import { useCallback, useState } from "react"
import { useLoad } from "@/components/dash"
import { Button } from "@/components/ui/button"
import { savedQuestions } from "../_lib/saved"

// The student's saved questions. `ids` is null until they are read, or if they cannot be.
export function useSaved() {
  const { data: ids, setData } = useLoad(async () => {
    const res = await savedQuestions<{ ids: number[] }>({ action: "ids" })
    return new Set(res.ids)
  })
  const [busy, setBusy] = useState<number | null>(null)
  const [failed, setFailed] = useState<number | null>(null)

  const toggle = useCallback(
    async (id: number, saved: boolean) => {
      setBusy(id)
      setFailed(null)
      try {
        await savedQuestions({ action: "set", id, saved })
        setData((old) => {
          const next = new Set(old)
          if (saved) next.add(id)
          else next.delete(id)
          return next
        })
      } catch {
        setFailed(id)
      } finally {
        setBusy(null)
      }
    },
    [setData]
  )
  return { ids, busy, failed, toggle }
}

export function SaveButton({
  id,
  saved: { ids, busy, failed, toggle },
}: {
  id: number
  saved: ReturnType<typeof useSaved>
}) {
  if (!ids) return null
  const on = ids.has(id)
  return (
    <>
      <Button
        variant="outline"
        aria-pressed={on}
        disabled={busy === id}
        onClick={() => void toggle(id, !on)}
      >
        <Bookmark aria-hidden fill={on ? "currentColor" : "none"} />
        {on ? "Saved" : "Save question"}
      </Button>
      {failed === id && (
        <span role="alert" className="self-center text-sm text-destructive">
          Could not save. Try again.
        </span>
      )}
    </>
  )
}
