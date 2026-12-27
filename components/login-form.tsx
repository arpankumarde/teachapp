"use client"

import { ArrowRight, Mail, Smartphone } from "lucide-react"
import Script from "next/script"
import { useActionState, useEffect, useRef, useState } from "react"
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

const SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "0x4AAAAAAEgtWbN2NbjRNEKn"

const TURNSTILE_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

const CODE_LENGTH: Record<OtpMethod, number> = { mobile: 4, email: 6 }

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string
      reset: (id?: string) => void
    }
  }
}

type Props = {
  next: string
  audience?: "student" | "teacher"
  // Off when the server signs sign-in calls (lib/sign.ts): Testkart then skips
  // Turnstile, whose widget does not accept store hosts anyway.
  captcha?: boolean
}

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
    <>
      {props.captcha !== false && <Script src={TURNSTILE_SRC} />}
      <SignInSteps
        key={attempt}
        {...props}
        onRestart={() => setAttempt((a) => a + 1)}
      />
    </>
  )
}

function SignInSteps({
  next,
  audience = "student",
  captcha = true,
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
  >(verifyOtp, { step: "otp", method: "mobile" })
  const [otp, setOtp] = useState("")
  const widget = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)

  // The Turnstile script may load after this mounts, so poll briefly for it.
  useEffect(() => {
    if (!captcha || sent.step !== "start") return
    const timer = window.setInterval(() => {
      if (!widget.current || !window.turnstile) return
      if (!widgetId.current) {
        widgetId.current = window.turnstile.render(widget.current, {
          sitekey: SITE_KEY,
          size: "flexible",
        })
      }
      window.clearInterval(timer)
    }, 200)
    return () => window.clearInterval(timer)
  }, [captcha, sent.step])

  // Turnstile tokens are single-use: get a fresh one after every send attempt.
  useEffect(() => {
    if (widgetId.current) window.turnstile?.reset(widgetId.current)
  }, [sent])

  if (sent.step === "otp") {
    const length = CODE_LENGTH[sent.method]
    return (
      <form action={verifyAction}>
        <FieldGroup>
          <input type="hidden" name="method" value={sent.method} />
          <input type="hidden" name="identifier" value={sent.identifier} />
          <input type="hidden" name="next" value={next} />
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
            {verifying ? "Checking..." : "Sign in"}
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
        {captcha && <div ref={widget} />}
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
