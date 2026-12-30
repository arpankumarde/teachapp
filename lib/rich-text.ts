const ALLOWED = new Set([
  "p",
  "br",
  "h1",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "blockquote",
])

// The column widths the editor writes are dropped.
const TABLE_TAGS = new Set(["table", "thead", "tbody", "tr", "th", "td"])

const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g

function escapeText(text: string) {
  return text.replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

// Server-safe: keeps only basic text tags with no attributes, and tables with the
// cells' spans, and escapes everything else, so the result can go straight into dangerouslySetInnerHTML.
export function richText(input: string): string {
  const source = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, "")

  if (!/<[a-z][\s\S]*>/i.test(source))
    return escapeText(source).replace(/\r?\n/g, "<br>")

  let out = ""
  let last = 0
  for (const m of source.matchAll(TAG)) {
    out += escapeText(source.slice(last, m.index))
    const name = m[2].toLowerCase()
    if (ALLOWED.has(name)) out += name === "br" ? "<br>" : `<${m[1]}${name}>`
    else if (TABLE_TAGS.has(name)) out += tableTag(m[1], name, m[3])
    last = m.index + m[0].length
  }
  return scrollTables(out + escapeText(source.slice(last)))
}

export function plainText(input: string) {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

const ARTICLE_TAG =
  /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"<]*"|'[^'<]*'|[^'"<>])*)>/g
const UPLOADS = "https://cdn.testkart.in/"

const ENTITIES: Record<string, string> = {
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
  "&amp;": "&",
}

function decode(text: string) {
  return text.replace(/&(?:lt|gt|quot|#39|nbsp|amp);/g, (e) => ENTITIES[e])
}

function attribute(attributes: string, name: string) {
  const match = attributes.match(
    new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i")
  )
  return match ? decode(match[1] ?? match[2]).trim() : ""
}

function escapeAttribute(value: string) {
  return escapeText(value.replace(/&/g, "&amp;")).replace(/"/g, "&quot;")
}

// A table tag, keeping only how many columns or rows a cell covers.
function tableTag(closing: string, name: string, attributes: string) {
  let spans = ""
  if (!closing && (name === "td" || name === "th")) {
    for (const span of ["colspan", "rowspan"]) {
      const value = attribute(attributes, span)
      if (/^([2-9]|[1-9]\d)$/.test(value)) spans += ` ${span}="${value}"`
    }
  }
  return `<${closing}${name}${spans}>`
}

// The opening tag to print, or nothing when the address is not one a post may use.
function articleTag(name: string, attributes: string) {
  if (name === "a") {
    const href = attribute(attributes, "href")
    return /^(https?:\/\/|mailto:)/i.test(href)
      ? `<a href="${escapeAttribute(href)}" rel="noopener">`
      : ""
  }
  const src = attribute(attributes, "src")
  return src.startsWith(UPLOADS)
    ? `<img src="${escapeAttribute(src)}" alt="${escapeAttribute(attribute(attributes, "alt"))}" loading="lazy">`
    : ""
}

// richText for blog posts and events: also keeps links and images uploaded through Testkart.
export function articleHtml(source: string): string {
  let out = ""
  let last = 0
  for (const m of source.matchAll(ARTICLE_TAG)) {
    out += escapeText(source.slice(last, m.index))
    const name = m[2].toLowerCase()
    if (ALLOWED.has(name)) out += name === "br" ? "<br>" : `<${m[1]}${name}>`
    else if (TABLE_TAGS.has(name)) out += tableTag(m[1], name, m[3])
    else if (name === "a" && m[1]) out += "</a>"
    else if ((name === "a" || name === "img") && !m[1])
      out += articleTag(name, m[3])
    last = m.index + m[0].length
  }
  return out + escapeText(source.slice(last))
}

export type Section = { id: string; text: string }

const MIN_SECTIONS = 3

// Gives the main headings of an articleHtml result an id, for a list of contents. A post with too few
// of them has no sections.
export function withSections(html: string): {
  html: string
  sections: Section[]
} {
  for (const tag of ["h2", "h3"]) {
    const sections: Section[] = []
    const marked = html.replace(
      new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "g"),
      (whole, inner: string) => {
        const text = textStart(inner, Infinity)
        if (!text) return whole
        const id = `section-${sections.length + 1}`
        sections.push({ id, text })
        return `<${tag} id="${id}">${inner}</${tag}>`
      }
    )
    if (sections.length >= MIN_SECTIONS) return { html: marked, sections }
  }
  return { html, sections: [] }
}

// A shorter name for a section of a post: without the words it starts with in common with the title,
// so "SSC CGL 2026 Age Limit" is "Age Limit" in a post named "SSC CGL 2026".
export function sectionLabel(text: string, title: string) {
  const words = text.split(" ")
  const known = title.toLowerCase().split(" ")
  const from = words.findIndex((w, n) => w.toLowerCase() !== known[n])
  const rest = words.slice(Math.max(from, 0)).join(" ")
  // What is left has to read as a name of its own.
  return /^[\p{Lu}\p{Lo}]/u.test(rest) ? rest : text
}

// Lets a wide table scroll on its own instead of the page.
export function scrollTables(html: string) {
  return html
    .replace(/<table>/g, '<div class="table-scroll"><table>')
    .replace(/<\/table>/g, "</table></div>")
}

const WORDS_PER_MINUTE = 200

export function readingMinutes(html: string) {
  const words = textStart(html, Infinity).split(" ").length
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

// The first words of a text, for summaries. Takes text cut off inside a tag.
export function textStart(html: string, length: number) {
  const text = decode(
    html
      .replace(/<[^>]*$/, "")
      .replace(/<(?:br|\/(?:p|h[1-4]|li|blockquote|th|td))\b[^>]*>/gi, " ")
      .replace(/<[^>]*>/g, "")
  )
    .replace(/\s+/g, " ")
    .trim()
  if (text.length <= length) return text
  const cut = text.slice(0, length)
  return `${cut.slice(0, cut.lastIndexOf(" ") > length / 2 ? cut.lastIndexOf(" ") : length)}...`
}
