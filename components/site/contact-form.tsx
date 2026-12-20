"use client"

import { useActionState } from "react"
import { sendMessage, type MessageState } from "@/app/contact/actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

const INPUT = "h-12 px-3.5 text-base md:text-base"

export function ContactForm({
  storeName,
  name,
  email,
}: {
  storeName: string
  name: string
  email: string
}) {
  const [state, action, sending] = useActionState<MessageState, FormData>(
    sendMessage,
    { status: "idle" }
  )

  if (state.status === "sent")
    return (
      <div role="status" className="rounded-lg border p-5">
        <p className="text-lg font-semibold">Your message is sent.</p>
        <p className="mt-1">{storeName} will reply to you by email.</p>
      </div>
    )

  const values = state.values ?? { name, email, phone: "", message: "" }
  return (
    <form action={action}>
      <FieldGroup>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="contact-name">Your name</FieldLabel>
            <Input
              id="contact-name"
              name="name"
              className={INPUT}
              autoComplete="name"
              maxLength={100}
              required
              defaultValue={values.name}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="contact-email">Email</FieldLabel>
            <Input
              id="contact-email"
              name="email"
              type="email"
              className={INPUT}
              autoComplete="email"
              maxLength={254}
              required
              defaultValue={values.email}
            />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="contact-phone">Phone (optional)</FieldLabel>
          <Input
            id="contact-phone"
            name="phone"
            type="tel"
            className={INPUT}
            autoComplete="tel"
            maxLength={20}
            defaultValue={values.phone}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="contact-message">Message</FieldLabel>
          <Textarea
            id="contact-message"
            name="message"
            className="min-h-36 px-3.5 py-3 text-base md:text-base"
            minLength={10}
            maxLength={3000}
            required
            defaultValue={values.message}
          />
        </Field>
        <div className="hidden" aria-hidden>
          <label htmlFor="contact-company">Leave this empty</label>
          <input
            id="contact-company"
            name="company"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
        {state.error && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        <Button
          type="submit"
          size="lg"
          className="h-12 w-full text-base sm:w-fit sm:px-8"
          disabled={sending}
        >
          {sending ? "Sending..." : "Send message"}
        </Button>
      </FieldGroup>
    </form>
  )
}
