"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  Button,
  ErrorText,
  Field,
  Select,
  money,
  useAction,
} from "@/components/dash"
import { useBuyerDetails } from "@/components/buyer-details"
import { SlotPicker } from "@/components/slot-picker"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import {
  payInPopup,
  rememberPending,
  startAutopay,
  takePending,
  type CashfreeMode,
  type CheckoutSession,
} from "@/lib/cashfree"
import { studentApi } from "@/lib/client"
import { PACKAGE_WEEKS, type Offerings } from "@/lib/live"
import { useGuard } from "@/app/learn/_lib/student"

type Purchase =
  | { kind: "checkout"; session: CheckoutSession }
  | { kind: "completed"; orderId: number }

const LENGTHS = [25, 50] as const

function LengthChoice({
  value,
  onChange,
  price,
}: {
  value: number
  onChange: (m: 25 | 50) => void
  price: (m: 25 | 50) => number
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {LENGTHS.map((m) => (
        <Button
          key={m}
          variant={value === m ? "default" : "outline"}
          className="h-auto flex-col py-3"
          onClick={() => onChange(m)}
        >
          <span>{m} minutes</span>
          <span className="text-xs font-normal">{money(price(m))}</span>
        </Button>
      ))}
    </div>
  )
}

export function Booking({
  offerings,
  signedIn,
}: {
  offerings: Offerings
  signedIn: boolean
}) {
  const { trialState, activePackageId } = offerings

  if (activePackageId || trialState === "booked") {
    return (
      <Alert>
        <AlertDescription className="flex flex-wrap items-center gap-3">
          <span className="me-auto">
            {activePackageId
              ? "You have a package with this teacher. Pick and manage class times from your classes."
              : "Your trial class is booked."}
          </span>
          <Link
            href="/learn/classes"
            className={buttonVariants({ size: "sm" })}
          >
            My 1:1 classes
          </Link>
        </AlertDescription>
      </Alert>
    )
  }

  if (trialState === "done") return <PackageForm offerings={offerings} />
  return <TrialForm offerings={offerings} signedIn={signedIn} />
}

function TrialForm({
  offerings,
  signedIn,
}: {
  offerings: Offerings
  signedIn: boolean
}) {
  const prices = offerings.prices!
  const router = useRouter()
  const guard = useGuard()
  const action = useAction()
  const [minutes, setMinutes] = useState<25 | 50>(50)
  const [slot, setSlot] = useState<string | null>(null)
  const details = useBuyerDetails()
  const price = (m: 25 | 50) =>
    m === 25 ? prices.trialShort : prices.trialFull

  const book = () =>
    action.run(async () => {
      if (!(await details.ensure())) return
      const res = await guard(() =>
        studentApi<Purchase>("mentorship/purchase", {
          teacherId: offerings.teacher.id,
          durationMinutes: minutes,
          startTime: slot,
        })
      )
      if (res.kind === "checkout") {
        rememberPending({ kind: "order", id: res.session.orderId })
        try {
          await payInPopup(res.session)
        } catch (e) {
          takePending()
          throw e
        }
        takePending()
        const v = await studentApi<{ orderStatus: string; message: string }>(
          "payment/cashfree/verify",
          { orderId: res.session.orderId }
        )
        if (v.orderStatus !== "completed")
          throw new Error(v.message || "The payment is not confirmed yet.")
      }
      router.push("/learn/classes?booked=1")
    })

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Start with one trial class. After it, you can choose a monthly package.
        {prices.trialDiscount && " Trials are offered at a discount."}
      </p>
      <Field label="Class length">
        <LengthChoice
          value={minutes}
          price={price}
          onChange={(m) => {
            setMinutes(m)
            setSlot(null)
          }}
        />
      </Field>
      <Field label="Pick a time">
        <SlotPicker minutes={minutes} value={slot} onChange={setSlot} />
      </Field>
      {!!offerings.balance && (
        <p className="text-sm text-muted-foreground">
          Your live class balance of {money(offerings.balance)} is used first.
        </p>
      )}
      {signedIn ? (
        <Button disabled={!slot || action.busy} onClick={book}>
          {action.busy
            ? "Please wait..."
            : `Book trial for ${money(price(minutes))}`}
        </Button>
      ) : (
        <Link
          href="/login?next=/one-on-one"
          className={buttonVariants({ className: "self-start" })}
        >
          Sign in to book
        </Link>
      )}
      <ErrorText>{action.error}</ErrorText>
      {details.dialog}
    </div>
  )
}

function PackageForm({ offerings }: { offerings: Offerings }) {
  const prices = offerings.prices!
  const guard = useGuard()
  const action = useAction()
  const [minutes, setMinutes] = useState<25 | 50>(50)
  const max = offerings.maxClassesPerWeek
  const [perWeek, setPerWeek] = useState(Math.min(2, Math.max(1, max)))
  const details = useBuyerDetails()
  const price = (m: 25 | 50) =>
    m === 25 ? prices.classShort : prices.classFull
  const total = price(minutes) * perWeek * PACKAGE_WEEKS

  const start = () =>
    action.run(async () => {
      if (!(await details.ensure())) return
      const res = await guard(() =>
        studentApi<{
          packageId: string
          subsSessionId: string
          mode: CashfreeMode
        }>("mentorship/packages/checkout", {
          teacherId: offerings.teacher.id,
          classesPerWeek: perWeek,
          classMinutes: minutes,
        })
      )
      rememberPending({ kind: "package", id: res.packageId })
      await startAutopay(res.subsSessionId, res.mode)
    })

  if (max < 1) {
    return (
      <p className="text-sm text-muted-foreground">
        This teacher has no open hours right now, so packages are paused.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        You have had your trial. A package is {PACKAGE_WEEKS} weeks of classes,
        renewed by autopay until you stop it. You pick class times after paying.
      </p>
      <Field label="Class length">
        <LengthChoice value={minutes} price={price} onChange={setMinutes} />
      </Field>
      <Field label="Classes a week">
        <Select
          value={String(perWeek)}
          onChange={(e) => setPerWeek(Number(e.target.value))}
          options={Array.from({ length: max }, (_, i) => ({
            value: String(i + 1),
            label: `${i + 1} a week`,
          }))}
        />
      </Field>
      <p className="text-sm">
        {perWeek * PACKAGE_WEEKS} classes for <strong>{money(total)}</strong>{" "}
        every {PACKAGE_WEEKS} weeks
        {!!offerings.balance &&
          `, less your live class balance of ${money(offerings.balance)} on the first payment`}
        .
      </p>
      <Button className="self-start" disabled={action.busy} onClick={start}>
        {action.busy ? "Opening autopay..." : "Set up autopay and pay"}
      </Button>
      <ErrorText>{action.error}</ErrorText>
      {details.dialog}
    </div>
  )
}
