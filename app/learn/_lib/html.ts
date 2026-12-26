import { renderMath, textNodes } from "./math"

const BLOCKED_TAGS =
  "script,iframe,frame,frameset,object,embed,applet,link,meta,base,style,form"

const BLOCK_TAG =
  /<\/?(?:blockquote|br|div|dl|figure|h[1-6]|hr|li|ol|p|pre|section|table|td|th|tr|ul)(?=[\s/>])/i

// Strips script-capable markup from question and lesson HTML before it goes
// into dangerouslySetInnerHTML. DOMParser documents never run scripts.
function sanitize(body: HTMLElement) {
  body.querySelectorAll(BLOCKED_TAGS).forEach((el) => el.remove())
  body.querySelectorAll("*").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      const value = attr.value.replace(/[\s\u0000-\u001f]/g, "").toLowerCase()
      if (
        name.startsWith("on") ||
        name === "srcdoc" ||
        name === "formaction" ||
        value.startsWith("javascript:") ||
        value.startsWith("vbscript:") ||
        (value.startsWith("data:") && !value.startsWith("data:image/"))
      ) {
        el.removeAttribute(attr.name)
      }
    }
  })
}

// Text without blocks of its own keeps its line breaks.
function keepLines(body: HTMLElement) {
  for (const node of textNodes(body)) {
    if (!node.data.includes("\n") || node.parentElement?.closest(".katex"))
      continue
    const parts = node.data.split(/\r?\n/)
    node.replaceWith(
      ...parts.flatMap((part, i) =>
        i ? [body.ownerDocument.createElement("br"), part] : [part]
      )
    )
  }
}

// Sanitised HTML with its formulas drawn. Needs a browser, so it is empty on the server.
export function toSafeHtml(text: string | null | undefined): string {
  if (!text || typeof window === "undefined") return ""
  const { body } = new DOMParser().parseFromString("", "text/html")
  if (/<[a-z][\s\S]*>/i.test(text)) {
    body.innerHTML = text.trim()
    sanitize(body)
  } else {
    body.textContent = text
  }
  renderMath(body)
  if (!BLOCK_TAG.test(text)) keepLines(body)
  return body.innerHTML
}

const FORMULA = /data-type="(?:inline-math|block-math|mathematics)"|\$|\\[([]/

export function hasFormula(html: string) {
  return FORMULA.test(html)
}

export function stripTags(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}
