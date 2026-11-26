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

const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g

function escapeText(text: string) {
  return text.replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

// Server-safe: keeps only basic text tags with no attributes and escapes
// everything else, so the result can go straight into dangerouslySetInnerHTML.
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
    last = m.index + m[0].length
  }
  return out + escapeText(source.slice(last))
}

export function plainText(input: string) {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}
