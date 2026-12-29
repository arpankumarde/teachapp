import { CircleAlert, CircleCheck, Clock, type LucideIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import type { ReactNode } from "react"
import { CONTAINER } from "@/components/site/shell"
import { StoreFormFields } from "@/components/site/store-form"
import { buttonVariants } from "@/components/ui/button"
import { ApiError } from "@/lib/api"
import { isPlaceholderName } from "@/lib/buyer-details"
import { signInPath } from "@/lib/checkout"
import { isAuthError } from "@/lib/error-text"
import { loadRegistration } from "@/lib/event-test"
import { eventPath } from "@/lib/events"
import {
  eventOfForm,
  formPath,
  isFormId,
  loadForm,
  loadReceipt,
  type FormAnswer,
} from "@/lib/forms"
import { rupees } from "@/lib/product"
import { getToken, getUser } from "@/lib/session"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

type Props = PageProps<"/forms/[id]">

// Forms are shared by link, so search engines leave them out.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const form = isFormId(id) ? await loadForm(id).catch(() => null) : null
  const open = form && form !== "closed" ? form : null
  return {
    title: open?.title ?? "Form",
    description: open?.description || undefined,
    robots: { index: false, follow: false },
    openGraph: open?.coverUrl
      ? { images: [{ url: open.coverUrl }] }
      : undefined,
  }
}

const BUTTON = cn(buttonVariants({ size: "lg" }), "h-12 w-full text-base")

function Notice({
  icon: Icon,
  title,
  good,
  children,
}: {
  icon: LucideIcon
  title: string
  good?: boolean
  children: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-6 text-center">
      <span
        className={cn(
          "flex size-16 items-center justify-center rounded-2xl",
          good
            ? "bg-paper-notes text-paper-notes-ink"
            : "bg-paper-test text-paper-test-ink"
        )}
      >
        <Icon className="size-8" aria-hidden />
      </span>
      <h1 className="text-2xl font-bold tracking-[-0.01em]">{title}</h1>
      {children}
    </div>
  )
}

function Receipt({
  id,
  receipt,
  answer,
}: {
  id: string
  receipt: string
  answer: FormAnswer
}) {
  switch (answer.status) {
    case "registered":
      return (
        <Notice icon={CircleCheck} title="You are registered" good>
          <p>Your payment is confirmed and your seat is reserved.</p>
          {answer.venue && <p className="wrap-anywhere">{answer.venue}</p>}
          {answer.joinUrl && (
            <a
              href={answer.joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={BUTTON}
            >
              Join online
            </a>
          )}
        </Notice>
      )
    case "completed":
      return (
        <Notice icon={CircleCheck} title="Payment confirmed" good>
          <p>Your answers are sent.</p>
        </Notice>
      )
    case "review":
      return (
        <Notice icon={CircleAlert} title="Payment received">
          <p>
            Your seat still has to be confirmed. Please contact the teacher, and
            do not pay again.
          </p>
          <Link href="/contact" className={BUTTON}>
            Contact the teacher
          </Link>
        </Notice>
      )
    case "pending":
      return (
        <Notice icon={Clock} title="Waiting for the payment">
          <p>
            The payment is not confirmed yet. Check again before paying a second
            time.
          </p>
          {/* A full load, so the answer is always a new one. */}
          <a href={formPath(id, receipt)} className={BUTTON}>
            Check again
          </a>
        </Notice>
      )
    default:
      return (
        <Notice icon={CircleAlert} title="The payment was not completed">
          <p>Nothing has been submitted. You can fill in the form again.</p>
          <a href={formPath(id)} className={BUTTON}>
            Back to the form
          </a>
        </Notice>
      )
  }
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className={cn(CONTAINER, "pt-4 sm:pt-8")}>
      <div className="mx-auto w-full max-w-2xl overflow-hidden rounded-3xl border bg-card">
        {children}
      </div>
    </div>
  )
}

const BODY = "px-5 py-6 sm:px-10 sm:py-9"

export default async function FormPage({ params, searchParams }: Props) {
  const [store, { id }, query] = await Promise.all([
    requireStore(),
    params,
    searchParams,
  ])
  if (!isFormId(id)) notFound()
  const event = await eventOfForm(store.id, id)
  const receipt =
    typeof query.receipt === "string" && isFormId(query.receipt)
      ? query.receipt
      : null

  if (receipt) {
    const signIn = signInPath(formPath(id, receipt))
    const token = await getToken()
    if (!token) redirect(signIn)
    let answer: FormAnswer
    try {
      answer = await loadReceipt(id, receipt, token)
    } catch (e) {
      if (!(e instanceof ApiError)) throw e
      if (isAuthError(e.status, e.message)) redirect(signIn)
      if (e.status === 404 || e.status === 403) notFound()
      throw e
    }
    if (answer.status === "registered" && event) redirect(eventPath(event.slug))
    return (
      <Card>
        <div className={BODY}>
          <Receipt id={id} receipt={receipt} answer={answer} />
        </div>
      </Card>
    )
  }

  const [form, user] = await Promise.all([loadForm(id), getUser()])
  if (form === "closed")
    return (
      <Card>
        <div className={BODY}>
          <Notice icon={CircleAlert} title="This form is closed">
            <p>{store.name} is not taking answers here right now.</p>
            <Link href="/" className={BUTTON}>
              Go to the home page
            </Link>
          </Notice>
        </div>
      </Card>
    )

  if (event && user) {
    const { registration } = await loadRegistration(event.id, await getToken())
    if (registration) redirect(eventPath(event.slug))
  }

  const paid = form.amount > 0
  // Only an event's own form has questions with these names.
  const known: Record<string, string> =
    event && user
      ? {
          name: isPlaceholderName(user.displayName)
            ? ""
            : (user.displayName ?? ""),
          email: user.email ?? "",
          phone: user.mobileNumber ?? "",
        }
      : {}

  return (
    <Card>
      {form.coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={form.coverUrl}
          alt=""
          className="aspect-video w-full border-b object-cover"
        />
      )}
      <div className={cn(BODY, "flex flex-col gap-6")}>
        <header className="flex flex-col gap-3">
          {event && (
            <Link
              href={eventPath(event.slug)}
              className="w-fit rounded-sm text-[0.9375rem] font-medium text-muted-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              Back to the event
            </Link>
          )}
          <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-balance wrap-anywhere sm:text-3xl">
            {form.title}
          </h1>
          {form.description && (
            <p className="leading-relaxed wrap-anywhere whitespace-pre-line">
              {form.description}
            </p>
          )}
          {paid && (
            <p className="rounded-xl bg-muted px-4 py-3 text-[0.9375rem]">
              The fee is <strong>{rupees(form.amount)}</strong>.{" "}
              {event
                ? "Your seat is held for 15 minutes once you start the payment."
                : "Your answers count once the payment is confirmed."}
            </p>
          )}
        </header>
        {paid && !user ? (
          <div className="flex flex-col gap-3">
            <Link href={signInPath(formPath(id))} className={BUTTON}>
              Sign in to continue
            </Link>
            <p className="text-center text-sm text-muted-foreground">
              You come back to this page after signing in.
            </p>
          </div>
        ) : (
          <StoreFormFields
            id={form.id}
            version={form.version}
            requestKey={crypto.randomUUID()}
            fields={form.fields}
            amount={form.amount}
            known={known}
            storeName={store.name}
          />
        )}
      </div>
    </Card>
  )
}
