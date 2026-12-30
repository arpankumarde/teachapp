"use client"

import { ArrowRight, Mail, Smartphone } from "lucide-react"
import { useActionState, useState } from "react"
import {
  sendOtp,
  verifyOtp,
  type OtpMethod,
  type OtpState,
} from "@/app/actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

const CODE_LENGTH: Record<OtpMethod, number> = { mobile: 4, email: 6 }

type Props = {
  audience?: "student" | "teacher"
} & (
  | { next: string; onSignedIn?: never }
  // Stays on the page, for a sign-in inside a dialog.
  | { next?: never; onSignedIn: () => Promise<void> }
)

function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <Alert variant="destructive">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

// Remounting the inner form is how "Change" goes back to the first step.
export function LoginForm(props: Props) {
  const [attempt, setAttempt] = useState(0)
  return (
    <SignInSteps
      key={attempt}
      {...props}
      onRestart={() => setAttempt((a) => a + 1)}
    />
  )
}

function SignInSteps({
  next,
  onSignedIn,
  audience = "student",
  onRestart,
}: Props & { onRestart: () => void }) {
  const [method, setMethod] = useState<OtpMethod>("mobile")
  const [sent, sendAction, sending] = useActionState<OtpState, FormData>(
    sendOtp,
    { step: "start", method: "mobile" }
  )
  const [verified, verifyAction, verifying] = useActionState<
    OtpState,
    FormData
  >(
    onSignedIn
      ? async (state, form) => {
          const result = await verifyOtp(state, form)
          if (result.step === "done") await onSignedIn()
          return result
        }
      : verifyOtp,
    { step: "otp", method: "mobile" }
  )
  const [otp, setOtp] = useState("")

  if (sent.step === "otp") {
    const length = CODE_LENGTH[sent.method]
    return (
      <form action={verifyAction}>
        <FieldGroup>
          <input type="hidden" name="method" value={sent.method} />
          <input type="hidden" name="identifier" value={sent.identifier} />
          {onSignedIn ? (
            <input type="hidden" name="stay" value="1" />
          ) : (
            <input type="hidden" name="next" value={next} />
          )}
          <input type="hidden" name="audience" value={audience} />
          <input type="hidden" name="otp" value={otp} />
          <Field>
            <FieldLabel htmlFor="otp">Verification code</FieldLabel>
            <InputOTP
              id="otp"
              maxLength={length}
              value={otp}
              onChange={setOtp}
              autoFocus
            >
              <InputOTPGroup>
                {Array.from({ length }, (_, i) => (
                  <InputOTPSlot key={i} index={i} className="size-12 text-lg" />
                ))}
              </InputOTPGroup>
            </InputOTP>
            <FieldDescription>
              Sent to {sent.identifier}.{" "}
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto p-0"
                onClick={onRestart}
              >
                Change
              </Button>
            </FieldDescription>
          </Field>
          <FormError message={verified.error} />
          <Button
            type="submit"
            size="lg"
            className="h-12 text-base"
            disabled={verifying || otp.length !== length}
          >
            {verifying ? "Checking..." : onSignedIn ? "Continue" : "Sign in"}
          </Button>
        </FieldGroup>
      </form>
    )
  }

  return (
    <form action={sendAction}>
      <FieldGroup>
        <Tabs value={method} onValueChange={(v) => setMethod(v as OtpMethod)}>
          <TabsList className="w-full group-data-horizontal/tabs:h-11">
            <TabsTrigger value="mobile">
              <Smartphone aria-hidden />
              Mobile
            </TabsTrigger>
            <TabsTrigger value="email">
              <Mail aria-hidden />
              Email
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <input type="hidden" name="method" value={method} />
        <Field>
          <FieldLabel htmlFor="identifier">
            {method === "mobile" ? "Mobile number" : "Email address"}
          </FieldLabel>
          <div className="relative">
            {method === "mobile" && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 start-0 flex w-12 items-center justify-end text-lg text-muted-foreground"
              >
                +91
              </span>
            )}
            <Input
              key={method}
              id="identifier"
              className={cn(
                "h-12 px-3.5 text-lg md:text-lg",
                method === "mobile" && "ps-14"
              )}
              name="identifier"
              type={method === "mobile" ? "tel" : "email"}
              inputMode={method === "mobile" ? "numeric" : "email"}
              autoComplete={method === "mobile" ? "tel-national" : "email"}
              placeholder={
                method === "mobile" ? "10 digit number" : "you@example.com"
              }
              maxLength={method === "mobile" ? 10 : undefined}
              defaultValue={sent.method === method ? sent.identifier : ""}
            />
          </div>
        </Field>
        <FormError message={sent.error} />
        <Button
          type="submit"
          size="lg"
          className="h-12 text-base"
          disabled={sending}
        >
          {sending ? "Sending..." : "Send code"}
          {!sending && <ArrowRight aria-hidden />}
        </Button>
      </FieldGroup>
    </form>
  )
}
