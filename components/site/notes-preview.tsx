"use client"

import { useId, useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import type { PreviewFile } from "@/lib/details"

function pages(n: number) {
  return `${n.toLocaleString("en-IN")} ${n === 1 ? "page" : "pages"}`
}

// The free pages of each file, as images: the PDF itself never reaches the browser.
export function NotesPreview({
  productId,
  files,
  cta,
}: {
  productId: number
  files: PreviewFile[]
  cta: string
}) {
  const [index, setIndex] = useState(0)
  const selectId = useId()
  const file = files[index]
  const more = file.total !== null && file.total > file.pages

  return (
    <div className="mt-2 flex flex-col gap-4">
      <p className="text-base text-muted-foreground">
        {more
          ? `Read the first ${file.pages.toLocaleString("en-IN")} of ${pages(file.total!)} here.`
          : `Read ${pages(file.pages)} here.`}
      </p>
      {files.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={selectId} className="text-sm font-semibold">
            File
          </label>
          <NativeSelect
            id={selectId}
            className="w-full"
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
          >
            {files.map((f, i) => (
              <NativeSelectOption key={f.id} value={i}>
                {f.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      )}
      <div
        key={file.id}
        role="region"
        aria-label={`Free preview of ${file.title}`}
        tabIndex={0}
        className="flex max-h-[75vh] flex-col items-center gap-3 overflow-y-auto rounded-lg border bg-muted p-3 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40"
        onContextMenu={(e) => e.preventDefault()}
      >
        {Array.from({ length: file.pages }, (_, i) => (
          <PreviewPage
            key={i}
            src={`/api/notes-preview/${productId}/${file.id}/${i + 1}`}
            page={i + 1}
          />
        ))}
        <div className="flex w-full max-w-3xl flex-col items-center gap-3 rounded-md bg-card px-4 py-6 text-center">
          <p className="text-lg font-bold">End of the free preview</p>
          {more && (
            <p className="text-base text-muted-foreground">
              The full file has {pages(file.total!)}.
            </p>
          )}
          <a href="#buy" className={buttonVariants({ size: "lg" })}>
            {cta}
          </a>
        </div>
      </div>
    </div>
  )
}

function PreviewPage({ src, page }: { src: string; page: number }) {
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)
  // Until the image arrives, an A4 sheet holds its place so pages load only when reached.
  const [loaded, setLoaded] = useState(false)

  return (
    <div
      className="flex w-full max-w-3xl shrink-0 items-center justify-center bg-white shadow-sm"
      style={loaded ? undefined : { aspectRatio: "1 / 1.414" }}
    >
      {failed ? (
        <div className="flex flex-col items-center gap-2 p-4 text-center text-neutral-700">
          <p>Page {page} could not be loaded.</p>
          <Button
            variant="outline"
            onClick={() => {
              setFailed(false)
              setAttempt((n) => n + 1)
            }}
          >
            Try again
          </Button>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={attempt ? `${src}?try=${attempt}` : src}
          alt={`Page ${page}`}
          loading="lazy"
          draggable={false}
          className={loaded ? "w-full" : "size-full text-neutral-700"}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
