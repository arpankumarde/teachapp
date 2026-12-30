import { textStart } from "./rich-text"

// Text pasted into the Testkart editor can lose its tables and lists: every cell and every list item
// arrives as a paragraph of its own. This puts them back, for the output of articleHtml. The columns
// have to be worked out from the cells, so anything that could be read in two ways stays as it is: a
// table with its cells in the wrong place is worse than none. Testkart's helpers/restorePastedText
// follows the same rules in the editor; change both together.

type Cell = { html: string; text: string }

const MAX_CELL = 90
const MAX_COLUMNS = 8

const PARAGRAPHS = /(?:<p>(?:(?!<\/?p>)[\s\S])*<\/p>\s*){2,}/g
const PARAGRAPH = /<p>((?:(?!<\/?p>)[\s\S])*)<\/p>/g
const BULLET = /^(?:\s|&nbsp;)*[·•▪](?:\s|&nbsp;)*/
// The number a line starts with, and the same in its HTML, after any tags it is inside.
const NUMBER = /^(\d{1,2})[.)](?!\d)\s*\S/
const NUMBER_HTML = /^((?:<[a-z][^>]*>|\s|&nbsp;)*)\d{1,2}[.)](?:\s|&nbsp;)*/
// An amount, a date, a count: what stands under a heading and is never one.
const VALUE = /^[₹$]?\s*[\d¼½¾⅓⅔]/
const TOTAL = /^(grand )?total\b/i
// How the first heading of a table of names and texts starts.
const FIRST_HEADING =
  /^(particulars?|category|post|event|important links?|subject|paper|stage|activity|document|exam)\b/i

function isCell({ html, text }: Cell) {
  if (/<(br|img)\b/.test(html) || BULLET.test(html)) return false
  if (text.length > MAX_CELL || /[:!?]$/.test(text)) return false
  // "Advertisement No." is a cell; a sentence is not.
  return !(text.endsWith(".") && text.split(" ").length > 4)
}

function rowsOf(cells: Cell[], columns: number) {
  return Array.from({ length: cells.length / columns }, (_, n) =>
    cells.slice(n * columns, (n + 1) * columns)
  )
}

// Whether the cells make sense in this many columns.
function fits(cells: Cell[], columns: number) {
  if (cells.length % columns || cells.length / columns < 3) return false
  const [head, ...body] = rowsOf(cells, columns)
  if (head.some((c) => !c.text || VALUE.test(c.text))) return false
  if (new Set(head.map((c) => c.text)).size < columns) return false
  if (body.some(([name]) => !name.text || VALUE.test(name.text))) return false

  const rest = head.slice(1).map((_, n) =>
    body
      .filter(([name]) => !TOTAL.test(name.text))
      .map((row) => row[n + 1].text)
      .filter(Boolean)
  )
  if (columns === 2)
    return (
      FIRST_HEADING.test(head[0].text) || rest[0].some((t) => VALUE.test(t))
    )
  // More columns need each one to hold a single kind of thing, and one of them to show it.
  const alike = rest.every(
    (column) => new Set(column.map((t) => VALUE.test(t))).size === 1
  )
  return (
    alike &&
    rest.some(
      (c) => VALUE.test(c[0]) || (c.length > 1 && new Set(c).size === 1)
    )
  )
}

function columnsOf(cells: Cell[]) {
  const [first, second] = cells
  if (/^particulars?$/i.test(first.text) && /^details?$/i.test(second.text))
    return cells.length % 2 ? null : 2
  const found: number[] = []
  for (let n = 2; n <= MAX_COLUMNS; n++) if (fits(cells, n)) found.push(n)
  return found.length === 1 ? found[0] : null
}

function table(cells: Cell[]) {
  const columns = cells.length < 6 ? null : columnsOf(cells)
  if (!columns) return null
  const [head, ...body] = rowsOf(cells, columns)
  const row = (tag: string, own: Cell[]) =>
    `<tr>${own.map((c) => `<${tag}>${c.html}</${tag}>`).join("")}</tr>`
  return `<table><thead>${row("th", head)}</thead><tbody>${body
    .map((own) => row("td", own))
    .join("")}</tbody></table>`
}

// How many paragraphs from this one on are numbered 1, 2, 3 and so on.
function numberedFrom(paragraphs: Cell[], start: number) {
  let count = 0
  for (const { html, text } of paragraphs.slice(start)) {
    if (Number(text.match(NUMBER)?.[1]) !== count + 1) break
    if (!NUMBER_HTML.test(html)) break
    count++
  }
  return count
}

function list(tag: "ul" | "ol", items: string[]) {
  return `<${tag}>${items.map((item) => `<li>${item}</li>`).join("")}</${tag}>`
}

function restore(paragraphs: Cell[]) {
  let out = ""
  let run: Cell[] = []
  let bullets: string[] = []
  const flush = () => {
    out += table(run) ?? run.map((c) => `<p>${c.html}</p>`).join("")
    if (bullets.length) out += list("ul", bullets)
    run = []
    bullets = []
  }
  for (let n = 0; n < paragraphs.length; n++) {
    const p = paragraphs[n]
    const numbered = numberedFrom(paragraphs, n)
    if (numbered > 1) {
      flush()
      const items = paragraphs.slice(n, n + numbered)
      out += list(
        "ol",
        items.map((item) => item.html.replace(NUMBER_HTML, "$1"))
      )
      n += numbered - 1
      continue
    }
    if (BULLET.test(p.html)) {
      if (run.length) flush()
      bullets.push(p.html.replace(BULLET, ""))
      continue
    }
    if (bullets.length) flush()
    if (isCell(p)) {
      run.push(p)
      continue
    }
    flush()
    out += `<p>${p.html}</p>`
  }
  flush()
  return out
}

export function restorePasted(html: string) {
  return html.replace(PARAGRAPHS, (block) =>
    restore(
      [...block.matchAll(PARAGRAPH)].map(([, inner]) => ({
        html: inner,
        text: textStart(inner, Infinity),
      }))
    )
  )
}
