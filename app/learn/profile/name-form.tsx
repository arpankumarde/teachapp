"use client"

import { useActionState } from "react"
import { Button, ErrorText, Field, Input } from "@/components/dash"
import { saveName, type NameState } from "./actions"

export function NameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<NameState, FormData>(
    saveName,
    {}
  )
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Name" hint="Shown on leaderboards and to your teacher.">
        <Input
          key={name}
          name="name"
          defaultValue={name}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
        />
      </Field>
      <ErrorText>{state.error}</ErrorText>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
        {state.saved && !pending && (
          <p role="status" className="text-sm font-medium text-primary">
            Name saved
          </p>
        )}
      </div>
    </form>
  )
}
