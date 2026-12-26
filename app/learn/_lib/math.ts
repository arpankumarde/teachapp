import katex from "katex"

// Testkart's question editor saves each formula as an empty element with its LaTeX in an
// attribute. The attribute names after data-latex come from older questions.
const NODES =
  '[data-type="inline-math"],[data-type="block-math"],[data-type="mathematics"]'
const SOURCES = [
  "data-katex-content",
  "data-latex",
  "data-math",
  "data-formula",
]

// LaTeX typed as text: $$...$$, \[...\], \(...\) and $...$. A dollar followed by a space, or
// closed before a digit, is a price. Same rules as Testkart's helpers/delimitedLatexToMathNodes.
const TYPED =
  /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<![\\$])\$(?![\s$])((?:\\\$|[^$\n])+?)(?<![\s\\])\$(?!\d)/g

function draw(target: Element, latex: string, block: boolean, strict: boolean) {
  target.innerHTML = katex.renderToString(latex, {
    displayMode: block,
    throwOnError: strict,
    strict: "ignore",
  })
}

export function textNodes(root: Element) {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const found: Text[] = []
  while (walker.nextNode()) found.push(walker.currentNode as Text)
  return found
}

function drawTyped(node: Text) {
  const text = node.data
  const doc = node.ownerDocument
  const parts: (string | Element)[] = []
  let last = 0
  for (const m of text.matchAll(TYPED)) {
    const span = doc.createElement("span")
    span.dataset.type = "inline-math"
    const block = m[1] ?? m[2]
    try {
      draw(span, (block ?? m[3] ?? m[4]).trim(), block !== undefined, true)
    } catch {
      // Not LaTeX after all: it stays as the teacher typed it.
      continue
    }
    parts.push(text.slice(last, m.index), span)
    last = m.index + m[0].length
  }
  if (parts.length) node.replaceWith(...parts, text.slice(last))
}

// A formula alone on its line can be wider than a phone, so that line scrolls sideways.
function letScroll(formula: Element) {
  const line = formula.parentElement
  if (line && line.childElementCount === 1 && !hasText(line, formula))
    line.classList.add("math-line")
}

function hasText(line: Element, formula: Element) {
  return textNodes(line).some((t) => !formula.contains(t) && t.data.trim())
}

// Call this after sanitising. KaTeX escapes what it is given and refuses links and raw HTML.
export function renderMath(root: Element) {
  for (const node of textNodes(root))
    if (!node.parentElement?.closest(`code,pre,${NODES}`)) drawTyped(node)
  root.querySelectorAll(NODES).forEach((el) => {
    const latex = SOURCES.map((s) => el.getAttribute(s)).find((s) => s?.trim())
    if (latex)
      draw(el, latex, el.getAttribute("data-type") === "block-math", false)
    letScroll(el)
  })
}
