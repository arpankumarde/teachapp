"use client"

import { useActionState } from "react"
import {
  registerForEvent,
  type RegisterState,
  type RegisterValues,
} from "@/app/events/actions"
import { RequiredMark } from "@/components/site/required-mark"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

const INPUT = "h-12 px-3.5 text-base md:text-base"

export function EventForm({
  slug,
  storeName,
  known,
}: {
  slug: string
  storeName: string
  // What the student's account already says.
  known: RegisterValues
}) {
  const [state, action, sending] = useActionState<RegisterState, FormData>(
    registerForEvent.bind(null, slug),
    {}
  )
  const values = state.values ?? known

  return (
    <form action={action} aria-labelledby="register-heading">
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="event-name">
            <span>
              Full name
              <RequiredMark />
            </span>
          </FieldLabel>
          <Input
            id="event-name"
            name="name"
            className={INPUT}
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
            defaultValue={values.name}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="event-email">
            <span>
              Email
              <RequiredMark />
            </span>
          </FieldLabel>
          <Input
            id="event-email"
            name="email"
            type="email"
            className={INPUT}
            autoComplete="email"
            maxLength={254}
            required
            defaultValue={values.email}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="event-phone">
            <span>
              Mobile number
              <RequiredMark />
            </span>
          </FieldLabel>
          <Input
            id="event-phone"
            name="phone"
            type="tel"
            className={INPUT}
            autoComplete="tel"
            maxLength={20}
            required
            defaultValue={values.phone}
          />
        </Field>
        {state.error && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        <Button
          type="submit"
          size="lg"
          className="h-12 w-full text-base"
          disabled={sending}
        >
          {sending ? "Registering..." : "Register"}
        </Button>
        <p className="text-sm text-muted-foreground">
          {storeName} will see these details.
        </p>
      </FieldGroup>
    </form>
  )
}
