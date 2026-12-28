"use client"

import { Calculator as CalculatorIcon, X } from "lucide-react"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { calculate, showNumber, type AngleUnit } from "../_lib/calculator"

// What each key types. A name in the second place is read out instead of the symbol.
const KEYS: [string, string, string?][] = [
  ["sin", "sin("],
  ["cos", "cos("],
  ["tan", "tan("],
  ["log", "log("],
  ["ln", "ln("],
  ["√", "√(", "Square root"],
  ["x²", "^2", "Squared"],
  ["xʸ", "^", "To the power of"],
  ["n!", "!", "Factorial"],
  ["π", "π", "Pi"],
  ["e", "e"],
  ["(", "(", "Open bracket"],
  [")", ")", "Close bracket"],
  ["%", "%", "Percent"],
  ["÷", "÷", "Divide"],
  ["7", "7"],
  ["8", "8"],
  ["9", "9"],
  ["×", "×", "Multiply"],
  ["-", "-", "Minus"],
  ["4", "4"],
  ["5", "5"],
  ["6", "6"],
  ["+", "+", "Plus"],
  ["Ans", "", "Last answer"],
  ["1", "1"],
  ["2", "2"],
  ["3", "3"],
  ["0", "0"],
  [".", ".", "Decimal point"],
]

export function CalculatorButton({
  open,
  onToggle,
  iconOnly,
}: {
  open: boolean
  onToggle: () => void
  iconOnly?: boolean
}) {
  return (
    <Button
      variant="outline"
      size={iconOnly ? "icon-lg" : "sm"}
      aria-label={iconOnly ? "Calculator" : undefined}
      aria-expanded={open}
      onClick={onToggle}
    >
      <CalculatorIcon aria-hidden />
      {!iconOnly && "Calculator"}
    </Button>
  )
}

// Stays mounted while hidden, so the sum is still there when it opens again.
export function CalculatorPanel({
  hidden,
  onClose,
}: {
  hidden: boolean
  onClose: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState("")
  const [unit, setUnit] = useState<AngleUnit>("deg")
  const [answer, setAnswer] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  // The next digit starts a new sum; an operator carries on from the answer.
  const [done, setDone] = useState(false)

  function type(piece: string) {
    if (!piece) return
    const el = input.current
    const from = el?.selectionStart ?? text.length
    const to = el?.selectionEnd ?? text.length
    const fresh = done && !/^[+\-×÷^!%)]/.test(piece)
    const next = fresh ? piece : text.slice(0, from) + piece + text.slice(to)
    const caret = fresh ? piece.length : from + piece.length
    setText(next)
    setDone(false)
    setNote(null)
    requestAnimationFrame(() => el?.setSelectionRange(caret, caret))
  }

  function equals() {
    if (!text.trim()) return
    try {
      const value = showNumber(calculate(text, unit))
      setNote(`${text} =`)
      setText(value)
      setAnswer(value)
      setDone(true)
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Check the sum")
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Calculator"
      hidden={hidden}
      className={cn(
        "fixed right-3 bottom-3 z-40 w-80 max-w-[calc(100vw-1.5rem)] flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground shadow-card-hover",
        hidden ? "hidden" : "flex"
      )}
    >
      <div className="flex items-center gap-2">
        <h2 className="me-auto text-base font-semibold">Calculator</h2>
        <Button
          variant="outline"
          size="sm"
          aria-label={`Angles in ${unit === "deg" ? "degrees" : "radians"}. Change`}
          onClick={() => setUnit((u) => (u === "deg" ? "rad" : "deg"))}
        >
          {unit === "deg" ? "Degrees" : "Radians"}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Close calculator"
          onClick={onClose}
        >
          <X aria-hidden />
        </Button>
      </div>
      <div>
        <p
          role="status"
          className="min-h-5 truncate text-end text-sm text-muted-foreground"
        >
          {note}
        </p>
        <Input
          ref={input}
          value={text}
          inputMode="none"
          autoComplete="off"
          aria-label="Sum"
          className="h-11 text-end text-xl tabular-nums md:text-xl"
          onChange={(e) => {
            setText(e.target.value)
            setDone(false)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "=") {
              e.preventDefault()
              equals()
            } else if (e.key === "Escape") onClose()
          }}
        />
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {KEYS.map(([label, piece, name]) => (
          <Button
            key={label}
            variant={/^[\d.]$/.test(label) ? "secondary" : "outline"}
            className="h-10 px-0 text-base"
            aria-label={name}
            disabled={label === "Ans" && answer === null}
            // Keeps the caret where it is in the sum.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => type(label === "Ans" ? (answer ?? "") : piece)}
          >
            {label}
          </Button>
        ))}
        <Button
          variant="outline"
          className="col-span-2 h-10"
          onClick={() => {
            setText("")
            setNote(null)
            setDone(false)
          }}
        >
          Clear
        </Button>
        <Button
          variant="outline"
          className="h-10 px-0"
          onClick={() => {
            setText((t) => t.replace(/(sin|cos|tan|log|ln|√)\($|.$/, ""))
            setDone(false)
          }}
        >
          Del
        </Button>
        <Button
          className="col-span-2 h-10 text-lg"
          aria-label="Equals"
          onClick={equals}
        >
          =
        </Button>
      </div>
    </div>
  )
}
