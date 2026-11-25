"use client"

import { useState } from "react"
import { teacherApi } from "@/lib/client"
import { Button, ErrorText, Input } from "@/components/dash"
import { Badge } from "@/components/ui/badge"

export type Attachment = {
  key: string
  url: string
  fileName: string
  contentType: string
  sizeBytes: number
}

const ACCEPT =
  ".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.xls,.ppt,.docx,.xlsx,.pptx,.csv,.txt"
const MAX_FILES = 5
const MAX_BYTES = 4 * 1024 * 1024

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new Error(`Could not read ${file.name}`))
    r.readAsDataURL(file)
  })
}

// Support files go through Testkart's own upload endpoint as base64, not presigned storage.
export function AttachmentPicker({
  value,
  onChange,
}: {
  value: Attachment[]
  onChange: (v: Attachment[]) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function pick(files: FileList | null) {
    if (!files?.length) return
    setError(null)
    const list = Array.from(files)
    if (value.length + list.length > MAX_FILES) {
      setError(`Attach at most ${MAX_FILES} files to one message.`)
      return
    }
    const ext = new RegExp(
      `\\.(${ACCEPT.replace(/\./g, "").replace(/,/g, "|")})$`,
      "i"
    )
    for (const f of list) {
      if (!ext.test(f.name)) {
        setError(`${f.name} can't be attached.`)
        return
      }
      if (f.size > MAX_BYTES) {
        setError(`${f.name} is larger than 4 MB.`)
        return
      }
    }
    setBusy(true)
    const added: Attachment[] = []
    try {
      for (const f of list) {
        const dataBase64 = await readAsDataUrl(f)
        added.push(
          await teacherApi<Attachment>("teacher/support/attachments/upload", {
            fileName: f.name,
            dataBase64,
          })
        )
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed")
    } finally {
      setBusy(false)
      if (added.length) onChange([...value, ...added])
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Input
        type="file"
        multiple
        accept={ACCEPT}
        aria-label="Attach files"
        disabled={busy || value.length >= MAX_FILES}
        onChange={(e) => {
          const files = e.target.files
          void pick(files).finally(() => {
            e.target.value = ""
          })
        }}
      />
      {busy && <p className="text-sm text-muted-foreground">Uploading...</p>}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((a) => (
            <div
              key={a.key}
              className="flex items-center gap-2 rounded-md border px-2 py-1"
            >
              <Badge variant="outline">{a.fileName}</Badge>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onChange(value.filter((x) => x.key !== a.key))}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  )
}

export function AttachmentLinks({ items }: { items: Attachment[] }) {
  if (!items?.length) return null
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((a) => (
        <a
          key={a.key}
          href={a.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm underline"
        >
          {a.fileName}
        </a>
      ))}
    </div>
  )
}
