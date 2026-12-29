"use client"

import { CircleCheck } from "lucide-react"
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react"
import { submitForm, type FormState } from "@/app/forms/actions"
import { RequiredMark } from "@/components/site/required-mark"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { FormField } from "@/lib/forms"
import { rupees } from "@/lib/product"

const INPUT = "h-12 px-3.5 text-base md:text-base"

const INPUT_TYPE: Partial<Record<FormField["kind"], string>> = {
  email: "email",
  phone: "tel",
  number: "number",
  date: "date",
}

const AUTO_COMPLETE: Partial<Record<FormField["kind"], string>> = {
  email: "email",
  phone: "tel",
}

function Label({ field }: { field: FormField }) {
  return (
    <span className="wrap-anywhere">
      {field.label}
      {field.required && <RequiredMark />}
    </span>
  )
}

function Question({ field, known }: { field: FormField; known?: string }) {
  const id = `field-${field.id}`
  if (field.kind === "radio" || field.kind === "multi") {
    const many = field.kind === "multi"
    return (
      <FieldSet className="gap-0">
        <FieldLegend variant="label">
          <Label field={field} />
        </FieldLegend>
        <div className="flex flex-col gap-2">
          {field.options.map((option) => (
            <label
              key={option}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-input bg-background px-3.5 py-2.5 text-base has-checked:border-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/30"
            >
              <input
                type={many ? "checkbox" : "radio"}
                name={`${many ? "many" : "one"}:${field.id}`}
                value={option}
                required={!many && field.required}
                className="size-4.5 shrink-0 accent-primary outline-none"
              />
              <span className="min-w-0 wrap-anywhere">{option}</span>
            </label>
          ))}
        </div>
      </FieldSet>
    )
  }
  const shared = {
    id,
    name: `one:${field.id}`,
    required: field.required,
    defaultValue: known ?? "",
  }
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        <Label field={field} />
      </FieldLabel>
      {field.kind === "select" ? (
        <select
          {...shared}
          className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
        >
          <option value="">Choose an option</option>
          {field.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : field.kind === "long" ? (
        <Textarea
          {...shared}
          className="min-h-32 px-3.5 py-3 text-base md:text-base"
          maxLength={3000}
        />
      ) : (
        <Input
          {...shared}
          type={INPUT_TYPE[field.kind] ?? "text"}
          step={field.kind === "number" ? "any" : undefined}
          autoComplete={AUTO_COMPLETE[field.kind]}
          className={INPUT}
          maxLength={300}
        />
      )}
    </Field>
  )
}

export function StoreFormFields({
  id,
  version,
  requestKey,
  fields,
  amount,
  known,
  storeName,
}: {
  id: string
  version: number
  requestKey: string
  fields: FormField[]
  amount: number
  // Answers the student's account already has, by question.
  known: Record<string, string>
  storeName: string
}) {
  const [key] = useState(requestKey)
  const [state, action, sending] = useActionState<FormState, FormData>(
    submitForm.bind(null, { id, version, requestKey: key }),
    { status: "idle" }
  )
  const payForm = useRef<HTMLFormElement>(null)
  // The payment whose page the student came back from.
  const [left, setLeft] = useState<FormState | null>(null)

  useEffect(() => {
    if (state.status === "payu") payForm.current?.submit()
  }, [state])

  // Back from the payment page can restore this page as it was, with the button disabled.
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) setLeft(state)
    }
    window.addEventListener("pageshow", restored)
    return () => window.removeEventListener("pageshow", restored)
  }, [state])

  if (state.status === "sent")
    return (
      <div
        role="status"
        className="flex flex-col items-center py-6 text-center"
      >
        <span className="flex size-16 items-center justify-center rounded-2xl bg-paper-notes text-paper-notes-ink">
          <CircleCheck className="size-8" aria-hidden />
        </span>
        <h2 className="mt-5 text-2xl font-bold tracking-[-0.01em]">
          Your answers are sent
        </h2>
        <p className="mt-2 max-w-sm text-base leading-relaxed text-pretty">
          {storeName} has received them.
        </p>
      </div>
    )

  const opening = state.status === "payu" && left !== state
  return (
    <>
      <form
        action={action}
        // Sent by hand, because React empties a form after its action and a refused answer
        // would have to be typed again.
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          startTransition(() => action(data))
        }}
      >
        <FieldGroup className="gap-6">
          {fields.map((field) => (
            <Question key={field.id} field={field} known={known[field.id]} />
          ))}
          <div className="hidden" aria-hidden>
            <label htmlFor="form-website">Leave this empty</label>
            <input
              id="form-website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
          <label className="flex items-start gap-3 text-[0.9375rem] leading-snug">
            <input
              type="checkbox"
              required
              className="mt-0.5 size-4.5 shrink-0 accent-primary"
            />
            <span>
              I agree to share my answers with {storeName}. I have not entered
              passwords, OTPs or bank details.
            </span>
          </label>
          {state.status === "error" && (
            <Alert variant="destructive">
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          <Button
            type="submit"
            size="lg"
            className="h-12 w-full text-base"
            disabled={sending || opening}
          >
            {sending
              ? "Sending..."
              : opening
                ? "Opening payment..."
                : amount > 0
                  ? `Pay ${rupees(amount)}`
                  : "Submit"}
          </Button>
        </FieldGroup>
      </form>
      {state.status === "payu" && (
        <form ref={payForm} method="POST" action={state.url} className="hidden">
          {Object.entries(state.params).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
        </form>
      )}
    </>
  )
}
