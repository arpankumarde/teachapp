"use client"

import { FileText, TextAlignStart } from "lucide-react"
import { Button } from "@/components/dash"
import { FolderList } from "@/components/site/folder-list"
import { folderTree } from "@/lib/folders"

export type NoteFile = {
  id: number
  title: string
  fileSizeBytes: number | null
  pageCount: number | null
  orderIndex: number
  sectionId?: number | null
}

export type NoteText = {
  id: number
  title: string
  wordCount: number
  orderIndex: number
  sectionId: number | null
}

export type NoteSection = { id: number; title: string }

// What the reader below the list shows. A file without an id is the note's main file.
export type OpenNote =
  { kind: "file"; id: number | null } | { kind: "text"; id: number }

type Entry = ({ kind: "file" } & NoteFile) | ({ kind: "text" } & NoteText)

const WORDS_A_MINUTE = 200

function size(bytes: number) {
  return bytes > 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.ceil(bytes / 1024)} KB`
}

function meta(e: Entry) {
  if (e.kind === "text")
    return e.wordCount > 0
      ? `Text note, ${Math.max(1, Math.round(e.wordCount / WORDS_A_MINUTE))} min read`
      : "Text note"
  return [
    e.pageCount && `${e.pageCount} ${e.pageCount === 1 ? "page" : "pages"}`,
    e.fileSizeBytes && size(e.fileSizeBytes),
  ]
    .filter(Boolean)
    .join(", ")
}

export function NoteContents({
  files,
  texts,
  sections,
  open,
  busy,
  onOpen,
  onDownload,
}: {
  files: NoteFile[]
  texts: NoteText[]
  sections: NoteSection[]
  open: OpenNote | null
  busy: boolean
  onOpen: (note: OpenNote) => void
  // Unset when the teacher keeps downloads off.
  onDownload?: (fileId: number) => void
}) {
  const entries: Entry[] = [
    ...files.map((f) => ({ kind: "file" as const, ...f })),
    ...texts.map((t) => ({ kind: "text" as const, ...t })),
  ].sort((a, b) => a.orderIndex - b.orderIndex)

  return (
    <FolderList
      tree={folderTree(
        // A single chapter would only be one more click before its files.
        sections.length > 1
          ? sections.map((s) => ({ ...s, parentId: null }))
          : [],
        entries,
        (e) => e.sectionId
      )}
      note={(s) => `${s.count} ${s.count === 1 ? "item" : "items"}`}
      items={(list) => (
        <ul className="divide-y">
          {list.map((e) => {
            const isOpen = open?.kind === e.kind && open.id === e.id
            const Icon = e.kind === "text" ? TextAlignStart : FileText
            return (
              <li
                key={`${e.kind}-${e.id}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3"
              >
                <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="text-base leading-snug font-medium wrap-anywhere">
                    {e.title}
                  </p>
                  <p className="text-sm text-muted-foreground">{meta(e)}</p>
                </div>
                <div className="flex gap-2 max-sm:w-full max-sm:ps-8">
                  <Button
                    size="sm"
                    variant={isOpen ? "default" : "outline"}
                    aria-label={`Read ${e.title}`}
                    onClick={() => onOpen({ kind: e.kind, id: e.id })}
                  >
                    Read
                  </Button>
                  {e.kind === "file" && onDownload && (
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Download ${e.title}`}
                      disabled={busy}
                      onClick={() => onDownload(e.id)}
                    >
                      Download
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    />
  )
}
