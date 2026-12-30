"use client"

import { useCallback, useRef, useState } from "react"
import { buyerNeeds, saveBuyerDetails } from "@/app/checkout/actions"
import { ErrorText, Field, Input, Select } from "@/components/dash"
import { LoginForm } from "@/components/login-form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  INDIAN_STATES,
  nameProblem,
  type BuyerNeeds,
} from "@/lib/buyer-details"

const STATE_OPTIONS = [
  { value: "", label: "Select your state" },
  ...INDIAN_STATES.map((s) => ({ value: s, label: s })),
]

type Step = "sign-in" | BuyerNeeds

async function missingDetails() {
  const missing = await buyerNeeds().catch(() => null)
  return missing && (missing.name || missing.state) ? missing : null
}

// Call `ensure` before a paid checkout and render `dialog`. It resolves true at once when
// the student's name and state are saved, after they add what is missing, or false when
// they close the dialog. A signed-out student (`signedIn` false) signs in there first.
export function useBuyerDetails() {
  const [step, setStep] = useState<Step | null>(null)
  const settle = useRef<((ok: boolean) => void) | null>(null)

  const ensure = useCallback(async ({ signedIn = true } = {}) => {
    const first = signedIn ? await missingDetails() : "sign-in"
    if (!first) return true
    return new Promise<boolean>((resolve) => {
      settle.current = resolve
      setStep(first)
    })
  }, [])

  const finish = (ok: boolean) => {
    settle.current?.(ok)
    settle.current = null
    setStep(null)
  }

  const signedIn = async () => {
    const missing = await missingDetails()
    // The student may have closed the dialog meanwhile.
    if (!settle.current) return
    if (missing) setStep(missing)
    else finish(true)
  }

  return {
    ensure,
    dialog:
      step === "sign-in" ? (
        <SignInDialog onSignedIn={signedIn} onClose={() => finish(false)} />
      ) : (
        step && <BuyerDetailsDialog needs={step} onFinish={finish} />
      ),
  }
}

function SignInDialog({
  onSignedIn,
  onClose,
}: {
  onSignedIn: () => Promise<void>
  onClose: () => void
}) {
  return (
    // A stray tap outside must not lose a code that is on its way.
    <Dialog
      open
      disablePointerDismissal
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="pe-10 text-xl leading-tight font-bold">
            Verify your mobile or email
          </DialogTitle>
          <DialogDescription className="text-base">
            We send you a one-time code. If you are new, this creates your
            account.
          </DialogDescription>
        </DialogHeader>
        <LoginForm onSignedIn={onSignedIn} />
      </DialogContent>
    </Dialog>
  )
}

function BuyerDetailsDialog({
  needs,
  onFinish,
}: {
  needs: BuyerNeeds
  onFinish: (ok: boolean) => void
}) {
  const [name, setName] = useState("")
  const [state, setState] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const problem =
      (needs.name && nameProblem(name)) ||
      (needs.state && !state && "Select your state.") ||
      null
    setError(problem)
    if (problem) return
    setSaving(true)
    const res = await saveBuyerDetails({
      ...(needs.name && { name }),
      ...(needs.state && { state }),
    }).catch(() => ({ error: "Could not save. Please try again." }))
    setSaving(false)
    if (res.error) setError(res.error)
    else onFinish(true)
  }

  const title =
    needs.name && needs.state
      ? "Add your name and state"
      : needs.name
        ? "Add your full name"
        : "Select your state"

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onFinish(false)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl leading-tight font-bold">
            {title}
          </DialogTitle>
          <DialogDescription className="text-base">
            {needs.name && needs.state ? "These go" : "This goes"} on your
            invoice. You only need to do this once.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} noValidate className="flex flex-col gap-5">
          {needs.name && (
            <Field label="Full name">
              <Input
                name="name"
                autoComplete="name"
                autoFocus
                maxLength={100}
                value={name}
                disabled={saving}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
          )}
          {needs.state && (
            <>
              <Field label="State">
                <Select
                  name="state"
                  autoComplete="address-level1"
                  options={STATE_OPTIONS}
                  value={state}
                  disabled={saving}
                  onChange={(e) => setState(e.target.value)}
                />
              </Field>
              <Field label="Country">
                <Input value="India" readOnly tabIndex={-1} />
              </Field>
            </>
          )}
          <ErrorText>{error}</ErrorText>
          <Button
            type="submit"
            size="lg"
            className="h-12 w-full text-base"
            disabled={saving}
          >
            {saving ? "Saving..." : "Continue to payment"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
