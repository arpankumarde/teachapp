"use client"

import { MailCheck } from "lucide-react"
import { useActionState } from "react"
import { sendMessage, type MessageState } from "@/app/contact/actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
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
      <div
        role="status"
        className="my-auto flex flex-col items-center py-6 text-center sm:py-10"
      >
        <span className="flex size-16 items-center justify-center rounded-2xl bg-paper-notes text-paper-notes-ink">
          <MailCheck className="size-8" aria-hidden />
        </span>
        <p className="mt-5 font-heading text-2xl font-bold tracking-[-0.01em]">
          Your message is sent
        </p>
        <p className="mt-2 max-w-sm text-base leading-relaxed text-pretty sm:text-lg">
          {storeName} will reply to you by email.
        </p>
      </div>
    )

  const values = state.values ?? { name, email, phone: "", message: "" }
  return (
    <form action={action} aria-labelledby="contact-heading">
      <h2
        id="contact-heading"
        className="mb-6 text-2xl font-bold tracking-[-0.01em]"
      >
        Send a message
      </h2>
      <FieldGroup>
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
        <div className="grid gap-5 sm:grid-cols-2">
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
              aria-describedby="contact-email-note"
              defaultValue={values.email}
            />
            <FieldDescription id="contact-email-note">
              The reply comes to this address.
            </FieldDescription>
          </Field>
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
        </div>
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
