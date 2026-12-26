// The sum typed into the exam calculator: a small parser, so no typed text is ever run as code.

export type AngleUnit = "deg" | "rad"

const FUNCTIONS = ["sin", "cos", "tan", "log", "ln", "sqrt"] as const
type Fn = (typeof FUNCTIONS)[number]

function factorial(n: number) {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error("Not possible")
  let out = 1
  for (let i = 2; i <= n; i++) out *= i
  return out
}

function apply(fn: Fn, x: number, unit: AngleUnit) {
  const angle = unit === "deg" ? (x * Math.PI) / 180 : x
  switch (fn) {
    case "sin":
      return Math.sin(angle)
    case "cos":
      return Math.cos(angle)
    case "tan":
      // A right angle has no tangent; floating point would give a huge number.
      if (Math.abs(Math.cos(angle)) < 1e-12) throw new Error("Not possible")
      return Math.tan(angle)
    case "log":
      return Math.log10(x)
    case "ln":
      return Math.log(x)
    case "sqrt":
      return Math.sqrt(x)
  }
}

// Lowest to highest: + -, x / and side by side (2pi), sign, ^ (right first), ! and %.
export function calculate(text: string, unit: AngleUnit): number {
  const src = text
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[×*]/g, "*")
    .replace(/÷/g, "/")
    .replace(/[−–]/g, "-")
    .replace(/√/g, "sqrt")
    .replace(/π/g, "pi")
  let at = 0
  const take = (s: string) => {
    if (!src.startsWith(s, at)) return false
    at += s.length
    return true
  }

  // A number straight after a bracket or a name, as in (2)3. After a digit it is a slip.
  const besides = () =>
    /^[\d.]/.test(src.slice(at)) && !/[\d.]/.test(src[at - 1])

  function sum(): number {
    let value = product()
    for (;;) {
      if (take("+")) value += product()
      else if (take("-")) value -= product()
      else return value
    }
  }
  function product(): number {
    let value = signed()
    for (;;) {
      if (take("*")) value *= signed()
      else if (take("/")) {
        const by = signed()
        if (by === 0) throw new Error("Cannot divide by zero")
        value /= by
      } else if (/^[a-z(]/.test(src.slice(at)) || besides()) value *= power()
      else return value
    }
  }
  function signed(): number {
    if (take("-")) return -signed()
    if (take("+")) return signed()
    return power()
  }
  function power(): number {
    const base = after()
    return take("^") ? base ** signed() : base
  }
  function after(): number {
    let value = atom()
    for (;;) {
      if (take("!")) value = factorial(value)
      else if (take("%")) value /= 100
      else return value
    }
  }
  function atom(): number {
    const number = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(src.slice(at))
    if (number) {
      at += number[0].length
      return Number(number[0])
    }
    const fn = FUNCTIONS.find((f) => take(f))
    if (fn) return apply(fn, take("(") ? inside() : after(), unit)
    if (take("pi")) return Math.PI
    if (take("e")) return Math.E
    if (take("(")) return inside()
    throw new Error("Check the sum")
  }
  // The last brackets may be left open.
  function inside(): number {
    const value = sum()
    if (!take(")") && at < src.length) throw new Error("Check the sum")
    return value
  }

  const value = sum()
  if (at < src.length) throw new Error("Check the sum")
  if (!Number.isFinite(value)) throw new Error("Not possible")
  return value
}

export function showNumber(value: number) {
  return String(Number(value.toPrecision(12)))
}
