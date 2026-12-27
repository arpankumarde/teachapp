import { BookOpenCheck, ChartNoAxesColumn, ReceiptText } from "lucide-react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login-form"
import { CONTAINER } from "@/components/site/shell"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { canSign } from "@/lib/sign"
import { getUser } from "@/lib/session"
import { getStore } from "@/lib/store"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
}

const PERKS = [
  { icon: BookOpenCheck, text: "Everything you get here, in one dashboard" },
  { icon: ChartNoAxesColumn, text: "Your results and saved questions" },
  { icon: ReceiptText, text: "Orders and receipts whenever you need them" },
]

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const raw = (await searchParams).next
  const next =
    typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//")
      ? raw
      : "/learn"
  // Checked against the backend: an expired session must reach the form, not bounce back.
  if (await getUser()) redirect(next)

  const store = await getStore()

  return (
    <div className={cn(CONTAINER, "pt-4 sm:pt-8")}>
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border bg-card lg:grid-cols-2">
        <div className="relative isolate flex flex-col justify-between gap-10 overflow-hidden bg-paper-test px-5 py-6 sm:px-10 sm:py-9 lg:py-10">
          <span
            aria-hidden
            className="absolute -top-20 -right-16 -z-10 size-60 rounded-[46%_54%_60%_40%] bg-background/40"
          />
          <div>
            {store && (
              <Avatar className="mb-6 hidden size-14 bg-background lg:flex">
                {store.avatarUrl && (
                  <AvatarImage src={store.avatarUrl} alt="" />
                )}
                <AvatarFallback className="bg-primary text-xl font-bold text-primary-foreground">
                  {store.name.slice(0, 1)}
                </AvatarFallback>
              </Avatar>
            )}
            <h1 className="text-[clamp(1.625rem,3.4vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.02em] text-balance wrap-anywhere">
              Sign in{store && ` to ${store.name}`}
            </h1>
            <p className="mt-2 max-w-md text-base leading-relaxed text-pretty sm:mt-3 sm:text-lg">
              No password needed. We send you a one-time code, and if you are
              new, the same step creates your account.
            </p>
          </div>
          <div className="hidden items-end justify-between gap-6 lg:flex">
            <ul className="flex flex-col gap-3.5">
              {PERKS.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="flex items-center gap-3 text-[0.9375rem] leading-snug font-medium"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-paper-test-ink">
                    <Icon className="size-4.5" aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
            <CodeArt className="w-28 shrink-0" />
          </div>
        </div>
        <div className="flex flex-col justify-center px-5 py-6 sm:px-10 sm:py-9 lg:py-12">
          <LoginForm next={next} captcha={!canSign()} />
        </div>
      </div>
    </div>
  )
}

// A phone receiving its one-time code, in the store's own colours.
function CodeArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 112 128"
      aria-hidden
      className={className}
      fill="none"
      stroke="var(--foreground)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="14" y="8" width="62" height="112" rx="12" fill="var(--card)" />
      <path d="M38 18h14M40 110h10" />
      <path d="M26 84h38M26 94h24" strokeWidth="2.25" />
      <path
        d="M42 34h56a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H58l-12 10V70h-4a8 8 0 0 1-8-8V42a8 8 0 0 1 8-8z"
        fill="var(--primary-fill)"
      />
      <g fill="var(--primary-foreground)" stroke="none">
        <circle cx="49" cy="52" r="3.5" />
        <circle cx="63" cy="52" r="3.5" />
        <circle cx="77" cy="52" r="3.5" />
        <circle cx="91" cy="52" r="3.5" />
      </g>
    </svg>
  )
}
