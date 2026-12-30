"use client"

import { ChevronDown, FileText } from "lucide-react"
import { Fragment, useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import type { ContentRow, NotesFile } from "@/lib/details"
import { cn } from "@/lib/utils"

function pages(n: number) {
  return `${n.toLocaleString("en-IN")} ${n === 1 ? "page" : "pages"}`
}

const ROW = "flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4"

// Everything in a set of study notes. A file with free pages opens in place to show them, as images:
// the PDF itself never reaches the browser.
export function NotesFiles({
  productId,
  rows,
  cta,
}: {
  productId: number
  rows: ContentRow[]
  cta: string
}) {
  const readable = rows.filter((r) => r.file?.free).length
  return (
    <>
      {readable > 0 && (
        <p className="mt-2 text-base text-muted-foreground">
          {rows.length > 1
            ? "Open a file to read its free pages here."
            : "Open the file to read its free pages here."}
        </p>
      )}
      <ul className="mt-4 divide-y overflow-hidden rounded-lg border bg-card">
        {rows.map((row, i) => (
          <Fragment key={i}>
            {row.section && row.section !== rows[i - 1]?.section && (
              <li className="bg-muted px-3 py-2.5 text-[0.9375rem] leading-snug font-semibold wrap-anywhere sm:px-4">
                {row.section}
              </li>
            )}
            <li>
              {row.file?.free ? (
                <OpenRow
                  productId={productId}
                  title={row.title}
                  meta={row.meta}
                  file={row.file}
                  cta={cta}
                />
              ) : (
                <div className={ROW}>
                  <Cover />
                  <Name title={row.title} meta={row.meta} />
                </div>
              )}
            </li>
          </Fragment>
        ))}
      </ul>
    </>
  )
}

function Name({
  title,
  meta,
  free = 0,
}: {
  title: string
  meta: string[]
  free?: number
}) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-[1.0625rem] leading-snug font-semibold wrap-anywhere">
        {title}
      </span>
      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
        {meta.length > 0 && <span>{meta.join(", ")}</span>}
        {free > 0 && (
          <span className="rounded-md bg-paper-free px-2 py-0.5 font-semibold text-paper-free-ink">
            {pages(free)} free
          </span>
        )}
      </span>
    </span>
  )
}

function OpenRow({
  productId,
  title,
  meta,
  file,
  cta,
}: {
  productId: number
  title: string
  meta: string[]
  file: NotesFile
  cta: string
}) {
  // Stays true after closing, so opening it again returns to the same page.
  const [opened, setOpened] = useState(false)
  const src = `/api/notes-preview/${productId}/${file.id}`

  return (
    <details
      className="group/file"
      onToggle={(e) => e.currentTarget.open && setOpened(true)}
    >
      <summary
        className={cn(
          ROW,
          "cursor-pointer list-none outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset [&::-webkit-details-marker]:hidden"
        )}
      >
        <Cover src={`${src}/1`} />
        <Name title={title} meta={meta} free={file.free} />
        <span className="flex shrink-0 items-center gap-1 text-[0.9375rem] font-semibold text-primary">
          <span className="group-open/file:hidden">Read</span>
          <span className="hidden group-open/file:inline">Close</span>
          <ChevronDown
            className="size-4 transition-transform group-open/file:rotate-180 motion-reduce:transition-none"
            aria-hidden
          />
        </span>
      </summary>
      {opened && (
        <div
          role="region"
          aria-label={`Free preview of ${title}`}
          tabIndex={0}
          className="flex max-h-[75vh] flex-col items-center gap-3 overflow-y-auto border-t bg-muted p-3 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset"
          onContextMenu={(e) => e.preventDefault()}
        >
          {Array.from({ length: file.free }, (_, i) => (
            <PreviewPage key={i} src={`${src}/${i + 1}`} page={i + 1} />
          ))}
          <div className="flex w-full max-w-3xl flex-col items-center gap-3 rounded-md bg-card px-4 py-6 text-center">
            <p className="text-lg font-bold">End of the free preview</p>
            {file.total !== null && file.total > file.free && (
              <p className="text-base text-muted-foreground">
                The full file has {pages(file.total)}.
              </p>
            )}
            <a href="#buy" className={buttonVariants({ size: "lg" })}>
              {cta}
            </a>
          </div>
        </div>
      )}
    </details>
  )
}

// The first page in small. The icon shows until it arrives, and for a file with no free pages.
function Cover({ src }: { src?: string }) {
  return (
    <span
      className="relative flex aspect-[1/1.414] w-11 shrink-0 items-center justify-center overflow-hidden rounded-sm border bg-muted shadow-sm sm:w-12"
      onContextMenu={(e) => e.preventDefault()}
    >
      <FileText className="size-5 text-muted-foreground" aria-hidden />
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          draggable={false}
          className="absolute inset-0 size-full object-cover object-top"
        />
      )}
    </span>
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
