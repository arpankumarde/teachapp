// Teachers type their bio as plain text. This finds the headings, lists and
// paragraphs in it, so a long one can be set as an article. Pure.

export type BioBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }

// A bio up to this long, without a list, is shown whole at the top of the page.
const SHORT_BIO = 600
// The longest opening paragraph that still suits the top of the page.
const LEAD = 360
// An article longer than this is folded, unless little would be hidden.
const FOLD_AFTER = 1800
const FOLD_LEAST = 400

const HEADING = 80

// Symbols are bullets even with no space after them; dashes and stars need one.
const BULLET = /^(?:[•●○▪■◦‣➤►✓✔✅]\uFE0F?\s*|[-–—*·]\s+)(\S.*)$/u
const NUMBERED = /^\d{1,2}[.)]\s+(\S.*)$/

function bioBlocks(bio: string): BioBlock[] {
  const blocks: BioBlock[] = []
  let gap = true
  for (const raw of bio.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) {
      gap = true
      continue
    }
    const last = blocks.at(-1)
    const bullet = line.match(BULLET)
    const item = bullet ?? line.match(NUMBERED)
    if (item) {
      const ordered = !bullet
      if (last?.type === "list" && last.ordered === ordered)
        last.items.push(item[1])
      else blocks.push({ type: "list", ordered, items: [item[1]] })
    } else if (line.endsWith(":") && line.length <= HEADING) {
      blocks.push({ type: "heading", text: line.slice(0, -1).trim() })
    } else if (last?.type === "paragraph" && !gap) {
      last.text += `\n${line}`
    } else {
      blocks.push({ type: "paragraph", text: line })
    }
    gap = false
  }
  // A heading needs something under it.
  return blocks.map((b, i) =>
    b.type === "heading" && (blocks[i + 1]?.type ?? "heading") === "heading"
      ? { type: "paragraph", text: `${b.text}:` }
      : b
  )
}

function lengthOf(block: BioBlock) {
  return block.type === "list" ? block.items.join("").length : block.text.length
}

function total(blocks: BioBlock[]) {
  return blocks.reduce((n, b) => n + lengthOf(b), 0)
}

// `lead` goes beside the store's name, `body` in a section of its own, and
// `folded` behind a "Read more" at the end of it.
export function layoutBio(bio: string | null): {
  lead: string | null
  body: BioBlock[]
  folded: BioBlock[]
} {
  const text = bio?.trim()
  if (!text) return { lead: null, body: [], folded: [] }

  const blocks = bioBlocks(text)
  if (text.length <= SHORT_BIO && blocks.every((b) => b.type === "paragraph"))
    return { lead: text, body: [], folded: [] }

  const first = blocks[0]
  const lead =
    first.type === "paragraph" && first.text.length <= LEAD ? first.text : null
  const rest = lead ? blocks.slice(1) : blocks

  let end = 0
  for (let n = 0; end < rest.length && n < FOLD_AFTER; end++)
    n += lengthOf(rest[end])
  // Never leave a heading as the last thing before the fold.
  if (rest[end - 1]?.type === "heading") end--
  if (total(rest.slice(end)) < FOLD_LEAST) end = rest.length
  return { lead, body: rest.slice(0, end), folded: rest.slice(end) }
}
