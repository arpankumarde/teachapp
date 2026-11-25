const BLOCKED_TAGS =
  "script,iframe,frame,frameset,object,embed,applet,link,meta,base,style,form"

// Strips script-capable markup from question and lesson HTML before it goes
// into dangerouslySetInnerHTML. DOMParser documents never run scripts.
export function sanitizeHtml(html: string | null | undefined): string {
  if (!html || typeof window === "undefined") return ""
  const doc = new DOMParser().parseFromString(html, "text/html")
  doc.body.querySelectorAll(BLOCKED_TAGS).forEach((el) => el.remove())
  doc.body.querySelectorAll("*").forEach((el) => {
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
  return doc.body.innerHTML
}

// Plain-text content keeps its line breaks.
export function toSafeHtml(text: string | null | undefined): string {
  if (!text) return ""
  if (/<[a-z][\s\S]*>/i.test(text)) return sanitizeHtml(text)
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
  return escaped.replace(/\n/g, "<br>")
}

export function stripTags(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}
