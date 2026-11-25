"use client"

import { useId, useState } from "react"
import { ErrorText } from "@/components/dash"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { uploadEditorImage } from "./api"

// Uploads an image for HTML content and hands back an <img> tag to insert.
export function EditorImageInput({
  onInsert,
}: {
  onInsert: (html: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const id = useId()

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {busy ? "Uploading image..." : "Insert an image (JPEG, PNG, GIF, WebP)"}
      </Label>
      <Input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (!file) return
          setBusy(true)
          setError(null)
          try {
            const url = await uploadEditorImage(file)
            onInsert(`<p><img src="${url}" alt="" /></p>`)
          } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed")
          } finally {
            setBusy(false)
          }
        }}
      />
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
