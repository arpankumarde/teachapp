import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login-form"
import { canSign } from "@/lib/sign"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getUser } from "@/lib/session"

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

  return (
    <div className="mx-auto w-full max-w-md px-4 pt-12 sm:pt-20">
      <Card className="gap-6 rounded-3xl py-8 [--card-spacing:--spacing(8)] max-sm:[--card-spacing:--spacing(5)]">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Sign in</CardTitle>
          <CardDescription className="text-base">
            We will send a one-time code to your mobile or email. New here? The
            same step creates your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm next={next} captcha={!canSign()} />
        </CardContent>
      </Card>
    </div>
  )
}
