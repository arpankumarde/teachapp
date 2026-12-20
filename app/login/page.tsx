import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login-form"
import { CONTAINER } from "@/components/site/shell"
import { TONES } from "@/components/site/tone"
import { canSign } from "@/lib/sign"
import { getUser } from "@/lib/session"
import { getStore } from "@/lib/store"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
}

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
    <div data-flush className={cn("h-full bg-(--band)", TONES.test.band)}>
      <div
        className={cn(
          CONTAINER,
          "grid items-start gap-x-16 gap-y-8 py-10 sm:py-20 lg:grid-cols-[minmax(0,1fr)_27rem]"
        )}
      >
        <div>
          <h1 className="text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
            Sign in{store && ` to ${store.name}`}
          </h1>
          <p className="mt-3 max-w-md text-lg leading-normal text-pretty">
            We send a one-time code to your mobile or email. New here? The same
            step creates your account.
          </p>
        </div>
        <div className="rounded-lg border border-sheet-line bg-card p-5 sm:p-7">
          <LoginForm next={next} captcha={!canSign()} />
        </div>
      </div>
    </div>
  )
}
