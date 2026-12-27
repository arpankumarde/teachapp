import { Check } from "lucide-react"
import type { BioBlock } from "@/lib/bio"
import { cn } from "@/lib/utils"

type Topic = { heading: string | null; blocks: BioBlock[] }
type Run =
  { type: "topics"; topics: Topic[] } | { type: "text"; paragraphs: string[] }

// Text shorter than this stays on one line length instead of two columns.
const COLUMNS_FROM = 320

// Headings and lists become topics, which can sit side by side. Paragraphs that
// belong to no heading, or follow a list, are plain text.
function runsOf(blocks: BioBlock[]): Run[] {
  const runs: Run[] = []
  const addTopic = (topic: Topic) => {
    const run = runs.at(-1)
    if (run?.type === "topics") run.topics.push(topic)
    else runs.push({ type: "topics", topics: [topic] })
  }
  for (const block of blocks) {
    const run = runs.at(-1)
    const topic = run?.type === "topics" ? run.topics.at(-1) : undefined
    const listed = topic?.blocks.at(-1)?.type === "list"
    if (block.type === "heading") addTopic({ heading: block.text, blocks: [] })
    else if (topic && (block.type === "list" || !listed))
      topic.blocks.push(block)
    else if (block.type === "list") addTopic({ heading: null, blocks: [block] })
    else if (run?.type === "text") run.paragraphs.push(block.text)
    else runs.push({ type: "text", paragraphs: [block.text] })
  }
  return runs
}

function List({
  items,
  ordered,
  wide,
}: {
  items: string[]
  ordered: boolean
  wide: boolean
}) {
  const Tag = ordered ? "ol" : "ul"
  return (
    <Tag
      className={cn(
        "grid gap-x-12 gap-y-4 sm:gap-y-5",
        wide && items.length > 1 && "md:grid-cols-2"
      )}
    >
      {items.map((item, n) => (
        <li key={n} className="flex items-start gap-3.5">
          <span
            aria-hidden
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-paper-notes text-sm font-bold text-paper-notes-ink"
          >
            {ordered ? n + 1 : <Check className="size-4" strokeWidth={3} />}
          </span>
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </Tag>
  )
}

function Topics({ topics }: { topics: Topic[] }) {
  const wide = topics.length === 1
  return (
    <div className={cn("grid gap-x-12 gap-y-10", !wide && "md:grid-cols-2")}>
      {topics.map((topic, i) => (
        <div key={i} className="flex min-w-0 flex-col gap-5">
          {topic.heading && (
            <h3 className="text-lg leading-snug font-bold tracking-[-0.01em] sm:text-xl">
              {topic.heading}
            </h3>
          )}
          {topic.blocks.map((block, n) =>
            block.type === "list" ? (
              <List
                key={n}
                items={block.items}
                ordered={block.ordered}
                wide={wide}
              />
            ) : (
              <p key={n} className="max-w-[75ch] whitespace-pre-line">
                {block.text}
              </p>
            )
          )}
        </div>
      ))}
    </div>
  )
}

function Paragraphs({ paragraphs }: { paragraphs: string[] }) {
  const length = paragraphs.join("").length
  const several = paragraphs.length > 1
  return (
    <div
      className={cn(
        "gap-12",
        (several || length >= COLUMNS_FROM) && "md:columns-2"
      )}
    >
      {paragraphs.map((text, i) => (
        <p
          key={i}
          className={cn(
            "whitespace-pre-line not-last:mb-5",
            // A lone long paragraph has to run on into the second column.
            several && "break-inside-avoid"
          )}
        >
          {text}
        </p>
      ))}
    </div>
  )
}

function Runs({ blocks }: { blocks: BioBlock[] }) {
  return (
    <div className="flex flex-col gap-8 [&>*+*]:border-t [&>*+*]:pt-8">
      {runsOf(blocks).map((run, i) => (
        <div key={i}>
          {run.type === "topics" ? (
            <Topics topics={run.topics} />
          ) : (
            <Paragraphs paragraphs={run.paragraphs} />
          )}
        </div>
      ))}
    </div>
  )
}

// A teacher's longer bio: its points in columns on one panel, with the rest of the
// text below them.
export function Bio({
  title,
  body,
  folded,
}: {
  title: string
  body: BioBlock[]
  folded: BioBlock[]
}) {
  return (
    <section aria-labelledby="bio" className="flex flex-col gap-3.5 sm:gap-5">
      <h2
        id="bio"
        className="text-[1.375rem] leading-tight font-bold tracking-[-0.02em] text-balance wrap-anywhere sm:text-[clamp(1.5rem,3vw,2rem)]"
      >
        {title}
      </h2>
      <div className="rounded-3xl border bg-card p-5 text-[0.9375rem] leading-relaxed text-pretty wrap-anywhere sm:p-8 sm:text-base lg:p-10 lg:text-[1.0625rem]">
        <Runs blocks={body} />
        {folded.length > 0 && (
          <details className="group mt-8 border-t pt-8">
            <summary className="inline-flex cursor-pointer list-none rounded-sm font-semibold text-primary outline-none group-open:hidden hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
              Read more
            </summary>
            <Runs blocks={folded} />
          </details>
        )}
      </div>
    </section>
  )
}
